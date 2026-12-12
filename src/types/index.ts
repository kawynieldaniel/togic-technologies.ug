export const TOGIC_LOGO_URL = '/assets/aistudio/togic-logo.png_6f229ba2.png';
export const BOOTSTRAP_ADMIN_EMAIL = 'kawooyadaniel075@gmail.com';

export enum OrderStatus {
  SUBMITTED = 'Submitted',
  UNDER_REVIEW = 'Under Review',
  QUOTATION_SENT = 'Quotation Sent',
  AWAITING_CUSTOMER_APPROVAL = 'Awaiting Customer Approval',
  CONFIRMED = 'Confirmed',
  SCHEDULED = 'Scheduled',
  IN_PROGRESS = 'In Progress',
  READY_FOR_DELIVERY = 'Ready for Delivery',
  COMPLETED = 'Completed',
  CANCELLED = 'Cancelled',
}

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  OrderStatus.SUBMITTED,
  OrderStatus.UNDER_REVIEW,
  OrderStatus.QUOTATION_SENT,
  OrderStatus.AWAITING_CUSTOMER_APPROVAL,
  OrderStatus.CONFIRMED,
  OrderStatus.SCHEDULED,
  OrderStatus.IN_PROGRESS,
  OrderStatus.READY_FOR_DELIVERY,
  OrderStatus.COMPLETED,
];

export enum PaymentStatus {
  UNPAID = 'Unpaid',
  AWAITING_VERIFICATION = 'Awaiting Verification',
  PARTIALLY_PAID = 'Partially Paid',
  PAID = 'Paid',
  REFUNDED = 'Refunded',
}

export enum PaymentMethod {
  CASH = 'Cash',
  MTN_MOMO = 'MTN Mobile Money',
  AIRTEL_MONEY = 'Airtel Money',
  BANK_TRANSFER = 'Bank Transfer',
}

export type UserRole = 'customer' | 'employee' | 'admin' | 'super_admin';

export interface UserProfile {
  uid: string;
  fullName: string;
  phone: string;
  email?: string;
  defaultLocation?: string;
  savedLocations?: string[];
  role: 'customer';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminRecord {
  uid: string;
  email: string;
  fullName: string;
  role: 'super_admin' | 'admin';
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EmployeeRecord {
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  department: string;
  role: 'technician' | 'sales' | 'operations';
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EmployeeInvite {
  email: string;
  fullName: string;
  phone: string;
  department: string;
  role: 'technician' | 'sales' | 'operations';
  active: boolean;
  invitedBy: string;
  createdAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  iconKey?: string;
  sortOrder: number;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServiceItem {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  description: string;
  pricingMode: 'quotation_only' | 'starting_from' | 'fixed';
  basePrice?: number;
  available: boolean;
  popular?: boolean;
  imageUrl?: string;
  specifications?: string[];
  estimatedDuration?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProductItem {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  sku: string;
  description: string;
  sellingPrice: number;
  purchaseCost?: number;
  stockQty: number;
  lowStockThreshold: number;
  available: boolean;
  featured?: boolean;
  imageUrl?: string;
  specifications?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  productId: string;
  name: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  maxStock: number;
  categoryName: string;
}

export interface OrderLineItem {
  productId: string;
  name: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderRecord {
  id: string;
  orderRef: string;
  orderType: 'product' | 'service';
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  location: string;
  items?: OrderLineItem[];
  serviceId?: string;
  serviceName?: string;
  workDescription?: string;
  preferredDate?: string;
  additionalRequirements?: string;
  attachmentUrls?: string[];
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  currency: 'UGX';
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  assignedEmployeeId?: string;
  assignedEmployeeName?: string;
  scheduledDate?: string;
  adminNote?: string;
  workNotes?: string[];
  cancelReason?: string;
  trackingKey: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderTrackingRecord {
  trackingKey: string;
  orderId: string;
  orderRef: string;
  customerId: string;
  orderType: 'product' | 'service';
  summary: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  totalAmount: number;
  currency: 'UGX';
  scheduledDate?: string;
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QuotationLineItem {
  label: string;
  amount: number;
}

export interface QuotationRecord {
  id: string;
  orderId: string;
  orderRef: string;
  customerId: string;
  serviceName: string;
  labourCost: number;
  materialsCost: number;
  transportCost: number;
  otherCost: number;
  totalAmount: number;
  currency: 'UGX';
  validityDays: number;
  terms?: string;
  lineItems?: QuotationLineItem[];
  status: 'Sent' | 'Accepted' | 'Declined' | 'Expired';
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderRef: string;
  customerId: string;
  amount: number;
  currency: 'UGX';
  method: PaymentMethod;
  transactionReference?: string;
  status: 'Awaiting Verification' | 'Verified' | 'Rejected' | 'Refunded';
  verifiedBy?: string;
  verifiedByName?: string;
  note?: string;
  paymentDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationRecord {
  id: string;
  recipientId: string;
  recipientRole: 'customer' | 'admin' | 'employee';
  title: string;
  message: string;
  relatedOrderId?: string;
  relatedOrderRef?: string;
  read: boolean;
  createdAt?: unknown;
}

export interface AppointmentRecord {
  id: string;
  orderId: string;
  orderRef: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  location: string;
  serviceName: string;
  employeeId: string;
  employeeName: string;
  scheduledDate: string;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InventoryLogRecord {
  id: string;
  productId: string;
  productName: string;
  changeQty: number;
  previousQty: number;
  newQty: number;
  reason: string;
  orderId?: string;
  recordedBy: string;
  createdAt?: unknown;
}

export interface BusinessSettings {
  companyName: string;
  motto: string;
  currency: 'UGX';
  phones: string[];
  whatsappNumbers: string[];
  businessHours: string;
  location?: string;
  supportEmail?: string;
  logoUrl: string;
  mtnMerchantInfo?: string;
  airtelMerchantInfo?: string;
  bankTransferInfo?: string;
  servicesEnabled: boolean;
  notificationsEnabled: boolean;
  updatedAt?: unknown;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorName: string;
  action: string;
  targetCollection: string;
  targetId: string;
  summary: string;
  createdAt?: unknown;
}

export interface EnquiryRecord {
  id: string;
  userId?: string;
  name: string;
  phone: string;
  subject: string;
  message: string;
  status: 'Open' | 'Resolved';
  createdAt?: unknown;
}

export type AppScreen =
  | 'home'
  | 'services'
  | 'orders'
  | 'notifications'
  | 'account'
  | 'cart'
  | 'service-detail'
  | 'product-detail'
  | 'request-service'
  | 'track-order'
  | 'contact'
  | 'admin'
  | 'employee';
