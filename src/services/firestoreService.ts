import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AdminRecord,
  AppointmentRecord,
  AuditLogRecord,
  BusinessSettings,
  CartItem,
  Category,
  EmployeeInvite,
  EmployeeRecord,
  EnquiryRecord,
  InventoryLogRecord,
  NotificationRecord,
  OrderRecord,
  OrderStatus,
  OrderTrackingRecord,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  ProductItem,
  QuotationLineItem,
  QuotationRecord,
  ServiceItem,
  UserProfile,
} from '../types';
import {
  buildTrackingKey,
  generateOrderRef,
  makeSafeId,
  sanitizeStr,
} from '../utils/formatters';
import { db, handleFirestoreError, isFirestoreOfflineError, OperationType } from './firebase';
import {
  DEFAULT_BUSINESS_SETTINGS,
  DEFAULT_CATEGORIES,
  DEFAULT_PRODUCTS,
  DEFAULT_SERVICES,
} from './seedData';

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== undefined) out[k] = v;
  });
  return out as T;
}

function safeActorName(name: string): string {
  const clean = sanitizeStr(name, 120);
  return clean.length >= 2 ? clean : 'Administrator';
}

function safeNotifTitle(title: string): string {
  const clean = sanitizeStr(title, 120);
  return clean.length >= 2 ? clean : 'Notification';
}

function safeNotifMessage(message: string): string {
  const clean = sanitizeStr(message, 500);
  return clean.length >= 2 ? clean : 'Order update recorded.';
}

function safeAuditSummary(summary: string): string {
  const clean = sanitizeStr(summary, 500);
  return clean.length >= 2 ? clean : 'Administrative action recorded.';
}

// ==========================================
// PUBLIC CATALOG & BUSINESS SETTINGS
// ==========================================

export async function fetchBusinessSettings(): Promise<BusinessSettings> {
  const path = 'businessSettings/main';
  try {
    const snap = await getDoc(doc(db, 'businessSettings', 'main'));
    if (snap.exists()) {
      return snap.data() as BusinessSettings;
    }
    return DEFAULT_BUSINESS_SETTINGS;
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return DEFAULT_BUSINESS_SETTINGS;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveBusinessSettings(
  settings: Omit<BusinessSettings, 'updatedAt'>,
  actorUid: string,
  actorName: string
): Promise<void> {
  const path = 'businessSettings/main';
  try {
    const batch = writeBatch(db);
    const payload = stripUndefined({
      companyName: sanitizeStr(settings.companyName, 120),
      motto: sanitizeStr(settings.motto, 200),
      currency: 'UGX' as const,
      phones: settings.phones.slice(0, 10).map((p) => sanitizeStr(p, 24)),
      whatsappNumbers: settings.whatsappNumbers.slice(0, 10).map((p) => sanitizeStr(p, 24)),
      businessHours: sanitizeStr(settings.businessHours, 200),
      location: settings.location ? sanitizeStr(settings.location, 240) : undefined,
      supportEmail: settings.supportEmail ? sanitizeStr(settings.supportEmail, 180) : undefined,
      logoUrl: sanitizeStr(settings.logoUrl, 500),
      mtnMerchantInfo: settings.mtnMerchantInfo ? sanitizeStr(settings.mtnMerchantInfo, 300) : undefined,
      airtelMerchantInfo: settings.airtelMerchantInfo ? sanitizeStr(settings.airtelMerchantInfo, 300) : undefined,
      bankTransferInfo: settings.bankTransferInfo ? sanitizeStr(settings.bankTransferInfo, 400) : undefined,
      servicesEnabled: Boolean(settings.servicesEnabled),
      notificationsEnabled: Boolean(settings.notificationsEnabled),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'businessSettings', 'main'), payload);
    const logId = makeSafeId('log');
    batch.set(doc(db, 'auditLogs', logId), {
      id: logId,
      actorUid,
      actorName: safeActorName(actorName),
      action: 'UPDATE_BUSINESS_SETTINGS',
      targetCollection: 'businessSettings',
      targetId: 'main',
      summary: 'Updated company profile, contact lines, or payment instructions.',
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCatalogData(): Promise<{
  categories: Category[];
  services: ServiceItem[];
  products: ProductItem[];
  isCloudSeeded: boolean;
}> {
  try {
    const [catSnap, srvSnap, prodSnap] = await Promise.all([
      getDocs(query(collection(db, 'categories'), orderBy('sortOrder', 'asc'), limit(50))),
      getDocs(query(collection(db, 'services'), limit(100))),
      getDocs(query(collection(db, 'products'), limit(100))),
    ]);

    const hasCloud = !catSnap.empty || !srvSnap.empty || !prodSnap.empty;
    return {
      categories: catSnap.empty
        ? DEFAULT_CATEGORIES
        : catSnap.docs.map((d) => d.data() as Category),
      services: srvSnap.empty
        ? DEFAULT_SERVICES
        : srvSnap.docs.map((d) => ({
            ...(d.data() as ServiceItem),
            pricingMode: 'quotation_only',
            basePrice: undefined,
          })),
      products: prodSnap.empty
        ? DEFAULT_PRODUCTS
        : prodSnap.docs.map((d) => ({
            ...(d.data() as ProductItem),
            sellingPrice: 0,
            purchaseCost: undefined,
          })),
      isCloudSeeded: hasCloud,
    };
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return {
        categories: DEFAULT_CATEGORIES,
        services: DEFAULT_SERVICES,
        products: DEFAULT_PRODUCTS,
        isCloudSeeded: false,
      };
    }
    handleFirestoreError(error, OperationType.LIST, 'categories/services/products');
  }
}

export async function seedDefaultCatalogToCloud(actorUid: string, actorName: string): Promise<void> {
  const path = 'categories';
  const cleanActorName = safeActorName(actorName);
  try {
    const [existingCats, existingServices, existingProducts, settingsSnap] = await Promise.all([
      getDocs(query(collection(db, 'categories'), limit(50))),
      getDocs(query(collection(db, 'services'), limit(100))),
      getDocs(query(collection(db, 'products'), limit(100))),
      getDoc(doc(db, 'businessSettings', 'main')),
    ]);

    const existingCatIds = new Set(existingCats.docs.map((d) => d.id));
    const existingSrvIds = new Set(existingServices.docs.map((d) => d.id));
    const existingProdIds = new Set(existingProducts.docs.map((d) => d.id));

    const batch = writeBatch(db);
    let writeCount = 0;

    DEFAULT_CATEGORIES.forEach((cat) => {
      if (!existingCatIds.has(cat.id)) {
        batch.set(
          doc(db, 'categories', cat.id),
          stripUndefined({
            ...cat,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
        writeCount += 1;
      }
    });

    DEFAULT_SERVICES.forEach((srv) => {
      if (!existingSrvIds.has(srv.id)) {
        batch.set(
          doc(db, 'services', srv.id),
          stripUndefined({
            ...srv,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
        writeCount += 1;
      }
    });

    DEFAULT_PRODUCTS.forEach((prod) => {
      if (!existingProdIds.has(prod.id)) {
        batch.set(
          doc(db, 'products', prod.id),
          stripUndefined({
            ...prod,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
        writeCount += 1;
      }
    });

    if (!settingsSnap.exists()) {
      batch.set(
        doc(db, 'businessSettings', 'main'),
        stripUndefined({
          ...DEFAULT_BUSINESS_SETTINGS,
          updatedAt: serverTimestamp(),
        })
      );
      writeCount += 1;
    }

    if (writeCount > 0) {
      const logId = makeSafeId('log');
      batch.set(doc(db, 'auditLogs', logId), {
        id: logId,
        actorUid,
        actorName: cleanActorName,
        action: 'INITIALIZE_CLOUD_CATALOG',
        targetCollection: 'categories',
        targetId: 'seed_batch',
        summary: 'Initialized default TOGIC TECHNOLOGIES categories, services, products, and settings in Firestore.',
        createdAt: serverTimestamp(),
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ==========================================
// ADMIN CATALOG & INVENTORY MANAGEMENT
// ==========================================

export async function saveCategory(
  cat: Omit<Category, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
  actorUid: string,
  actorName: string
): Promise<void> {
  const path = `categories/${cat.id}`;
  try {
    const batch = writeBatch(db);
    const catRef = doc(db, 'categories', cat.id);
    const existingSnap = isNew ? null : await getDoc(catRef);
    const shouldCreate = isNew || !existingSnap?.exists();
    const payload = stripUndefined({
      id: cat.id,
      name: sanitizeStr(cat.name, 80),
      slug: sanitizeStr(cat.slug, 80),
      description: cat.description ? sanitizeStr(cat.description, 400) : undefined,
      iconKey: cat.iconKey ? sanitizeStr(cat.iconKey, 40) : undefined,
      sortOrder: Number(cat.sortOrder) || 1,
      active: Boolean(cat.active),
      updatedAt: serverTimestamp(),
    });
    if (shouldCreate) {
      batch.set(catRef, { ...payload, createdAt: serverTimestamp() });
    } else {
      batch.update(catRef, payload);
    }
    const logId = makeSafeId('log');
    batch.set(doc(db, 'auditLogs', logId), {
      id: logId,
      actorUid,
      actorName: safeActorName(actorName),
      action: shouldCreate ? 'CREATE_CATEGORY' : 'UPDATE_CATEGORY',
      targetCollection: 'categories',
      targetId: cat.id,
      summary: safeAuditSummary(`${shouldCreate ? 'Created' : 'Updated'} category "${cat.name}".`),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveService(
  srv: Omit<ServiceItem, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
  actorUid: string,
  actorName: string
): Promise<void> {
  const path = `services/${srv.id}`;
  try {
    const batch = writeBatch(db);
    const catRef = doc(db, 'categories', srv.categoryId);
    const srvRef = doc(db, 'services', srv.id);
    const [catSnap, existingSrvSnap] = await Promise.all([
      getDoc(catRef),
      isNew ? Promise.resolve(null) : getDoc(srvRef),
    ]);

    if (!catSnap.exists()) {
      const defaultCat = DEFAULT_CATEGORIES.find((c) => c.id === srv.categoryId);
      if (defaultCat) {
        batch.set(
          catRef,
          stripUndefined({
            ...defaultCat,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }
    }

    const shouldCreate = isNew || !existingSrvSnap?.exists();
    const payload = stripUndefined({
      id: srv.id,
      categoryId: srv.categoryId,
      categoryName: sanitizeStr(srv.categoryName, 80),
      name: sanitizeStr(srv.name, 120),
      description: sanitizeStr(srv.description, 1500),
      pricingMode: 'quotation_only',
      basePrice: undefined,
      available: Boolean(srv.available),
      popular: srv.popular !== undefined ? Boolean(srv.popular) : undefined,
      imageUrl: srv.imageUrl ? sanitizeStr(srv.imageUrl, 500) : undefined,
      specifications: srv.specifications?.slice(0, 20).map((s) => sanitizeStr(s, 200)),
      estimatedDuration: srv.estimatedDuration ? sanitizeStr(srv.estimatedDuration, 80) : undefined,
      updatedAt: serverTimestamp(),
    });
    if (shouldCreate) {
      batch.set(srvRef, { ...payload, createdAt: serverTimestamp() });
    } else {
      batch.update(srvRef, payload);
    }
    const logId = makeSafeId('log');
    batch.set(doc(db, 'auditLogs', logId), {
      id: logId,
      actorUid,
      actorName: safeActorName(actorName),
      action: shouldCreate ? 'CREATE_SERVICE' : 'UPDATE_SERVICE',
      targetCollection: 'services',
      targetId: srv.id,
      summary: safeAuditSummary(`${shouldCreate ? 'Created' : 'Updated'} service "${srv.name}".`),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteService(serviceId: string, serviceName: string, actorUid: string, actorName: string): Promise<void> {
  const path = `services/${serviceId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'services', serviceId));
    const logId = makeSafeId('log');
    batch.set(doc(db, 'auditLogs', logId), {
      id: logId,
      actorUid,
      actorName: safeActorName(actorName),
      action: 'DELETE_SERVICE',
      targetCollection: 'services',
      targetId: serviceId,
      summary: safeAuditSummary(`Deleted service "${serviceName}".`),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveProduct(
  prod: Omit<ProductItem, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
  previousStockQty: number,
  actorUid: string,
  actorName: string
): Promise<void> {
  const path = `products/${prod.id}`;
  try {
    const batch = writeBatch(db);
    const catRef = doc(db, 'categories', prod.categoryId);
    const prodRef = doc(db, 'products', prod.id);
    const [catSnap, existingProdSnap] = await Promise.all([
      getDoc(catRef),
      isNew ? Promise.resolve(null) : getDoc(prodRef),
    ]);

    if (!catSnap.exists()) {
      const defaultCat = DEFAULT_CATEGORIES.find((c) => c.id === prod.categoryId);
      if (defaultCat) {
        batch.set(
          catRef,
          stripUndefined({
            ...defaultCat,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }
    }

    const shouldCreate = isNew || !existingProdSnap?.exists();
    const effectivePreviousStock = shouldCreate ? 0 : Math.max(0, Math.floor(Number(previousStockQty) || 0));

    const payload = stripUndefined({
      id: prod.id,
      categoryId: prod.categoryId,
      categoryName: sanitizeStr(prod.categoryName, 80),
      name: sanitizeStr(prod.name, 120),
      sku: sanitizeStr(prod.sku, 40),
      description: sanitizeStr(prod.description, 1500),
      sellingPrice: 0,
      purchaseCost: undefined,
      stockQty: Math.max(0, Math.floor(Number(prod.stockQty) || 0)),
      lowStockThreshold: Math.max(0, Math.floor(Number(prod.lowStockThreshold) || 0)),
      available: Boolean(prod.available),
      featured: prod.featured !== undefined ? Boolean(prod.featured) : undefined,
      imageUrl: prod.imageUrl ? sanitizeStr(prod.imageUrl, 500) : undefined,
      specifications: prod.specifications?.slice(0, 20).map((s) => sanitizeStr(s, 200)),
      updatedAt: serverTimestamp(),
    });

    if (shouldCreate) {
      batch.set(prodRef, { ...payload, createdAt: serverTimestamp() });
    } else {
      batch.update(prodRef, payload);
    }

    if (shouldCreate || effectivePreviousStock !== payload.stockQty) {
      const invId = makeSafeId('inv');
      batch.set(doc(db, 'inventory', invId), {
        id: invId,
        productId: prod.id,
        productName: payload.name,
        changeQty: shouldCreate ? payload.stockQty : payload.stockQty - effectivePreviousStock,
        previousQty: effectivePreviousStock,
        newQty: payload.stockQty,
        reason: shouldCreate ? 'Initial product stock' : 'Manual inventory adjustment',
        recordedBy: actorUid,
        createdAt: serverTimestamp(),
      });
    }

    const logId = makeSafeId('log');
    batch.set(doc(db, 'auditLogs', logId), {
      id: logId,
      actorUid,
      actorName: safeActorName(actorName),
      action: shouldCreate ? 'CREATE_PRODUCT' : 'UPDATE_PRODUCT',
      targetCollection: 'products',
      targetId: prod.id,
      summary: safeAuditSummary(`${shouldCreate ? 'Added' : 'Updated'} product "${prod.name}" (Stock: ${payload.stockQty}).`),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProduct(productId: string, productName: string, actorUid: string, actorName: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'products', productId));
    const logId = makeSafeId('log');
    batch.set(doc(db, 'auditLogs', logId), {
      id: logId,
      actorUid,
      actorName: safeActorName(actorName),
      action: 'DELETE_PRODUCT',
      targetCollection: 'products',
      targetId: productId,
      summary: safeAuditSummary(`Deleted product "${productName}".`),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchInventoryLogs(): Promise<InventoryLogRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'inventory'), orderBy('createdAt', 'desc'), limit(80)));
    return snap.docs.map((d) => d.data() as InventoryLogRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'inventory');
  }
}

// ==========================================
// ORDER CREATION, TRACKING & LIFECYCLE
// ==========================================

export async function createProductOrder(params: {
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  location: string;
  cartItems: CartItem[];
}): Promise<OrderRecord> {
  const orderId = makeSafeId('ord');
  const orderRef = generateOrderRef();
  const trackingKey = buildTrackingKey(orderRef, params.customerPhone);
  const items = params.cartItems.slice(0, 30).map((c) => ({
    productId: c.productId,
    name: sanitizeStr(c.name, 120),
    sku: sanitizeStr(c.sku, 40),
    unitPrice: 0,
    quantity: c.quantity,
    lineTotal: 0,
  }));
  const totalAmount = items.reduce((acc, i) => acc + i.lineTotal, 0);
  const summary = items.map((i) => `${i.quantity}x ${i.name}`).join(', ');

  const orderData = stripUndefined({
    id: orderId,
    orderRef,
    orderType: 'product' as const,
    customerId: params.customerId,
    customerName: sanitizeStr(params.customerName, 120),
    customerPhone: sanitizeStr(params.customerPhone, 20),
    customerEmail: params.customerEmail ? sanitizeStr(params.customerEmail, 180) : undefined,
    location: sanitizeStr(params.location, 240),
    items,
    totalAmount,
    paidAmount: 0,
    balanceAmount: totalAmount,
    currency: 'UGX' as const,
    status: OrderStatus.SUBMITTED,
    paymentStatus: PaymentStatus.UNPAID,
    trackingKey,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const trackingData: OrderTrackingRecord = {
    trackingKey,
    orderId,
    orderRef,
    customerId: params.customerId,
    orderType: 'product',
    summary: sanitizeStr(summary, 300),
    status: OrderStatus.SUBMITTED,
    paymentStatus: PaymentStatus.UNPAID,
    totalAmount,
    currency: 'UGX',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const custNotifId = makeSafeId('ntf');
  const adminNotifId = makeSafeId('ntf');

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', orderId), orderData);
    batch.set(doc(db, 'orderTrackings', trackingKey), trackingData);
    batch.set(doc(db, 'notifications', custNotifId), {
      id: custNotifId,
      recipientId: params.customerId,
      recipientRole: 'customer',
      title: safeNotifTitle('Order Submitted'),
      message: safeNotifMessage(`Your product order ${orderRef} has been submitted and is awaiting review.`),
      relatedOrderId: orderId,
      relatedOrderRef: orderRef,
      read: false,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'notifications', adminNotifId), {
      id: adminNotifId,
      recipientId: 'admin_broadcast',
      recipientRole: 'admin',
      title: safeNotifTitle('New Product Order'),
      message: safeNotifMessage(`${params.customerName} placed product order ${orderRef} (${summary.slice(0, 120)}).`),
      relatedOrderId: orderId,
      relatedOrderRef: orderRef,
      read: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return orderData as unknown as OrderRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }
}

export async function createServiceRequestOrder(params: {
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  location: string;
  serviceId: string;
  serviceName: string;
  workDescription: string;
  preferredDate: string;
  additionalRequirements?: string;
  attachmentUrls?: string[];
  estimatedBasePrice?: number;
}): Promise<OrderRecord> {
  const orderId = makeSafeId('ord');
  const orderRef = generateOrderRef();
  const trackingKey = buildTrackingKey(orderRef, params.customerPhone);
  const totalAmount = params.estimatedBasePrice && params.estimatedBasePrice > 0 ? params.estimatedBasePrice : 0;

  const orderData = stripUndefined({
    id: orderId,
    orderRef,
    orderType: 'service' as const,
    customerId: params.customerId,
    customerName: sanitizeStr(params.customerName, 120),
    customerPhone: sanitizeStr(params.customerPhone, 20),
    customerEmail: params.customerEmail ? sanitizeStr(params.customerEmail, 180) : undefined,
    location: sanitizeStr(params.location, 240),
    serviceId: params.serviceId,
    serviceName: sanitizeStr(params.serviceName, 120),
    workDescription: sanitizeStr(params.workDescription, 1500),
    preferredDate: sanitizeStr(params.preferredDate, 40),
    additionalRequirements: params.additionalRequirements
      ? sanitizeStr(params.additionalRequirements, 800)
      : undefined,
    attachmentUrls: params.attachmentUrls?.slice(0, 5),
    totalAmount,
    paidAmount: 0,
    balanceAmount: totalAmount,
    currency: 'UGX' as const,
    status: OrderStatus.SUBMITTED,
    paymentStatus: PaymentStatus.UNPAID,
    trackingKey,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const trackingData: OrderTrackingRecord = {
    trackingKey,
    orderId,
    orderRef,
    customerId: params.customerId,
    orderType: 'service',
    summary: sanitizeStr(`Service Request: ${params.serviceName}`, 300),
    status: OrderStatus.SUBMITTED,
    paymentStatus: PaymentStatus.UNPAID,
    totalAmount,
    currency: 'UGX',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const custNotifId = makeSafeId('ntf');
  const adminNotifId = makeSafeId('ntf');

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', orderId), orderData);
    batch.set(doc(db, 'orderTrackings', trackingKey), trackingData);
    batch.set(doc(db, 'notifications', custNotifId), {
      id: custNotifId,
      recipientId: params.customerId,
      recipientRole: 'customer',
      title: safeNotifTitle('Service Request Received'),
      message: safeNotifMessage(`Your request ${orderRef} for ${params.serviceName} has been received. A quotation or schedule update will follow.`),
      relatedOrderId: orderId,
      relatedOrderRef: orderRef,
      read: false,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'notifications', adminNotifId), {
      id: adminNotifId,
      recipientId: 'admin_broadcast',
      recipientRole: 'admin',
      title: safeNotifTitle('New Service Request'),
      message: safeNotifMessage(`${params.customerName} requested ${params.serviceName} (${orderRef}) at ${params.location}.`),
      relatedOrderId: orderId,
      relatedOrderRef: orderRef,
      read: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return orderData as unknown as OrderRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }
}

export async function lookupGuestOrderTracking(
  orderRef: string,
  phone: string
): Promise<OrderTrackingRecord | null> {
  const key = buildTrackingKey(orderRef, phone);
  try {
    const snap = await getDoc(doc(db, 'orderTrackings', key));
    if (!snap.exists()) return null;
    return snap.data() as OrderTrackingRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `orderTrackings/${key}`);
  }
}

export async function fetchCustomerOrders(customerId: string): Promise<OrderRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'orders'), where('customerId', '==', customerId), limit(60))
    );
    return snap.docs.map((d) => d.data() as OrderRecord);
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return [];
    }
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function fetchAllOrdersAdmin(): Promise<OrderRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(150)));
    return snap.docs.map((d) => d.data() as OrderRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function fetchEmployeeOrders(employeeUid: string): Promise<OrderRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'orders'), where('assignedEmployeeId', '==', employeeUid), limit(80))
    );
    return snap.docs.map((d) => d.data() as OrderRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function adminUpdateOrderStatus(params: {
  order: OrderRecord;
  newStatus: OrderStatus;
  adminNote?: string;
  cancelReason?: string;
  scheduledDate?: string;
  assignedEmployee?: EmployeeRecord;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const { order, newStatus, adminNote, cancelReason, scheduledDate, assignedEmployee, actorUid, actorName } = params;
  const path = `orders/${order.id}`;

  try {
    const batch = writeBatch(db);
    const updatePayload: Record<string, unknown> = {
      status: newStatus,
      updatedAt: serverTimestamp(),
    };
    const trackPayload: Record<string, unknown> = {
      status: newStatus,
      updatedAt: serverTimestamp(),
    };

    if (adminNote !== undefined) {
      updatePayload.adminNote = sanitizeStr(adminNote, 600);
      trackPayload.adminNote = sanitizeStr(adminNote, 400);
    }
    if (cancelReason !== undefined) {
      updatePayload.cancelReason = sanitizeStr(cancelReason, 400);
    }
    if (scheduledDate !== undefined) {
      updatePayload.scheduledDate = sanitizeStr(scheduledDate, 40);
      trackPayload.scheduledDate = sanitizeStr(scheduledDate, 40);
    }
    if (assignedEmployee) {
      updatePayload.assignedEmployeeId = assignedEmployee.uid;
      updatePayload.assignedEmployeeName = sanitizeStr(assignedEmployee.fullName, 120);
    }

    batch.update(doc(db, 'orders', order.id), updatePayload);
    batch.update(doc(db, 'orderTrackings', order.trackingKey), trackPayload);

    // Automatic stock deduction when confirming a product order for the first time
    if (
      newStatus === OrderStatus.CONFIRMED &&
      order.status !== OrderStatus.CONFIRMED &&
      order.orderType === 'product' &&
      order.items &&
      order.items.length > 0
    ) {
      for (const item of order.items) {
        const prodRef = doc(db, 'products', item.productId);
        const prodSnap = await getDoc(prodRef);
        if (prodSnap.exists()) {
          const prod = prodSnap.data() as ProductItem;
          const prevQty = prod.stockQty;
          const nextQty = Math.max(0, prevQty - item.quantity);
          batch.update(prodRef, {
            stockQty: nextQty,
            available: nextQty > 0 ? prod.available : false,
            updatedAt: serverTimestamp(),
          });
          const invId = makeSafeId('inv');
          batch.set(doc(db, 'inventory', invId), {
            id: invId,
            productId: prod.id,
            productName: prod.name,
            changeQty: -item.quantity,
            previousQty: prevQty,
            newQty: nextQty,
            reason: `Order confirmed (${order.orderRef})`,
            orderId: order.id,
            recordedBy: actorUid,
            createdAt: serverTimestamp(),
          });
          if (nextQty <= prod.lowStockThreshold) {
            const lowStockNtfId = makeSafeId('ntf');
            batch.set(doc(db, 'notifications', lowStockNtfId), {
              id: lowStockNtfId,
              recipientId: 'admin_broadcast',
              recipientRole: 'admin',
              title: safeNotifTitle('Low Stock Alert'),
              message: safeNotifMessage(`${prod.name} (${prod.sku}) reached ${nextQty} units remaining (threshold: ${prod.lowStockThreshold}).`),
              read: false,
              createdAt: serverTimestamp(),
            });
          }
        }
      }
    }

    // Create/Update Appointment when scheduled with an employee
    if (scheduledDate && assignedEmployee) {
      const apptId = `appt_${order.id}`;
      const apptRef = doc(db, 'appointments', apptId);
      const existingApptSnap = await getDoc(apptRef);
      if (existingApptSnap.exists()) {
        batch.update(
          apptRef,
          stripUndefined({
            customerName: order.customerName,
            customerPhone: order.customerPhone,
            location: order.location,
            serviceName: order.serviceName || 'Product Delivery / Installation',
            employeeId: assignedEmployee.uid,
            employeeName: assignedEmployee.fullName,
            scheduledDate: sanitizeStr(scheduledDate, 40),
            status: 'Scheduled',
            notes: adminNote ? sanitizeStr(adminNote, 800) : undefined,
            updatedAt: serverTimestamp(),
          })
        );
      } else {
        batch.set(
          apptRef,
          stripUndefined({
            id: apptId,
            orderId: order.id,
            orderRef: order.orderRef,
            customerId: order.customerId,
            customerName: order.customerName,
            customerPhone: order.customerPhone,
            location: order.location,
            serviceName: order.serviceName || 'Product Delivery / Installation',
            employeeId: assignedEmployee.uid,
            employeeName: assignedEmployee.fullName,
            scheduledDate: sanitizeStr(scheduledDate, 40),
            status: 'Scheduled',
            notes: adminNote ? sanitizeStr(adminNote, 800) : undefined,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }

      const empNotifId = makeSafeId('ntf');
      batch.set(doc(db, 'notifications', empNotifId), {
        id: empNotifId,
        recipientId: assignedEmployee.uid,
        recipientRole: 'employee',
        title: safeNotifTitle('New Job Assigned'),
        message: safeNotifMessage(`Assigned ${order.orderRef} (${order.serviceName || 'Order'}) for ${scheduledDate} at ${order.location}.`),
        relatedOrderId: order.id,
        relatedOrderRef: order.orderRef,
        read: false,
        createdAt: serverTimestamp(),
      });
    }

    const custNotifId = makeSafeId('ntf');
    batch.set(doc(db, 'notifications', custNotifId), {
      id: custNotifId,
      recipientId: order.customerId,
      recipientRole: 'customer',
      title: safeNotifTitle(`Order ${newStatus}`),
      message: safeNotifMessage(`Your order ${order.orderRef} is now "${newStatus}".${scheduledDate ? ` Scheduled for ${scheduledDate}.` : ''}${adminNote ? ` Note: ${adminNote}` : ''}`),
      relatedOrderId: order.id,
      relatedOrderRef: order.orderRef,
      read: false,
      createdAt: serverTimestamp(),
    });

    const logId = makeSafeId('log');
    batch.set(doc(db, 'auditLogs', logId), {
      id: logId,
      actorUid,
      actorName: safeActorName(actorName),
      action: 'UPDATE_ORDER_STATUS',
      targetCollection: 'orders',
      targetId: order.id,
      summary: safeAuditSummary(`Updated ${order.orderRef} status from ${order.status} to ${newStatus}.`),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function customerCancelOrder(order: OrderRecord, reason: string): Promise<void> {
  const path = `orders/${order.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', order.id), {
      status: OrderStatus.CANCELLED,
      cancelReason: sanitizeStr(reason || 'Cancelled by customer', 400),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'orderTrackings', order.trackingKey), {
      status: OrderStatus.CANCELLED,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ==========================================
// QUOTATION WORKFLOW
// ==========================================

export async function createQuotation(params: {
  order: OrderRecord;
  labourCost: number;
  materialsCost: number;
  transportCost: number;
  otherCost: number;
  validityDays: number;
  terms: string;
  lineItems?: QuotationLineItem[];
  actorUid: string;
  actorName: string;
}): Promise<QuotationRecord> {
  const qId = makeSafeId('quot');
  const totalAmount =
    (Number(params.labourCost) || 0) +
    (Number(params.materialsCost) || 0) +
    (Number(params.transportCost) || 0) +
    (Number(params.otherCost) || 0);

  const quotation = stripUndefined({
    id: qId,
    orderId: params.order.id,
    orderRef: params.order.orderRef,
    customerId: params.order.customerId,
    serviceName: sanitizeStr(params.order.serviceName || 'Technical Service', 140),
    labourCost: Math.max(0, Number(params.labourCost) || 0),
    materialsCost: Math.max(0, Number(params.materialsCost) || 0),
    transportCost: Math.max(0, Number(params.transportCost) || 0),
    otherCost: Math.max(0, Number(params.otherCost) || 0),
    totalAmount: Math.max(0, totalAmount),
    currency: 'UGX' as const,
    validityDays: Math.max(1, Math.min(365, Math.floor(Number(params.validityDays) || 14))),
    terms: params.terms ? sanitizeStr(params.terms, 1500) : undefined,
    lineItems: params.lineItems?.slice(0, 30),
    status: 'Sent' as const,
    createdBy: params.actorUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const newBalance = Math.max(0, totalAmount - (params.order.paidAmount || 0));

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'quotations', qId), quotation);
    batch.update(doc(db, 'orders', params.order.id), {
      totalAmount,
      balanceAmount: newBalance,
      status: OrderStatus.AWAITING_CUSTOMER_APPROVAL,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'orderTrackings', params.order.trackingKey), {
      totalAmount,
      status: OrderStatus.AWAITING_CUSTOMER_APPROVAL,
      updatedAt: serverTimestamp(),
    });
    const custNotifId = makeSafeId('ntf');
    batch.set(doc(db, 'notifications', custNotifId), {
      id: custNotifId,
      recipientId: params.order.customerId,
      recipientRole: 'customer',
      title: safeNotifTitle('Quotation Ready'),
      message: safeNotifMessage(`A quotation of UGX ${Math.round(totalAmount).toLocaleString('en-UG')} is ready for ${params.order.orderRef}. Review and approve to proceed.`),
      relatedOrderId: params.order.id,
      relatedOrderRef: params.order.orderRef,
      read: false,
      createdAt: serverTimestamp(),
    });
    const logId = makeSafeId('log');
    batch.set(doc(db, 'auditLogs', logId), {
      id: logId,
      actorUid: params.actorUid,
      actorName: safeActorName(params.actorName),
      action: 'CREATE_QUOTATION',
      targetCollection: 'quotations',
      targetId: qId,
      summary: safeAuditSummary(`Sent quotation for ${params.order.orderRef} totaling UGX ${Math.round(totalAmount).toLocaleString('en-UG')}.`),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return quotation as unknown as QuotationRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `quotations/${qId}`);
  }
}

export async function respondToQuotation(
  quotation: QuotationRecord,
  order: OrderRecord,
  accept: boolean
): Promise<void> {
  const path = `quotations/${quotation.id}`;
  const nextQuotationStatus = accept ? 'Accepted' : 'Declined';
  const nextOrderStatus = accept ? OrderStatus.CONFIRMED : OrderStatus.CANCELLED;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'quotations', quotation.id), {
      status: nextQuotationStatus,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'orders', order.id), stripUndefined({
      status: nextOrderStatus,
      cancelReason: accept ? undefined : 'Customer declined quotation',
      updatedAt: serverTimestamp(),
    }));
    batch.update(doc(db, 'orderTrackings', order.trackingKey), {
      status: nextOrderStatus,
      updatedAt: serverTimestamp(),
    });

    const custNotifId = makeSafeId('ntf');
    batch.set(doc(db, 'notifications', custNotifId), {
      id: custNotifId,
      recipientId: order.customerId,
      recipientRole: 'customer',
      title: safeNotifTitle(accept ? 'Quotation Accepted' : 'Quotation Declined'),
      message: safeNotifMessage(
        accept
          ? `Order ${order.orderRef} is now Confirmed. You can proceed with payment or wait for scheduling.`
          : `Quotation for ${order.orderRef} was declined.`
      ),
      relatedOrderId: order.id,
      relatedOrderRef: order.orderRef,
      read: false,
      createdAt: serverTimestamp(),
    });

    const adminNotifId = makeSafeId('ntf');
    batch.set(doc(db, 'notifications', adminNotifId), {
      id: adminNotifId,
      recipientId: 'admin_broadcast',
      recipientRole: 'admin',
      title: safeNotifTitle(accept ? 'Quotation Accepted' : 'Quotation Declined'),
      message: safeNotifMessage(`${order.customerName} ${accept ? 'accepted' : 'declined'} quotation for ${order.orderRef}.`),
      relatedOrderId: order.id,
      relatedOrderRef: order.orderRef,
      read: false,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchCustomerQuotations(customerId: string): Promise<QuotationRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'quotations'), where('customerId', '==', customerId), limit(60))
    );
    return snap.docs.map((d) => d.data() as QuotationRecord);
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return [];
    }
    handleFirestoreError(error, OperationType.LIST, 'quotations');
  }
}

export async function fetchAllQuotationsAdmin(): Promise<QuotationRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'quotations'), orderBy('createdAt', 'desc'), limit(120)));
    return snap.docs.map((d) => d.data() as QuotationRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'quotations');
  }
}

// ==========================================
// PAYMENT MANAGEMENT (NO FALSE SUCCESS)
// ==========================================

export async function submitCustomerPaymentReference(params: {
  order: OrderRecord;
  amount: number;
  method: PaymentMethod;
  transactionReference: string;
  note?: string;
}): Promise<void> {
  const payId = makeSafeId('pay');
  const cleanAmount = Math.max(1, Math.round(params.amount));
  const payload = stripUndefined({
    id: payId,
    orderId: params.order.id,
    orderRef: params.order.orderRef,
    customerId: params.order.customerId,
    amount: cleanAmount,
    currency: 'UGX' as const,
    method: params.method,
    transactionReference: sanitizeStr(params.transactionReference, 120),
    status: 'Awaiting Verification' as const,
    note: params.note ? sanitizeStr(params.note, 400) : undefined,
    paymentDate: new Date().toISOString().slice(0, 10),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'payments', payId), payload);
    batch.update(doc(db, 'orders', params.order.id), {
      paymentStatus: PaymentStatus.AWAITING_VERIFICATION,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'orderTrackings', params.order.trackingKey), {
      paymentStatus: PaymentStatus.AWAITING_VERIFICATION,
      updatedAt: serverTimestamp(),
    });

    const adminNotifId = makeSafeId('ntf');
    batch.set(doc(db, 'notifications', adminNotifId), {
      id: adminNotifId,
      recipientId: 'admin_broadcast',
      recipientRole: 'admin',
      title: safeNotifTitle('Payment Reference Submitted'),
      message: safeNotifMessage(`${params.order.customerName} submitted ${params.method} ref "${params.transactionReference}" (${cleanAmount.toLocaleString('en-UG')} UGX) for ${params.order.orderRef}.`),
      relatedOrderId: params.order.id,
      relatedOrderRef: params.order.orderRef,
      read: false,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `payments/${payId}`);
  }
}

export async function adminRecordOrVerifyPayment(params: {
  order: OrderRecord;
  existingPayment?: PaymentRecord;
  amount: number;
  method: PaymentMethod;
  transactionReference?: string;
  paymentDate: string;
  action: 'Verify' | 'Reject' | 'Refund';
  note?: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const payId = params.existingPayment ? params.existingPayment.id : makeSafeId('pay');
  const cleanAmount = Math.max(1, Math.round(params.amount));

  let newPaidAmount = params.order.paidAmount || 0;
  let newPaymentStatus = params.order.paymentStatus;
  let paymentDocStatus: PaymentRecord['status'] = 'Verified';

  if (params.action === 'Verify') {
    newPaidAmount = newPaidAmount + cleanAmount;
    newPaymentStatus =
      params.order.totalAmount > 0 && newPaidAmount >= params.order.totalAmount
        ? PaymentStatus.PAID
        : PaymentStatus.PARTIALLY_PAID;
    paymentDocStatus = 'Verified';
  } else if (params.action === 'Reject') {
    paymentDocStatus = 'Rejected';
    newPaymentStatus = newPaidAmount > 0 ? PaymentStatus.PARTIALLY_PAID : PaymentStatus.UNPAID;
  } else {
    paymentDocStatus = 'Refunded';
    newPaidAmount = Math.max(0, newPaidAmount - cleanAmount);
    newPaymentStatus = PaymentStatus.REFUNDED;
  }

  const newBalance = Math.max(0, (params.order.totalAmount || 0) - newPaidAmount);

  try {
    const batch = writeBatch(db);
    const payPayload = stripUndefined({
      id: payId,
      orderId: params.order.id,
      orderRef: params.order.orderRef,
      customerId: params.order.customerId,
      amount: cleanAmount,
      currency: 'UGX' as const,
      method: params.method,
      transactionReference: params.transactionReference
        ? sanitizeStr(params.transactionReference, 120)
        : undefined,
      status: paymentDocStatus,
      verifiedBy: params.actorUid,
      verifiedByName: safeActorName(params.actorName),
      note: params.note ? sanitizeStr(params.note, 400) : undefined,
      paymentDate: sanitizeStr(params.paymentDate, 40),
      updatedAt: serverTimestamp(),
    });

    if (params.existingPayment) {
      batch.update(doc(db, 'payments', payId), payPayload);
    } else {
      batch.set(doc(db, 'payments', payId), { ...payPayload, createdAt: serverTimestamp() });
    }

    batch.update(doc(db, 'orders', params.order.id), {
      paidAmount: newPaidAmount,
      balanceAmount: newBalance,
      paymentStatus: newPaymentStatus,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'orderTrackings', params.order.trackingKey), {
      paymentStatus: newPaymentStatus,
      updatedAt: serverTimestamp(),
    });

    const custNotifId = makeSafeId('ntf');
    batch.set(doc(db, 'notifications', custNotifId), {
      id: custNotifId,
      recipientId: params.order.customerId,
      recipientRole: 'customer',
      title: safeNotifTitle(`Payment ${paymentDocStatus}`),
      message: safeNotifMessage(`Payment of UGX ${cleanAmount.toLocaleString('en-UG')} (${params.method}) for ${params.order.orderRef} was marked ${paymentDocStatus}. Remaining balance: UGX ${newBalance.toLocaleString('en-UG')}.`),
      relatedOrderId: params.order.id,
      relatedOrderRef: params.order.orderRef,
      read: false,
      createdAt: serverTimestamp(),
    });

    const logId = makeSafeId('log');
    batch.set(doc(db, 'auditLogs', logId), {
      id: logId,
      actorUid: params.actorUid,
      actorName: safeActorName(params.actorName),
      action: `PAYMENT_${params.action.toUpperCase()}`,
      targetCollection: 'payments',
      targetId: payId,
      summary: safeAuditSummary(`${params.action} payment of UGX ${cleanAmount.toLocaleString('en-UG')} for ${params.order.orderRef}.`),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `payments/${payId}`);
  }
}

export async function fetchCustomerPayments(customerId: string): Promise<PaymentRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'payments'), where('customerId', '==', customerId), limit(60))
    );
    return snap.docs.map((d) => d.data() as PaymentRecord);
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return [];
    }
    handleFirestoreError(error, OperationType.LIST, 'payments');
  }
}

export async function fetchAllPaymentsAdmin(): Promise<PaymentRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'payments'), orderBy('createdAt', 'desc'), limit(120)));
    return snap.docs.map((d) => d.data() as PaymentRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'payments');
  }
}

// ==========================================
// NOTIFICATIONS
// ==========================================

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

// ==========================================
// CUSTOMERS, EMPLOYEES, ADMINS, APPOINTMENTS
// ==========================================

export async function updateCustomerProfile(
  uid: string,
  profile: Omit<UserProfile, 'uid' | 'role' | 'createdAt' | 'updatedAt'>,
  _isNew: boolean
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const userRef = doc(db, 'users', uid);
    const existingSnap = await getDoc(userRef);
    const payload = stripUndefined({
      uid,
      fullName: sanitizeStr(profile.fullName, 120),
      phone: sanitizeStr(profile.phone, 20),
      email: profile.email ? sanitizeStr(profile.email, 180) : undefined,
      defaultLocation: profile.defaultLocation ? sanitizeStr(profile.defaultLocation, 240) : undefined,
      savedLocations: profile.savedLocations?.slice(0, 10).map((l) => sanitizeStr(l, 240)),
      role: 'customer' as const,
      updatedAt: serverTimestamp(),
    });
    if (!existingSnap.exists()) {
      await setDoc(userRef, { ...payload, createdAt: serverTimestamp() });
    } else {
      await updateDoc(userRef, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAllCustomersAdmin(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(150)));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function fetchEmployeesAndInvitesAdmin(): Promise<{
  employees: EmployeeRecord[];
  invites: EmployeeInvite[];
}> {
  try {
    const [empSnap, invSnap] = await Promise.all([
      getDocs(query(collection(db, 'employees'), limit(100))),
      getDocs(query(collection(db, 'employeeInvites'), limit(100))),
    ]);
    return {
      employees: empSnap.docs.map((d) => d.data() as EmployeeRecord),
      invites: invSnap.docs.map((d) => d.data() as EmployeeInvite),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'employees');
  }
}

export async function inviteEmployeeAdmin(params: {
  email: string;
  fullName: string;
  phone: string;
  department: string;
  role: 'technician' | 'sales' | 'operations';
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const cleanEmail = params.email.trim().toLowerCase();
  const path = `employeeInvites/${cleanEmail}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'employeeInvites', cleanEmail), {
      email: cleanEmail,
      fullName: sanitizeStr(params.fullName, 120),
      phone: sanitizeStr(params.phone, 20),
      department: sanitizeStr(params.department, 80),
      role: params.role,
      active: true,
      invitedBy: params.actorUid,
      createdAt: serverTimestamp(),
    });
    const logId = makeSafeId('log');
    batch.set(doc(db, 'auditLogs', logId), {
      id: logId,
      actorUid: params.actorUid,
      actorName: safeActorName(params.actorName),
      action: 'INVITE_EMPLOYEE',
      targetCollection: 'employeeInvites',
      targetId: makeSafeId('emp_inv'),
      summary: safeAuditSummary(`Invited employee ${params.fullName} (${cleanEmail}) as ${params.role}.`),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleEmployeeActiveAdmin(
  emp: EmployeeRecord,
  active: boolean,
  actorUid: string,
  actorName: string
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'employees', emp.uid), {
      active,
      updatedAt: serverTimestamp(),
    });
    const logId = makeSafeId('log');
    batch.set(doc(db, 'auditLogs', logId), {
      id: logId,
      actorUid,
      actorName: safeActorName(actorName),
      action: active ? 'ACTIVATE_EMPLOYEE' : 'DEACTIVATE_EMPLOYEE',
      targetCollection: 'employees',
      targetId: emp.uid,
      summary: safeAuditSummary(`${active ? 'Activated' : 'Deactivated'} employee ${emp.fullName}.`),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `employees/${emp.uid}`);
  }
}

export async function deleteEmployeeInviteAdmin(email: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'employeeInvites', email.toLowerCase()));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `employeeInvites/${email}`);
  }
}

export async function inviteAdminUser(params: {
  email: string;
  fullName: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const cleanEmail = params.email.trim().toLowerCase();
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'adminInvites', cleanEmail), {
      email: cleanEmail,
      fullName: sanitizeStr(params.fullName, 120),
      role: 'admin',
      invitedBy: params.actorUid,
      createdAt: serverTimestamp(),
    });
    const logId = makeSafeId('log');
    batch.set(doc(db, 'auditLogs', logId), {
      id: logId,
      actorUid: params.actorUid,
      actorName: safeActorName(params.actorName),
      action: 'INVITE_ADMIN',
      targetCollection: 'adminInvites',
      targetId: makeSafeId('adm_inv'),
      summary: safeAuditSummary(`Invited administrator ${params.fullName} (${cleanEmail}).`),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `adminInvites/${cleanEmail}`);
  }
}

export async function fetchAllAdmins(): Promise<AdminRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(50)));
    return snap.docs.map((d) => d.data() as AdminRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}

export async function fetchEmployeeAppointments(employeeUid: string): Promise<AppointmentRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'appointments'), where('employeeId', '==', employeeUid), limit(80))
    );
    return snap.docs.map((d) => d.data() as AppointmentRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'appointments');
  }
}

export async function employeeUpdateJobProgress(params: {
  order: OrderRecord;
  appointment?: AppointmentRecord;
  nextStatus: OrderStatus;
  workNote: string;
  employeeName: string;
}): Promise<void> {
  const { order, appointment, nextStatus, workNote, employeeName } = params;
  const cleanNote = sanitizeStr(`[${employeeName}] ${workNote}`, 400);
  const nextNotes = [...(order.workNotes || []), cleanNote].slice(-30);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', order.id), {
      status: nextStatus,
      workNotes: nextNotes,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'orderTrackings', order.trackingKey), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });

    if (appointment) {
      const apptStatus =
        nextStatus === OrderStatus.COMPLETED
          ? 'Completed'
          : nextStatus === OrderStatus.IN_PROGRESS
          ? 'In Progress'
          : 'Scheduled';
      batch.update(doc(db, 'appointments', appointment.id), {
        status: apptStatus,
        notes: sanitizeStr(workNote, 800),
        updatedAt: serverTimestamp(),
      });
    }

    const custNotifId = makeSafeId('ntf');
    batch.set(doc(db, 'notifications', custNotifId), {
      id: custNotifId,
      recipientId: order.customerId,
      recipientRole: 'customer',
      title: safeNotifTitle(`Job Update: ${nextStatus}`),
      message: safeNotifMessage(`${employeeName} updated ${order.orderRef} to "${nextStatus}". ${workNote}`),
      relatedOrderId: order.id,
      relatedOrderRef: order.orderRef,
      read: false,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

// ==========================================
// ENQUIRIES & AUDIT LOGS
// ==========================================

export async function submitEnquiry(params: {
  userId: string;
  name: string;
  phone: string;
  subject: string;
  message: string;
}): Promise<void> {
  const enqId = makeSafeId('enq');
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'enquiries', enqId), {
      id: enqId,
      userId: params.userId,
      name: sanitizeStr(params.name, 120),
      phone: sanitizeStr(params.phone, 20),
      subject: sanitizeStr(params.subject, 160),
      message: sanitizeStr(params.message, 1200),
      status: 'Open',
      createdAt: serverTimestamp(),
    });
    const adminNotifId = makeSafeId('ntf');
    batch.set(doc(db, 'notifications', adminNotifId), {
      id: adminNotifId,
      recipientId: 'admin_broadcast',
      recipientRole: 'admin',
      title: safeNotifTitle('New Customer Enquiry'),
      message: safeNotifMessage(`${params.name} (${params.phone}) sent enquiry: ${params.subject}`),
      read: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `enquiries/${enqId}`);
  }
}

export async function fetchEnquiriesAdmin(): Promise<EnquiryRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'enquiries'), orderBy('createdAt', 'desc'), limit(80)));
    return snap.docs.map((d) => d.data() as EnquiryRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'enquiries');
  }
}

export async function resolveEnquiryAdmin(enquiryId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'enquiries', enquiryId), { status: 'Resolved' });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `enquiries/${enquiryId}`);
  }
}

export async function fetchAuditLogsAdmin(): Promise<AuditLogRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(100)));
    return snap.docs.map((d) => d.data() as AuditLogRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'auditLogs');
  }
}

export function extractNotificationsSnapshotDocs(docs: { data: () => unknown }[]): NotificationRecord[] {
  return docs.map((d) => d.data() as NotificationRecord);
}
