import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  FileText,
  Search,
  XCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
import { StatusLabel } from '../components/CommonUI';
import {
  customerCancelOrder,
  respondToQuotation,
  submitCustomerPaymentReference,
} from '../services/firestoreService';
import {
  AppScreen,
  BusinessSettings,
  ORDER_STATUS_FLOW,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PaymentRecord,
  QuotationRecord,
} from '../types';
import { downloadOrderReceiptPDF, formatDateTime, formatErrorMessage, formatUGX } from '../utils/formatters';

interface OrdersPageProps {
  userId?: string;
  orders: OrderRecord[];
  quotations: QuotationRecord[];
  payments: PaymentRecord[];
  settings: BusinessSettings;
  signingIn: boolean;
  onSignIn: () => Promise<void>;
  onNavigate: (screen: AppScreen) => void;
  onRefresh: () => Promise<void>;
}

export const OrdersPage: React.FC<OrdersPageProps> = ({
  userId,
  orders,
  quotations,
  payments,
  settings,
  signingIn,
  onSignIn,
  onNavigate,
  onRefresh,
}) => {
  const [tab, setTab] = useState<'orders' | 'quotations' | 'payments'>('orders');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [payOrder, setPayOrder] = useState<OrderRecord | null>(null);
  const [payMethod, setPayMethod] = useState<PaymentMethod>(PaymentMethod.MTN_MOMO);
  const [payAmount, setPayAmount] = useState('');
  const [payRef, setPayRef] = useState('');
  const [payNote, setPayNote] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const sortedOrders = useMemo(() => [...orders], [orders]);
  const activeOrder = sortedOrders.find((o) => o.id === selectedOrderId) || sortedOrders[0] || null;

  const openPaymentModal = (ord: OrderRecord) => {
    setPayOrder(ord);
    setPayAmount(String(ord.balanceAmount > 0 ? ord.balanceAmount : ord.totalAmount));
    setPayRef('');
    setPayNote('');
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payOrder) return;
    const amt = Number(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setFeedback('Enter a valid UGX amount.');
      return;
    }
    if (payMethod !== PaymentMethod.CASH && payRef.trim().length < 3) {
      setFeedback('Please enter the Mobile Money or Bank transaction reference.');
      return;
    }

    setBusyId(payOrder.id);
    try {
      await submitCustomerPaymentReference({
        order: payOrder,
        amount: amt,
        method: payMethod,
        transactionReference: payRef.trim() || 'Cash on Delivery / Site',
        note: payNote.trim() || undefined,
      });
      setPayOrder(null);
      setFeedback('Payment reference submitted for verification. Status will update once verified by TOGIC TECHNOLOGIES.');
      await onRefresh();
    } catch (err) {
      setFeedback(formatErrorMessage(err, 'Unable to submit payment.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleQuotationAction = async (q: QuotationRecord, accept: boolean) => {
    const order = orders.find((o) => o.id === q.orderId);
    if (!order) {
      setFeedback('Unable to locate the order linked to this quotation.');
      return;
    }
    if (
      order.status !== OrderStatus.QUOTATION_SENT &&
      order.status !== OrderStatus.AWAITING_CUSTOMER_APPROVAL
    ) {
      setFeedback(`Order ${order.orderRef} is currently "${order.status}" and no longer awaits quotation approval.`);
      return;
    }
    setBusyId(q.id);
    try {
      await respondToQuotation(q, order, accept);
      setFeedback(
        accept
          ? `Quotation accepted! Order ${order.orderRef} is now Confirmed.`
          : `Quotation declined for ${order.orderRef}.`
      );
      await onRefresh();
    } catch (err) {
      setFeedback(formatErrorMessage(err, 'Unable to update quotation.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelOrder = async (ord: OrderRecord) => {
    setBusyId(ord.id);
    try {
      await customerCancelOrder(ord, 'Cancelled by customer');
      setFeedback(`Order ${ord.orderRef} cancelled.`);
      await onRefresh();
    } catch (err) {
      setFeedback(formatErrorMessage(err, 'Unable to cancel order.'));
    } finally {
      setBusyId(null);
    }
  };

  if (!userId) {
    return (
      <div className="max-w-xl mx-auto rounded-3xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-4">
        <ClipboardList className="w-10 h-10 text-[#7C2AE8] dark:text-violet-400 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">Your Orders & Quotations</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Sign in to view your order history, accept quotations, and submit payment references—or track an existing order as a guest.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <button
            disabled={signingIn}
            onClick={() => void onSignIn()}
            className="px-5 py-3 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] text-white text-sm font-semibold cursor-pointer"
          >
            {signingIn ? 'Signing in...' : 'Sign In with Google'}
          </button>
          <button
            onClick={() => onNavigate('track-order')}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm font-semibold cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>Guest Order Tracking</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">Orders & Billing</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Track installations, review itemized quotations, and manage UGX payments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <div className="inline-flex flex-wrap p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 max-w-full">
            {(
              [
                { id: 'orders', label: `Orders (${orders.length})` },
                { id: 'quotations', label: `Quotations (${quotations.length})` },
                { id: 'payments', label: `Payments (${payments.length})` },
              ] as const
            ).map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`relative px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    active
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="orders-tab-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-white dark:bg-[#110B24] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                </button>
              );
            })}
          </div>
          <button
            onClick={() => onNavigate('track-order')}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#110B24] text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            Guest Lookup
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 px-4 py-3 text-xs font-medium text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
          <span>{feedback}</span>
          <button onClick={() => setFeedback(null)} className="text-emerald-700 dark:text-emerald-300 font-bold cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        orders.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">No orders yet</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Order products or request a technical service quotation to begin.</p>
            <button
              onClick={() => onNavigate('services')}
              className="px-4 py-2.5 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] text-white text-xs font-semibold cursor-pointer"
            >
              Browse Services & Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Order List */}
            <div className="lg:col-span-5 min-w-0 space-y-2.5">
              {sortedOrders.map((ord) => {
                const selected = activeOrder?.id === ord.id;
                return (
                  <button
                    key={ord.id}
                    onClick={() => setSelectedOrderId(ord.id)}
                    data-burst="true"
                    className={`togic-card w-full rounded-2xl border p-4 text-left cursor-pointer ${
                      selected
                        ? 'bg-white dark:bg-[#110B24] border-[#7C2AE8] ring-2 ring-[#7C2AE8]/15 dark:ring-violet-500/20'
                        : 'bg-white dark:bg-[#110B24] border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">{ord.orderRef}</span>
                      <StatusLabel status={ord.status} />
                    </div>
                    <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100 mt-1.5 line-clamp-1">
                      {ord.serviceName ||
                        (ord.items && ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')) ||
                        'Order'}
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mt-2">
                      <span>{formatDateTime(ord.createdAt)}</span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {ord.totalAmount > 0 ? formatUGX(ord.totalAmount) : 'Quote Pending'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Order Detail & Timeline */}
            {activeOrder && (
              <div className="lg:col-span-7 min-w-0 rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-5 space-y-5 self-start">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div>
                    <div className="font-mono text-xs font-bold text-[#7C2AE8] dark:text-violet-400">{activeOrder.orderRef}</div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {activeOrder.serviceName || 'Product Order'}
                    </h2>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {activeOrder.location} · {formatDateTime(activeOrder.createdAt)}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <StatusLabel status={activeOrder.status} />
                    <StatusLabel status={activeOrder.paymentStatus} kind="payment" />
                  </div>
                </div>

                {/* Progress Timeline */}
                {activeOrder.status !== OrderStatus.CANCELLED ? (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Progress Timeline</div>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {ORDER_STATUS_FLOW.map((step, idx) => {
                        const currentIdx = ORDER_STATUS_FLOW.indexOf(activeOrder.status);
                        const reached = idx <= currentIdx;
                        return (
                          <div
                            key={step}
                            className={`rounded-xl p-2 border text-[11px] font-medium leading-tight ${
                              reached
                                ? 'bg-[#F3E8FF] dark:bg-violet-950/60 border-[#7C2AE8]/40 dark:border-violet-600/60 text-[#5B21B6] dark:text-violet-200 font-semibold'
                                : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {idx + 1}. {step}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 p-3 text-xs text-rose-800 dark:text-rose-300">
                    Order Cancelled{activeOrder.cancelReason ? `: ${activeOrder.cancelReason}` : '.'}
                  </div>
                )}

                {/* Items or Service Info */}
                {activeOrder.items && activeOrder.items.length > 0 ? (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800">
                    {activeOrder.items.map((item, idx) => (
                      <div key={idx} className="p-3 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-slate-100">{item.name}</div>
                          <div className="text-slate-500 dark:text-slate-400">
                            {item.unitPrice > 0 ? `${item.quantity} × ${formatUGX(item.unitPrice)}` : `Quantity: ${item.quantity}`}
                          </div>
                        </div>
                        <div className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                          {item.lineTotal > 0 ? formatUGX(item.lineTotal) : 'Quote Pending'}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5 text-xs space-y-1.5">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">Service Scope</div>
                    <p className="text-slate-600 dark:text-slate-300">{activeOrder.workDescription}</p>
                    {activeOrder.preferredDate && (
                      <div className="text-slate-500 dark:text-slate-400">Preferred Date: {activeOrder.preferredDate}</div>
                    )}
                    {activeOrder.scheduledDate && (
                      <div className="text-violet-700 dark:text-violet-400 font-semibold">
                        Scheduled Installation: {activeOrder.scheduledDate}
                        {activeOrder.assignedEmployeeName ? ` · Technician: ${activeOrder.assignedEmployeeName}` : ''}
                      </div>
                    )}
                  </div>
                )}

                {/* Admin / Technician Updates */}
                {(activeOrder.adminNote || (activeOrder.workNotes && activeOrder.workNotes.length > 0)) && (
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5 text-xs space-y-1.5">
                    <div className="font-bold text-slate-800 dark:text-slate-200">Company Updates</div>
                    {activeOrder.adminNote && <p className="text-slate-700 dark:text-slate-300">{activeOrder.adminNote}</p>}
                    {activeOrder.workNotes?.map((note, idx) => (
                      <p key={idx} className="text-slate-600 dark:text-slate-400">{note}</p>
                    ))}
                  </div>
                )}

                {/* Financial Summary */}
                <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5 text-xs">
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Total</div>
                    <div className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                      {activeOrder.totalAmount > 0 ? formatUGX(activeOrder.totalAmount) : 'Pending'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Paid</div>
                    <div className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
                      {formatUGX(activeOrder.paidAmount)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Balance</div>
                    <div className="font-mono font-bold text-[#7C2AE8] dark:text-violet-400 tabular-nums mt-0.5">
                      {formatUGX(activeOrder.balanceAmount)}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-2.5 pt-1">
                  {activeOrder.totalAmount > 0 &&
                    activeOrder.balanceAmount > 0 &&
                    activeOrder.status !== OrderStatus.CANCELLED && (
                      <button
                        onClick={() => openPaymentModal(activeOrder)}
                        data-burst="true"
                        className="btn-sheen inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] text-white text-xs font-semibold cursor-pointer"
                      >
                        <CreditCard className="w-4 h-4" />
                        <span>Pay / Submit Payment Ref</span>
                      </button>
                    )}

                  <button
                    onClick={() => downloadOrderReceiptPDF(activeOrder, settings)}
                    className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-[#7C2AE8] dark:text-violet-400 transition-transform duration-150 group-hover:translate-y-0.5" />
                    <span>Download PDF Receipt</span>
                  </button>

                  {(activeOrder.status === OrderStatus.SUBMITTED ||
                    activeOrder.status === OrderStatus.UNDER_REVIEW) && (
                    <button
                      disabled={busyId === activeOrder.id}
                      onClick={() => void handleCancelOrder(activeOrder)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800/60 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-semibold cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Cancel Order</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )
      )}

      {/* QUOTATIONS TAB */}
      {tab === 'quotations' && (
        quotations.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No quotations received yet. Request a service quotation and TOGIC TECHNOLOGIES will send an itemized estimate here.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {quotations.map((q) => (
              <div key={q.id} className="togic-card rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-xs font-bold text-[#7C2AE8] dark:text-violet-400">{q.orderRef}</div>
                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-slate-100 mt-0.5">
                      {q.serviceName}
                    </h3>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Valid for {q.validityDays} days · {formatDateTime(q.createdAt)}
                    </div>
                  </div>
                  <StatusLabel status={q.status} />
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Labour Cost</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{formatUGX(q.labourCost)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Materials</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{formatUGX(q.materialsCost)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Transport Charges</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{formatUGX(q.transportCost)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Other Costs</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{formatUGX(q.otherCost)}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between font-bold text-sm text-slate-900 dark:text-slate-100">
                    <span>Total Estimated Amount</span>
                    <span className="font-mono text-[#7C2AE8] dark:text-violet-400 tabular-nums">{formatUGX(q.totalAmount)}</span>
                  </div>
                </div>

                {q.terms && (
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Terms: </span>
                    {q.terms}
                  </div>
                )}

                {q.status === 'Sent' && (() => {
                  const linkedOrder = orders.find((o) => o.id === q.orderId);
                  const canRespond =
                    linkedOrder &&
                    (linkedOrder.status === OrderStatus.QUOTATION_SENT ||
                      linkedOrder.status === OrderStatus.AWAITING_CUSTOMER_APPROVAL);

                  if (!canRespond) {
                    return (
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs text-slate-600 dark:text-slate-300">
                        Order status is currently <span className="font-semibold">{linkedOrder?.status || 'Updated'}</span>.
                      </div>
                    );
                  }

                  return (
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <button
                        disabled={busyId === q.id}
                        onClick={() => void handleQuotationAction(q, true)}
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Accept Quotation</span>
                      </button>
                      <button
                        disabled={busyId === q.id}
                        onClick={() => void handleQuotationAction(q, false)}
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800/60 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-semibold cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Decline</span>
                      </button>
                    </div>
                  );
                })()}
              </div>
            ))}
          </div>
        )
      )}

      {/* PAYMENTS HISTORY TAB */}
      {tab === 'payments' && (
        payments.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No payments recorded yet. Submit a payment reference from any confirmed order.
          </div>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4 font-semibold">Order Ref</th>
                  <th className="py-3 px-4 font-semibold">Method</th>
                  <th className="py-3 px-4 font-semibold">Reference</th>
                  <th className="py-3 px-4 font-semibold text-right">Amount</th>
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-slate-100">{p.orderRef}</td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{p.method}</td>
                    <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">{p.transactionReference || '—'}</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-slate-100 text-right tabular-nums">
                      {formatUGX(p.amount)}
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{p.paymentDate}</td>
                    <td className="py-3 px-4">
                      <StatusLabel status={p.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* Payment Reference Submission Modal */}
      {payOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#110B24] border border-transparent dark:border-slate-800 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Submit Payment Details</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Order {payOrder.orderRef}</p>
              </div>
              <button
                onClick={() => setPayOrder(null)}
                className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSubmitPayment} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Payment Method
                </label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100"
                >
                  {Object.values(PaymentMethod).map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              {/* Real Payment Instructions */}
              <div className="rounded-xl bg-[#F3E8FF] dark:bg-violet-950/50 border border-[#7C2AE8]/30 dark:border-violet-700/50 p-3 text-xs text-slate-800 dark:text-slate-200 space-y-1">
                <div className="font-bold text-[#5B21B6] dark:text-violet-300">Payment Instructions ({payMethod})</div>
                <p>
                  {payMethod === PaymentMethod.MTN_MOMO && (settings.mtnMerchantInfo || 'Contact 0708518927 for MTN MoMo Pay details.')}
                  {payMethod === PaymentMethod.AIRTEL_MONEY && (settings.airtelMerchantInfo || 'Contact 0776744523 for Airtel Money details.')}
                  {payMethod === PaymentMethod.BANK_TRANSFER && (settings.bankTransferInfo || 'Request official TOGIC bank account details.')}
                  {payMethod === PaymentMethod.CASH && 'Pay directly upon delivery or at site completion and request an official receipt.'}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 pt-1">
                  Payments are marked "Awaiting Verification" until verified by TOGIC TECHNOLOGIES finance.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Amount Paid (UGX)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Transaction Reference / Receipt Code
                </label>
                <input
                  type="text"
                  required={payMethod !== PaymentMethod.CASH}
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder={payMethod === PaymentMethod.CASH ? 'Optional cash note' : 'e.g. MP261212.1422.A9821'}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="Sender name or extra reference"
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={busyId === payOrder.id}
                className="w-full py-3 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] text-white text-sm font-semibold cursor-pointer min-h-[48px]"
              >
                {busyId === payOrder.id ? 'Submitting...' : 'Submit for Verification'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
