import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CloudUpload,
  Download,
  FileSpreadsheet,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AdminOrderModal } from '../components/admin/AdminOrderModal';
import { BrandLogo, StatusLabel } from '../components/CommonUI';
import { uploadImageToStorage } from '../services/firebase';
import {
  deleteEmployeeInviteAdmin,
  deleteProduct,
  deleteService,
  fetchAllAdmins,
  fetchAllCustomersAdmin,
  fetchAllOrdersAdmin,
  fetchAllPaymentsAdmin,
  fetchAllQuotationsAdmin,
  fetchAuditLogsAdmin,
  fetchEmployeesAndInvitesAdmin,
  fetchEnquiriesAdmin,
  fetchInventoryLogs,
  inviteAdminUser,
  inviteEmployeeAdmin,
  resolveEnquiryAdmin,
  saveBusinessSettings,
  saveCategory,
  saveProduct,
  saveService,
  seedDefaultCatalogToCloud,
  toggleEmployeeActiveAdmin,
} from '../services/firestoreService';
import {
  AdminRecord,
  AuditLogRecord,
  BusinessSettings,
  Category,
  EmployeeInvite,
  EmployeeRecord,
  EnquiryRecord,
  InventoryLogRecord,
  OrderRecord,
  OrderStatus,
  PaymentRecord,
  ProductItem,
  QuotationRecord,
  ServiceItem,
  UserProfile,
  UserRole,
} from '../types';
import {
  downloadBusinessReportPDF,
  exportToCSV,
  formatDateTime,
  formatUGX,
  makeSafeId,
  toDateObj,
} from '../utils/formatters';

interface AdminDashboardPageProps {
  userId?: string;
  actorName: string;
  role: UserRole;
  categories: Category[];
  services: ServiceItem[];
  products: ProductItem[];
  settings: BusinessSettings;
  isCloudSeeded: boolean;
  onRefreshCatalog: () => Promise<void>;
}

type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'services'
  | 'people'
  | 'reports'
  | 'settings';

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  userId,
  actorName,
  role,
  categories,
  services,
  products,
  settings,
  isCloudSeeded,
  onRefreshCatalog,
}) => {
  const isAuthorized = role === 'admin' || role === 'super_admin';
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [employees, setEmployees] = useState<EmployeeRecord[]>([]);
  const [employeeInvites, setEmployeeInvites] = useState<EmployeeInvite[]>([]);
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [inventoryLogs, setInventoryLogs] = useState<InventoryLogRecord[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);

  // Order filters & modal
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);

  // Product Form
  const [editingProd, setEditingProd] = useState<ProductItem | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodSku, setProdSku] = useState('');
  const [prodCatId, setProdCatId] = useState(categories[0]?.id || 'cat_technology');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCost, setProdCost] = useState('');
  const [prodStock, setProdStock] = useState('10');
  const [prodLowStock, setProdLowStock] = useState('3');
  const [prodDesc, setProdDesc] = useState('');
  const [prodImgUrl, setProdImgUrl] = useState('');
  const [prodAvailable, setProdAvailable] = useState(true);
  const [prodFeatured, setProdFeatured] = useState(true);

  // Category & Service Form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catIcon, setCatIcon] = useState('cpu');
  const [editingSrv, setEditingSrv] = useState<ServiceItem | null>(null);
  const [srvName, setSrvName] = useState('');
  const [srvCatId, setSrvCatId] = useState(categories[0]?.id || 'cat_technology');
  const [srvDesc, setSrvDesc] = useState('');
  const [srvPricingMode, setSrvPricingMode] = useState<'quotation_only' | 'starting_from' | 'fixed'>('quotation_only');
  const [srvBasePrice, setSrvBasePrice] = useState('');
  const [srvDuration, setSrvDuration] = useState('');
  const [srvImgUrl, setSrvImgUrl] = useState('');
  const [srvAvailable, setSrvAvailable] = useState(true);

  // Staff Forms
  const [custSearch, setCustSearch] = useState('');
  const [empEmail, setEmpEmail] = useState('');
  const [empName, setEmpName] = useState('');
  const [empPhone, setEmpPhone] = useState('');
  const [empDept, setEmpDept] = useState('Engineering');
  const [empRole, setEmpRole] = useState<'technician' | 'sales' | 'operations'>('technician');
  const [admEmail, setAdmEmail] = useState('');
  const [admName, setAdmName] = useState('');

  // Report Period
  const [reportRange, setReportRange] = useState<'daily' | 'weekly' | 'monthly' | 'all'>('monthly');

  // Business Settings Form
  const [cfg, setCfg] = useState<BusinessSettings>(settings);
  const [phonesText, setPhonesText] = useState(settings.phones.join(', '));
  const [saving, setSaving] = useState(false);

  const loadAllAdminData = async () => {
    if (!isAuthorized) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [
        ordData,
        quotData,
        payData,
        custData,
        empRes,
        admData,
        invData,
        enqData,
        logData,
      ] = await Promise.all([
        fetchAllOrdersAdmin(),
        fetchAllQuotationsAdmin(),
        fetchAllPaymentsAdmin(),
        fetchAllCustomersAdmin(),
        fetchEmployeesAndInvitesAdmin(),
        fetchAllAdmins(),
        fetchInventoryLogs(),
        fetchEnquiriesAdmin(),
        fetchAuditLogsAdmin(),
      ]);
      setOrders(ordData);
      setQuotations(quotData);
      setPayments(payData);
      setCustomers(custData);
      setEmployees(empRes.employees);
      setEmployeeInvites(empRes.invites);
      setAdmins(admData);
      setInventoryLogs(invData);
      setEnquiries(enqData);
      setAuditLogs(logData);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Unable to load admin operations data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAllAdminData();
  }, [isAuthorized, userId]);

  useEffect(() => {
    setCfg(settings);
    setPhonesText(settings.phones.join(', '));
  }, [settings]);

  // 10 Requested KPIs
  const kpis = useMemo(() => {
    const newOrders = orders.filter((o) => o.status === OrderStatus.SUBMITTED).length;
    const pendingQuotes = orders.filter(
      (o) =>
        o.orderType === 'service' &&
        (o.status === OrderStatus.SUBMITTED ||
          o.status === OrderStatus.UNDER_REVIEW ||
          o.status === OrderStatus.AWAITING_CUSTOMER_APPROVAL)
    ).length;
    const confirmedOrders = orders.filter((o) => o.status === OrderStatus.CONFIRMED).length;
    const completedOrders = orders.filter((o) => o.status === OrderStatus.COMPLETED).length;
    const lowStockProducts = products.filter((p) => p.stockQty <= p.lowStockThreshold);
    const verifiedRevenue = payments
      .filter((p) => p.status === 'Verified')
      .reduce((acc, p) => acc + p.amount, 0);
    const outstandingBalances = orders
      .filter((o) => o.status !== OrderStatus.CANCELLED)
      .reduce((acc, o) => acc + (o.balanceAmount || 0), 0);

    return {
      totalOrders: orders.length,
      newOrders,
      pendingQuotes,
      confirmedOrders,
      completedOrders,
      totalCustomers: customers.length,
      totalProducts: products.length,
      lowStockProducts,
      verifiedRevenue,
      outstandingBalances,
    };
  }, [orders, products, payments, customers]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const statusOk = orderStatusFilter === 'ALL' || o.status === orderStatusFilter;
      const qOk =
        !q ||
        o.orderRef.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        (o.serviceName || '').toLowerCase().includes(q);
      return statusOk && qOk;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const reportOrders = useMemo(() => {
    const now = Date.now();
    const cutoff =
      reportRange === 'daily'
        ? now - 86400000
        : reportRange === 'weekly'
        ? now - 7 * 86400000
        : reportRange === 'monthly'
        ? now - 30 * 86400000
        : 0;
    return orders.filter((o) => toDateObj(o.createdAt).getTime() >= cutoff);
  }, [orders, reportRange]);

  if (!isAuthorized) {
    return (
      <div className="max-w-lg mx-auto rounded-3xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-4">
        <Lock className="w-10 h-10 text-rose-600 mx-auto" />
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          Administrator Access Denied
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Only verified TOGIC TECHNOLOGIES administrators can access business management, inventory, and financial controls.
        </p>
      </div>
    );
  }

  const handleSeedCloud = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      await seedDefaultCatalogToCloud(userId, actorName);
      await onRefreshCatalog();
      await loadAllAdminData();
      setToast('Default TOGIC TECHNOLOGIES catalog & settings initialized in Firestore.');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Unable to initialize cloud catalog.');
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (file: File, folder: string, setter: (url: string) => void) => {
    try {
      const url = await uploadImageToStorage(file, folder);
      setter(url);
      setToast('Image uploaded to Firebase Storage.');
    } catch (err) {
      setToast(
        err instanceof Error
          ? `${err.message} (You can also paste a direct HTTPS image URL.)`
          : 'Upload failed.'
      );
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    if (prodName.trim().length < 2) {
      setToast('Product name must be at least 2 characters.');
      return;
    }
    if (prodDesc.trim().length < 5) {
      setToast('Product description must be at least 5 characters.');
      return;
    }
    const cat = categories.find((c) => c.id === prodCatId) || categories[0];
    if (!cat) {
      setToast('Create or initialize a category before adding products.');
      return;
    }
    const rawSku = prodSku.trim();
    const cleanSku = rawSku.length >= 2 ? rawSku : `TOG-${Date.now().toString().slice(-4)}`;
    setSaving(true);
    try {
      await saveProduct(
        {
          id: editingProd ? editingProd.id : makeSafeId('prod'),
          categoryId: cat.id,
          categoryName: cat.name,
          name: prodName.trim(),
          sku: cleanSku,
          description: prodDesc.trim(),
          sellingPrice: Number(prodPrice) || 0,
          purchaseCost: prodCost ? Number(prodCost) : undefined,
          stockQty: Number(prodStock) || 0,
          lowStockThreshold: Number(prodLowStock) || 3,
          available: prodAvailable,
          featured: prodFeatured,
          imageUrl: prodImgUrl.trim() || undefined,
        },
        !editingProd,
        editingProd ? editingProd.stockQty : 0,
        userId,
        actorName
      );
      setEditingProd(null);
      setProdName('');
      setProdSku('');
      setProdPrice('');
      setProdCost('');
      setProdDesc('');
      setProdImgUrl('');
      await onRefreshCatalog();
      await loadAllAdminData();
      setToast('Product and inventory saved.');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    if (catName.trim().length < 2) {
      setToast('Category name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      const id = makeSafeId('cat');
      const rawSlug = catName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      const slug = rawSlug.length >= 2 ? rawSlug : id;
      await saveCategory(
        {
          id,
          name: catName.trim(),
          slug,
          description: catDesc.trim() || undefined,
          iconKey: catIcon,
          sortOrder: categories.length + 1,
          active: true,
        },
        true,
        userId,
        actorName
      );
      setCatName('');
      setCatDesc('');
      await onRefreshCatalog();
      await loadAllAdminData();
      setToast('Category created.');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    if (srvName.trim().length < 2) {
      setToast('Service name must be at least 2 characters.');
      return;
    }
    if (srvDesc.trim().length < 5) {
      setToast('Service description must be at least 5 characters.');
      return;
    }
    const cat = categories.find((c) => c.id === srvCatId) || categories[0];
    if (!cat) {
      setToast('Create or initialize a category before adding services.');
      return;
    }
    setSaving(true);
    try {
      await saveService(
        {
          id: editingSrv ? editingSrv.id : makeSafeId('srv'),
          categoryId: cat.id,
          categoryName: cat.name,
          name: srvName.trim(),
          description: srvDesc.trim(),
          pricingMode: srvPricingMode,
          basePrice: srvBasePrice ? Number(srvBasePrice) : undefined,
          available: srvAvailable,
          popular: true,
          imageUrl: srvImgUrl.trim() || undefined,
          estimatedDuration: srvDuration.trim() || undefined,
        },
        !editingSrv,
        userId,
        actorName
      );
      setEditingSrv(null);
      setSrvName('');
      setSrvDesc('');
      setSrvBasePrice('');
      setSrvDuration('');
      setSrvImgUrl('');
      await onRefreshCatalog();
      await loadAllAdminData();
      setToast('Service saved.');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Unable to save service.');
    } finally {
      setSaving(false);
    }
  };

  const handleInviteEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    if (empName.trim().length < 2 || empPhone.trim().length < 9 || empDept.trim().length < 2) {
      setToast('Enter full name (min 2 chars), valid phone number (min 9 digits), and department.');
      return;
    }
    setSaving(true);
    try {
      await inviteEmployeeAdmin({
        email: empEmail,
        fullName: empName,
        phone: empPhone,
        department: empDept,
        role: empRole,
        actorUid: userId,
        actorName,
      });
      setEmpEmail('');
      setEmpName('');
      setEmpPhone('');
      await loadAllAdminData();
      setToast('Employee invite created. They will activate automatically on Google Sign-In.');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Unable to invite employee.');
    } finally {
      setSaving(false);
    }
  };

  const handleInviteAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    if (admName.trim().length < 2) {
      setToast('Administrator name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      await inviteAdminUser({
        email: admEmail,
        fullName: admName,
        actorUid: userId,
        actorName,
      });
      setAdmEmail('');
      setAdmName('');
      await loadAllAdminData();
      setToast('Administrator invitation created.');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Unable to invite admin.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    if (
      cfg.companyName.trim().length < 2 ||
      cfg.motto.trim().length < 2 ||
      cfg.businessHours.trim().length < 2
    ) {
      setToast('Company name, motto, and business hours must each be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      const phones = phonesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const validPhones = phones.length > 0 ? phones : settings.phones;
      const whatsappNumbers = validPhones.map((p) => {
        const d = p.replace(/\D/g, '');
        return d.startsWith('256') ? `+${d}` : d.startsWith('0') ? `+256${d.slice(1)}` : `+256${d}`;
      });
      await saveBusinessSettings(
        {
          ...cfg,
          logoUrl: cfg.logoUrl.trim() || settings.logoUrl,
          phones: validPhones,
          whatsappNumbers: whatsappNumbers.length > 0 ? whatsappNumbers : settings.whatsappNumbers,
        },
        userId,
        actorName
      );
      await onRefreshCatalog();
      await loadAllAdminData();
      setToast('Business settings saved.');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const exportReport = (format: 'csv' | 'pdf') => {
    const headers = ['Order Ref', 'Type', 'Customer', 'Phone', 'Total (UGX)', 'Paid (UGX)', 'Balance (UGX)', 'Status', 'Payment'];
    const rows = reportOrders.map((o) => [
      o.orderRef,
      o.orderType,
      o.customerName,
      o.customerPhone,
      String(o.totalAmount),
      String(o.paidAmount),
      String(o.balanceAmount),
      o.status,
      o.paymentStatus,
    ]);

    if (format === 'csv') {
      exportToCSV(`TOGIC-Report-${reportRange}.csv`, headers, rows);
    } else {
      const rev = reportOrders.reduce((s, o) => s + (o.paidAmount || 0), 0);
      const bal = reportOrders.reduce((s, o) => s + (o.balanceAmount || 0), 0);
      const prodCount = reportOrders.filter((o) => o.orderType === 'product').length;
      const srvCount = reportOrders.filter((o) => o.orderType === 'service').length;
      downloadBusinessReportPDF(
        `Business Report (${reportRange.toUpperCase()})`,
        settings,
        [
          { label: 'Orders in Period', value: String(reportOrders.length) },
          { label: 'Product Orders vs Service Requests', value: `${prodCount} products / ${srvCount} services` },
          { label: 'Collected Revenue', value: formatUGX(rev) },
          { label: 'Outstanding Balances', value: formatUGX(bal) },
          { label: 'Catalog Products / Low-Stock', value: `${products.length} total / ${kpis.lowStockProducts.length} low` },
        ],
        headers,
        rows
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Admin Header */}
      <div className="rounded-3xl bg-[#080514] dark:bg-[#110B24] border border-transparent dark:border-slate-800 text-white p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <BrandLogo logoUrl={settings.logoUrl} size="md" />
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
              <ShieldCheck className="w-4 h-4" />
              <span>{role === 'super_admin' ? 'Super Administrator' : 'Administrator'} Console</span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold mt-0.5">
              {settings.companyName} — Business Operations
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isCloudSeeded && (
            <button
              disabled={saving}
              onClick={() => void handleSeedCloud()}
              data-burst="true"
              className="btn-sheen inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00A8E8] text-[#080514] text-xs font-bold cursor-pointer"
            >
              <CloudUpload className="w-4 h-4" />
              <span>Initialize Default Catalog in Cloud</span>
            </button>
          )}
          <button
            onClick={() => void loadAllAdminData()}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
          >
            Refresh Data
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs with Sliding Pill */}
      <div className="flex items-center gap-1.5 overflow-x-auto max-w-full min-w-0 pb-1">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'orders', label: `Orders & Quotes (${orders.length})` },
            { id: 'products', label: `Products & Stock (${products.length})` },
            { id: 'services', label: `Services & Categories (${services.length})` },
            { id: 'people', label: `Customers & Staff` },
            { id: 'reports', label: 'Reports' },
            { id: 'settings', label: 'Business Settings' },
          ] as { id: AdminTab; label: string }[]
        ).map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`relative px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'text-white'
                  : 'bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="admin-sub-tab"
                  transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-[#7C2AE8] shadow-sm shadow-violet-600/35"
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
      </div>

      {toast && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 px-4 py-3 text-xs font-medium text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
          <span>{toast}</span>
          <button onClick={() => setToast(null)} className="font-bold cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* 1. OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { label: 'Total Orders', value: kpis.totalOrders },
              { label: 'New Orders', value: kpis.newOrders },
              { label: 'Pending Quotations', value: kpis.pendingQuotes },
              { label: 'Confirmed Orders', value: kpis.confirmedOrders },
              { label: 'Completed Orders', value: kpis.completedOrders },
              { label: 'Total Customers', value: kpis.totalCustomers },
              { label: 'Total Products', value: kpis.totalProducts },
              { label: 'Low-Stock Products', value: kpis.lowStockProducts.length, warn: kpis.lowStockProducts.length > 0 },
              { label: 'Verified Revenue', value: formatUGX(kpis.verifiedRevenue) },
              { label: 'Outstanding Balances', value: formatUGX(kpis.outstandingBalances) },
            ].map((item, idx) => (
              <div
                key={idx}
                className={`togic-card rounded-2xl border p-4 ${
                  item.warn
                    ? 'border-amber-300 dark:border-amber-700/70 bg-amber-50/40 dark:bg-amber-950/30'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#110B24]'
                }`}
              >
                <div className="text-xs text-slate-500 dark:text-slate-400">{item.label}</div>
                <div className="font-mono font-bold text-lg text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Low-Stock Alerts */}
            <div className="togic-card rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
                  Low-Stock Threshold Alerts
                </h2>
              </div>
              {kpis.lowStockProducts.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">All products are adequately stocked.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {kpis.lowStockProducts.map((p) => (
                    <div key={p.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100">{p.name}</div>
                        <div className="text-slate-500 dark:text-slate-400">{p.sku}</div>
                      </div>
                      <span className="font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                        {p.stockQty} left (min {p.lowStockThreshold})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Audit Logs */}
            <div className="togic-card rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
                Administrative Audit Trail
              </h2>
              {auditLogs.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">Audit entries will appear as staff perform actions.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
                  {auditLogs.slice(0, 10).map((log) => (
                    <div key={log.id} className="py-2 text-xs">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">{log.summary}</div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {log.actorName} · {log.action} · {formatDateTime(log.createdAt)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. ORDERS & QUOTATIONS TAB */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search by TOG ref, customer name, phone, or service..."
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm"
              />
            </div>
            <select
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value)}
              className="h-11 px-3 rounded-xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-sm"
            >
              <option value="ALL">All Statuses</option>
              {Object.values(OrderStatus).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4 font-semibold">Ref</th>
                  <th className="py-3 px-4 font-semibold">Customer</th>
                  <th className="py-3 px-4 font-semibold">Details</th>
                  <th className="py-3 px-4 font-semibold text-right">Total</th>
                  <th className="py-3 px-4 font-semibold text-right">Balance</th>
                  <th className="py-3 px-4 font-semibold">Order Status</th>
                  <th className="py-3 px-4 font-semibold">Payment</th>
                  <th className="py-3 px-4 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500 dark:text-slate-400">
                      Loading orders...
                    </td>
                  </tr>
                ) : filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500 dark:text-slate-400">
                      No orders found.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono font-bold text-[#7C2AE8] dark:text-violet-400 whitespace-nowrap">
                        {o.orderRef}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">{o.customerName}</div>
                        <div className="text-slate-500 dark:text-slate-400">{o.customerPhone}</div>
                      </td>
                      <td className="py-3 px-4 max-w-[220px] truncate text-slate-700 dark:text-slate-300">
                        {o.serviceName ||
                          (o.items && o.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')) ||
                          'Order'}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100 text-right tabular-nums whitespace-nowrap">
                        {o.totalAmount > 0 ? formatUGX(o.totalAmount) : 'Pending'}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100 text-right tabular-nums whitespace-nowrap">
                        {formatUGX(o.balanceAmount)}
                      </td>
                      <td className="py-3 px-4">
                        <StatusLabel status={o.status} />
                      </td>
                      <td className="py-3 px-4">
                        <StatusLabel status={o.paymentStatus} />
                      </td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => setSelectedOrder(o)}
                          data-burst="true"
                          className="btn-sheen px-3 py-1.5 rounded-lg bg-[#080514] dark:bg-[#7C2AE8] hover:bg-[#7C2AE8] dark:hover:bg-[#6D28D9] text-white font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. PRODUCTS & INVENTORY TAB */}
      {tab === 'products' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleSaveProduct}
            className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-5 space-y-3 self-start"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
                {editingProd ? 'Edit Product' : 'Add New Product'}
              </h2>
              {editingProd && (
                <button
                  type="button"
                  onClick={() => setEditingProd(null)}
                  className="text-xs text-slate-500 dark:text-slate-400 cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <input
              type="text"
              required
              value={prodName}
              onChange={(e) => setProdName(e.target.value)}
              placeholder="Product Name"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={prodSku}
                onChange={(e) => setProdSku(e.target.value)}
                placeholder="SKU (e.g. TOG-BAT-100)"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-mono"
              />
              <select
                value={prodCatId}
                onChange={(e) => setProdCatId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                required
                min={0}
                value={prodPrice}
                onChange={(e) => setProdPrice(e.target.value)}
                placeholder="Selling Price (UGX)"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-mono"
              />
              <input
                type="number"
                min={0}
                value={prodCost}
                onChange={(e) => setProdCost(e.target.value)}
                placeholder="Purchase Cost (UGX)"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                required
                min={0}
                value={prodStock}
                onChange={(e) => setProdStock(e.target.value)}
                placeholder="Stock Quantity"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-mono"
              />
              <input
                type="number"
                required
                min={0}
                value={prodLowStock}
                onChange={(e) => setProdLowStock(e.target.value)}
                placeholder="Low-Stock Alert"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-mono"
              />
            </div>
            <textarea
              required
              rows={2}
              value={prodDesc}
              onChange={(e) => setProdDesc(e.target.value)}
              placeholder="Product description..."
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={prodImgUrl}
                onChange={(e) => setProdImgUrl(e.target.value)}
                placeholder="Image URL (or upload)"
                className="flex-1 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs"
              />
              <label className="px-3 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center cursor-pointer">
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleImageUpload(f, 'products', setProdImgUrl);
                  }}
                />
              </label>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prodAvailable}
                  onChange={(e) => setProdAvailable(e.target.checked)}
                />
                <span>Available for Sale</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prodFeatured}
                  onChange={(e) => setProdFeatured(e.target.checked)}
                />
                <span>Featured on Home</span>
              </label>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] text-white text-sm font-semibold cursor-pointer"
            >
              {saving ? 'Saving...' : editingProd ? 'Update Product' : 'Add Product'}
            </button>
          </form>

          <div className="lg:col-span-7 min-w-0 space-y-4">
            <div className="rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 overflow-x-auto max-w-full">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Product</th>
                    <th className="py-3 px-4 font-semibold text-right">Price</th>
                    <th className="py-3 px-4 font-semibold text-right">Stock</th>
                    <th className="py-3 px-4 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">{p.name}</div>
                        <div className="text-slate-500 dark:text-slate-400">
                          {p.sku} · {p.categoryName} · {p.available ? 'Active' : 'Hidden'}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100 text-right tabular-nums">
                        {formatUGX(p.sellingPrice)}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-right tabular-nums">
                        <span className={p.stockQty <= p.lowStockThreshold ? 'text-amber-700 dark:text-amber-400' : 'text-slate-900 dark:text-slate-100'}>
                          {p.stockQty}
                        </span>
                      </td>
                      <td className="py-3 px-4 flex items-center gap-2">
                        <button
                          onClick={() => {
                            setEditingProd(p);
                            setProdName(p.name);
                            setProdSku(p.sku);
                            setProdCatId(p.categoryId);
                            setProdPrice(String(p.sellingPrice));
                            setProdCost(p.purchaseCost ? String(p.purchaseCost) : '');
                            setProdStock(String(p.stockQty));
                            setProdLowStock(String(p.lowStockThreshold));
                            setProdDesc(p.description);
                            setProdImgUrl(p.imageUrl || '');
                            setProdAvailable(p.available);
                            setProdFeatured(Boolean(p.featured));
                          }}
                          className="text-[#7C2AE8] dark:text-violet-400 font-semibold cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => {
                            if (userId) {
                              void deleteProduct(p.id, p.name, userId, actorName)
                                .then(async () => {
                                  if (editingProd?.id === p.id) setEditingProd(null);
                                  await onRefreshCatalog();
                                  await loadAllAdminData();
                                  setToast(`Deleted product "${p.name}".`);
                                })
                                .catch((err) =>
                                  setToast(err instanceof Error ? err.message : 'Unable to delete product.')
                                );
                            }
                          }}
                          className="text-rose-600 dark:text-rose-400 cursor-pointer"
                          aria-label="Delete product"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-4 space-y-2">
              <h3 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">Stock Movement History</h3>
              {inventoryLogs.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">Stock adjustments will appear here automatically.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-52 overflow-y-auto text-xs text-slate-700 dark:text-slate-300">
                  {inventoryLogs.slice(0, 15).map((l) => (
                    <div key={l.id} className="py-2 flex justify-between gap-2">
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">{l.productName}</span> — {l.reason}
                      </div>
                      <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                        {l.changeQty >= 0 ? `+${l.changeQty}` : l.changeQty} (New: {l.newQty})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. SERVICES & CATEGORIES TAB */}
      {tab === 'services' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-5">
            {/* Add Category */}
            <form
              onSubmit={handleSaveCategory}
              className="rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-5 space-y-3"
            >
              <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">Create Category</h2>
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Category Name"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Short description"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm"
                />
                <select
                  value={catIcon}
                  onChange={(e) => setCatIcon(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100"
                >
                  <option value="cpu">Tech Icon</option>
                  <option value="zap">Electrical Icon</option>
                  <option value="shield">Security Icon</option>
                  <option value="car">Automotive Icon</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#080514] dark:bg-[#7C2AE8] hover:opacity-90 text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Category</span>
              </button>
            </form>

            {/* Add / Edit Service */}
            <form
              onSubmit={handleSaveService}
              className="rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
                  {editingSrv ? 'Edit Service' : 'Add Service'}
                </h2>
                {editingSrv && (
                  <button
                    type="button"
                    onClick={() => setEditingSrv(null)}
                    className="text-xs text-slate-500 dark:text-slate-400 cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
              <input
                type="text"
                required
                value={srvName}
                onChange={(e) => setSrvName(e.target.value)}
                placeholder="Service Name"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm"
              />
              <select
                value={srvCatId}
                onChange={(e) => setSrvCatId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={srvPricingMode}
                  onChange={(e) =>
                    setSrvPricingMode(e.target.value as 'quotation_only' | 'starting_from' | 'fixed')
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100"
                >
                  <option value="quotation_only">Quotation Only</option>
                  <option value="starting_from">Starting From (UGX)</option>
                  <option value="fixed">Fixed Price (UGX)</option>
                </select>
                <input
                  type="number"
                  min={0}
                  value={srvBasePrice}
                  onChange={(e) => setSrvBasePrice(e.target.value)}
                  placeholder="Base Price (UGX)"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-mono"
                />
              </div>
              <input
                type="text"
                value={srvDuration}
                onChange={(e) => setSrvDuration(e.target.value)}
                placeholder="Estimated Duration (e.g. 1 - 2 Days)"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm"
              />
              <textarea
                required
                rows={3}
                value={srvDesc}
                onChange={(e) => setSrvDesc(e.target.value)}
                placeholder="Service description..."
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={srvImgUrl}
                  onChange={(e) => setSrvImgUrl(e.target.value)}
                  placeholder="Image URL (or upload)"
                  className="flex-1 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs"
                />
                <label className="px-3 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center cursor-pointer">
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleImageUpload(f, 'services', setSrvImgUrl);
                    }}
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={srvAvailable}
                  onChange={(e) => setSrvAvailable(e.target.checked)}
                />
                <span>Service Available</span>
              </label>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] text-white text-sm font-semibold cursor-pointer"
              >
                {saving ? 'Saving...' : editingSrv ? 'Update Service' : 'Add Service'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 min-w-0 rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 overflow-x-auto max-w-full self-start">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4 font-semibold">Service</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Pricing</th>
                  <th className="py-3 px-4 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {services.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">{s.name}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{s.categoryName}</td>
                    <td className="py-3 px-4 font-mono text-slate-800 dark:text-slate-200">
                      {s.pricingMode === 'quotation_only'
                        ? 'Quotation Only'
                        : formatUGX(s.basePrice)}
                    </td>
                    <td className="py-3 px-4 flex items-center gap-2">
                      <button
                        onClick={() => {
                          setEditingSrv(s);
                          setSrvName(s.name);
                          setSrvCatId(s.categoryId);
                          setSrvDesc(s.description);
                          setSrvPricingMode(s.pricingMode);
                          setSrvBasePrice(s.basePrice ? String(s.basePrice) : '');
                          setSrvDuration(s.estimatedDuration || '');
                          setSrvImgUrl(s.imageUrl || '');
                          setSrvAvailable(s.available);
                        }}
                        className="text-[#7C2AE8] dark:text-violet-400 font-semibold cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          if (userId) {
                            void deleteService(s.id, s.name, userId, actorName)
                              .then(async () => {
                                if (editingSrv?.id === s.id) setEditingSrv(null);
                                await onRefreshCatalog();
                                await loadAllAdminData();
                                setToast(`Deleted service "${s.name}".`);
                              })
                              .catch((err) =>
                                setToast(err instanceof Error ? err.message : 'Unable to delete service.')
                              );
                          }
                        }}
                        className="text-rose-600 dark:text-rose-400 cursor-pointer"
                        aria-label="Delete service"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. CUSTOMERS, EMPLOYEES & ENQUIRIES TAB */}
      {tab === 'people' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Employee Management */}
            <div className="rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
              <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
                Employee & Technician Provisioning
              </h2>
              <form onSubmit={handleInviteEmployee} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={empName}
                  onChange={(e) => setEmpName(e.target.value)}
                  placeholder="Full Name"
                  className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs"
                />
                <input
                  type="email"
                  required
                  value={empEmail}
                  onChange={(e) => setEmpEmail(e.target.value)}
                  placeholder="Google Email Address"
                  className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs"
                />
                <input
                  type="tel"
                  required
                  value={empPhone}
                  onChange={(e) => setEmpPhone(e.target.value)}
                  placeholder="Phone (e.g. 070...)"
                  className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs"
                />
                <input
                  type="text"
                  required
                  value={empDept}
                  onChange={(e) => setEmpDept(e.target.value)}
                  placeholder="Department (e.g. Solar / IT)"
                  className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs"
                />
                <select
                  value={empRole}
                  onChange={(e) =>
                    setEmpRole(e.target.value as 'technician' | 'sales' | 'operations')
                  }
                  className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100"
                >
                  <option value="technician">Technician</option>
                  <option value="sales">Sales</option>
                  <option value="operations">Operations</option>
                </select>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-10 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] text-white text-xs font-semibold cursor-pointer"
                >
                  Invite Employee
                </button>
              </form>

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Active Staff ({employees.length}) & Pending Invites ({employeeInvites.length})
                </div>
                {employees.map((em) => (
                  <div
                    key={em.uid}
                    className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60"
                  >
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {em.fullName} ({em.role})
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {em.email} · {em.department}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        if (userId) {
                          void toggleEmployeeActiveAdmin(em, !em.active, userId, actorName)
                            .then(() => loadAllAdminData())
                            .catch((err) =>
                              setToast(err instanceof Error ? err.message : 'Unable to update employee status.')
                            );
                        }
                      }}
                      className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                        em.active
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {em.active ? 'Active' : 'Disabled'}
                    </button>
                  </div>
                ))}
                {employeeInvites.map((inv) => (
                  <div
                    key={inv.email}
                    className="flex items-center justify-between text-xs p-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                  >
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{inv.fullName}</span> ({inv.email}) — Pending Sign-In
                    </div>
                    <button
                      onClick={() =>
                        void deleteEmployeeInviteAdmin(inv.email)
                          .then(() => loadAllAdminData())
                          .catch((err) =>
                            setToast(err instanceof Error ? err.message : 'Unable to revoke invite.')
                          )
                      }
                      className="text-rose-600 dark:text-rose-400 font-semibold cursor-pointer"
                    >
                      Revoke
                    </button>
                  </div>
                ))}
              </div>

              {role === 'super_admin' && (
                <form
                  onSubmit={handleInviteAdmin}
                  className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2"
                >
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Authorize Co-Administrator ({admins.length} active)
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      required
                      value={admName}
                      onChange={(e) => setAdmName(e.target.value)}
                      placeholder="Admin Name"
                      className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs flex-1"
                    />
                    <input
                      type="email"
                      required
                      value={admEmail}
                      onChange={(e) => setAdmEmail(e.target.value)}
                      placeholder="Google Email"
                      className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs flex-1"
                    />
                    <button
                      type="submit"
                      className="px-3 h-9 rounded-xl bg-[#080514] dark:bg-[#7C2AE8] hover:opacity-90 text-white text-xs font-semibold cursor-pointer"
                    >
                      Invite Admin
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Customers Directory */}
            <div className="rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
                  Customers ({customers.length})
                </h2>
                <input
                  type="search"
                  value={custSearch}
                  onChange={(e) => setCustSearch(e.target.value)}
                  placeholder="Search customer..."
                  className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs"
                />
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto text-xs">
                {customers
                  .filter((c) => {
                    const q = custSearch.toLowerCase();
                    return (
                      !q ||
                      c.fullName.toLowerCase().includes(q) ||
                      c.phone.toLowerCase().includes(q) ||
                      (c.email || '').toLowerCase().includes(q)
                    );
                  })
                  .map((c) => {
                    const custOrders = orders.filter((o) => o.customerId === c.uid);
                    return (
                      <div key={c.uid} className="py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-slate-100">{c.fullName}</div>
                          <div className="text-slate-500 dark:text-slate-400">
                            {c.phone} · {c.defaultLocation || 'No default location'}
                          </div>
                        </div>
                        <span className="font-mono font-semibold text-[#7C2AE8] dark:text-violet-400 tabular-nums">
                          {custOrders.length} order(s)
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>

          {/* Customer Enquiries */}
          <div className="rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
              Customer Support Enquiries ({enquiries.length})
            </h2>
            {enquiries.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No support enquiries logged yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {enquiries.map((enq) => (
                  <div key={enq.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        {enq.subject} — {enq.name} ({enq.phone})
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 mt-0.5">{enq.message}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusLabel status={enq.status} />
                      {enq.status === 'Open' && (
                        <button
                          onClick={() =>
                            void resolveEnquiryAdmin(enq.id)
                              .then(() => loadAllAdminData())
                              .catch((err) =>
                                setToast(err instanceof Error ? err.message : 'Unable to resolve enquiry.')
                              )
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#080514] dark:bg-[#7C2AE8] hover:opacity-90 text-white font-semibold cursor-pointer"
                        >
                          Mark Resolved
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 6. BUSINESS REPORTS TAB */}
      {tab === 'reports' && (
        <div className="rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                Business & Financial Reports
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Export daily, weekly, monthly orders, revenue, payments, balances, and inventory.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'daily', label: 'Daily' },
                  { id: 'weekly', label: 'Weekly' },
                  { id: 'monthly', label: 'Monthly' },
                  { id: 'all', label: 'All Time' },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  onClick={() => setReportRange(r.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    reportRange === r.id
                      ? 'bg-[#080514] dark:bg-[#7C2AE8] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4">
              <div className="text-slate-500 dark:text-slate-400">Orders in Period</div>
              <div className="font-mono font-bold text-lg text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                {reportOrders.length}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4">
              <div className="text-slate-500 dark:text-slate-400">Product vs Service</div>
              <div className="font-mono font-bold text-sm text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                {reportOrders.filter((o) => o.orderType === 'product').length} /{' '}
                {reportOrders.filter((o) => o.orderType === 'service').length}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4">
              <div className="text-slate-500 dark:text-slate-400">Collected in Period</div>
              <div className="font-mono font-bold text-lg text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
                {formatUGX(reportOrders.reduce((s, o) => s + (o.paidAmount || 0), 0))}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4">
              <div className="text-slate-500 dark:text-slate-400">Outstanding Balances</div>
              <div className="font-mono font-bold text-lg text-[#7C2AE8] dark:text-violet-400 tabular-nums mt-1">
                {formatUGX(reportOrders.reduce((s, o) => s + (o.balanceAmount || 0), 0))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => exportReport('csv')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Orders & Revenue CSV</span>
            </button>
            <button
              onClick={() => exportReport('pdf')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] text-white text-xs font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export Executive PDF Report</span>
            </button>
            <button
              onClick={() =>
                exportToCSV(
                  'TOGIC-Inventory.csv',
                  ['SKU', 'Product', 'Category', 'Price (UGX)', 'Cost (UGX)', 'Stock', 'Low Threshold'],
                  products.map((p) => [
                    p.sku,
                    p.name,
                    p.categoryName,
                    p.sellingPrice,
                    p.purchaseCost || 0,
                    p.stockQty,
                    p.lowStockThreshold,
                  ])
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#7C2AE8] dark:text-violet-400" />
              <span>Export Inventory CSV</span>
            </button>
          </div>
        </div>
      )}

      {/* 7. BUSINESS SETTINGS TAB */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-6 space-y-4 max-w-3xl"
        >
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            Company Profile & Operational Settings
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Company Name</label>
              <input
                type="text"
                required
                value={cfg.companyName}
                onChange={(e) => setCfg({ ...cfg, companyName: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Company Motto</label>
              <input
                type="text"
                required
                value={cfg.motto}
                onChange={(e) => setCfg({ ...cfg, motto: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Contact Phones (comma-separated)
              </label>
              <input
                type="text"
                required
                value={phonesText}
                onChange={(e) => setPhonesText(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Business Hours
              </label>
              <input
                type="text"
                required
                value={cfg.businessHours}
                onChange={(e) => setCfg({ ...cfg, businessHours: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Company Physical Location (Configurable)
              </label>
              <input
                type="text"
                value={cfg.location || ''}
                onChange={(e) => setCfg({ ...cfg, location: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Support Email</label>
              <input
                type="email"
                value={cfg.supportEmail || ''}
                onChange={(e) => setCfg({ ...cfg, supportEmail: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              MTN Mobile Money Instructions
            </label>
            <input
              type="text"
              value={cfg.mtnMerchantInfo || ''}
              onChange={(e) => setCfg({ ...cfg, mtnMerchantInfo: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Airtel Money Instructions
            </label>
            <input
              type="text"
              value={cfg.airtelMerchantInfo || ''}
              onChange={(e) => setCfg({ ...cfg, airtelMerchantInfo: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Bank Transfer Instructions
            </label>
            <input
              type="text"
              value={cfg.bankTransferInfo || ''}
              onChange={(e) => setCfg({ ...cfg, bankTransferInfo: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-6 text-xs text-slate-700 dark:text-slate-300">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.servicesEnabled}
                onChange={(e) => setCfg({ ...cfg, servicesEnabled: e.target.checked })}
              />
              <span>Service Requests Enabled</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.notificationsEnabled}
                onChange={(e) => setCfg({ ...cfg, notificationsEnabled: e.target.checked })}
              />
              <span>Customer & Admin Notifications Enabled</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] text-white text-sm font-semibold cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Business Settings'}
          </button>
        </form>
      )}

      {selectedOrder && userId && (
        <AdminOrderModal
          order={selectedOrder}
          payments={payments}
          employees={employees}
          settings={settings}
          actorUid={userId}
          actorName={actorName}
          onClose={() => setSelectedOrder(null)}
          onUpdated={async (msg) => {
            setToast(msg);
            await onRefreshCatalog();
            await loadAllAdminData();
          }}
        />
      )}
    </div>
  );
};
