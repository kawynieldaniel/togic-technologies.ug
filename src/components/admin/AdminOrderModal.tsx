import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { StatusLabel } from '../CommonUI';
import {
  adminRecordOrVerifyPayment,
  adminUpdateOrderStatus,
  createQuotation,
} from '../../services/firestoreService';
import {
  BusinessSettings,
  EmployeeRecord,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PaymentRecord,
} from '../../types';
import { downloadOrderReceiptPDF, formatDateTime, formatErrorMessage, formatUGX } from '../../utils/formatters';

interface AdminOrderModalProps {
  order: OrderRecord;
  payments: PaymentRecord[];
  employees: EmployeeRecord[];
  settings: BusinessSettings;
  actorUid: string;
  actorName: string;
  onClose: () => void;
  onUpdated: (msg: string) => Promise<void>;
}

export const AdminOrderModal: React.FC<AdminOrderModalProps> = ({
  order,
  payments,
  employees,
  settings,
  actorUid,
  actorName,
  onClose,
  onUpdated,
}) => {
  const [section, setSection] = useState<'status' | 'quotation' | 'payment'>('status');
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [adminNote, setAdminNote] = useState(order.adminNote || '');
  const [cancelReason, setCancelReason] = useState(order.cancelReason || '');
  const [scheduledDate, setScheduledDate] = useState(order.scheduledDate || '');
  const [assignedEmpId, setAssignedEmpId] = useState(order.assignedEmployeeId || '');

  // Quotation fields
  const [labourCost, setLabourCost] = useState('150000');
  const [materialsCost, setMaterialsCost] = useState('0');
  const [transportCost, setTransportCost] = useState('30000');
  const [otherCost, setOtherCost] = useState('0');
  const [validityDays, setValidityDays] = useState('14');
  const [terms, setTerms] = useState('50% deposit before installation; balance upon completion and testing.');

  // Payment fields
  const [payAmount, setPayAmount] = useState(
    String(order.balanceAmount > 0 ? order.balanceAmount : order.totalAmount || 0)
  );
  const [payMethod, setPayMethod] = useState<PaymentMethod>(PaymentMethod.MTN_MOMO);
  const [payRef, setPayRef] = useState('');
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payNote, setPayNote] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const orderPayments = payments.filter((p) => p.orderId === order.id);

  const handleStatusSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const emp = employees.find((em) => em.uid === assignedEmpId);
      await adminUpdateOrderStatus({
        order,
        newStatus: status,
        adminNote: adminNote.trim() || undefined,
        cancelReason: status === OrderStatus.CANCELLED ? cancelReason.trim() || 'Cancelled by admin' : undefined,
        scheduledDate: scheduledDate || undefined,
        assignedEmployee: emp,
        actorUid,
        actorName,
      });
      await onUpdated(`Order ${order.orderRef} updated to ${status}.`);
      onClose();
    } catch (err) {
      setError(formatErrorMessage(err, 'Unable to update order.'));
    } finally {
      setBusy(false);
    }
  };

  const isClosedOrder =
    order.status === OrderStatus.COMPLETED || order.status === OrderStatus.CANCELLED;

  const handleCreateQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isClosedOrder) {
      setError(`Cannot send a quotation for a ${order.status.toLowerCase()} order.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await createQuotation({
        order,
        labourCost: Number(labourCost) || 0,
        materialsCost: Number(materialsCost) || 0,
        transportCost: Number(transportCost) || 0,
        otherCost: Number(otherCost) || 0,
        validityDays: Number(validityDays) || 14,
        terms,
        actorUid,
        actorName,
      });
      await onUpdated(`Quotation sent to ${order.customerName} for ${order.orderRef}.`);
      onClose();
    } catch (err) {
      setError(formatErrorMessage(err, 'Unable to send quotation.'));
    } finally {
      setBusy(false);
    }
  };

  const handleRecordPayment = async (
    action: 'Verify' | 'Reject' | 'Refund',
    existingPayment?: PaymentRecord
  ) => {
    const amt = existingPayment ? existingPayment.amount : Number(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Enter a valid UGX amount.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await adminRecordOrVerifyPayment({
        order,
        existingPayment,
        amount: amt,
        method: existingPayment ? existingPayment.method : payMethod,
        transactionReference: existingPayment ? existingPayment.transactionReference : payRef,
        paymentDate: existingPayment ? existingPayment.paymentDate : payDate,
        action,
        note: payNote.trim() || undefined,
        actorUid,
        actorName,
      });
      await onUpdated(`Payment ${action.toLowerCase()} recorded for ${order.orderRef}.`);
      onClose();
    } catch (err) {
      setError(formatErrorMessage(err, 'Unable to process payment.'));
    } finally {
      setBusy(false);
    }
  };

  const quotTotal =
    (Number(labourCost) || 0) +
    (Number(materialsCost) || 0) +
    (Number(transportCost) || 0) +
    (Number(otherCost) || 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#110B24] border border-transparent dark:border-slate-800 p-6 space-y-5 shadow-2xl my-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <div className="font-mono text-xs font-bold text-[#7C2AE8] dark:text-violet-400">{order.orderRef}</div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              {order.customerName} · {order.customerPhone}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {order.location} · {formatDateTime(order.createdAt)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => downloadOrderReceiptPDF(order, settings)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#7C2AE8] dark:text-violet-400" />
              <span>Receipt PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5 text-xs">
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Status</span>
            <StatusLabel status={order.status} />
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Total</span>
            <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {formatUGX(order.totalAmount)}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Paid</span>
            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {formatUGX(order.paidAmount)}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Balance</span>
            <span className="font-mono font-bold text-[#7C2AE8] dark:text-violet-400 tabular-nums">
              {formatUGX(order.balanceAmount)}
            </span>
          </div>
        </div>

        {order.workDescription && (
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 text-xs text-slate-700 dark:text-slate-300">
            <span className="font-bold text-slate-900 dark:text-slate-100">Work Description: </span>
            {order.workDescription}
          </div>
        )}

        {/* Section Tabs */}
        <div className="grid grid-cols-3 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
          {(
            [
              { id: 'status', label: 'Status & Schedule' },
              { id: 'quotation', label: 'Prepare Quotation' },
              { id: 'payment', label: 'Verify / Record Payment' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setSection(t.id)}
              className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                section === t.id
                  ? 'bg-white dark:bg-[#110B24] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 p-3 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {section === 'status' && (
          <form onSubmit={handleStatusSave} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Order Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as OrderStatus)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100"
                >
                  {Object.values(OrderStatus).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Schedule Installation Date
                </label>
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Assign Employee / Technician
              </label>
              <select
                value={assignedEmpId}
                onChange={(e) => setAssignedEmpId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100"
              >
                <option value="">-- Unassigned --</option>
                {employees
                  .filter((em) => em.active)
                  .map((em) => (
                    <option key={em.uid} value={em.uid}>
                      {em.fullName} ({em.role} · {em.department})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Customer-Visible Update Note
              </label>
              <input
                type="text"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Update note visible on customer tracking timeline..."
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm"
              />
            </div>

            {status === OrderStatus.CANCELLED && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Cancellation Reason
                </label>
                <input
                  type="text"
                  required
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Reason for cancelling order"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] text-white text-sm font-semibold cursor-pointer"
            >
              {busy ? 'Saving...' : 'Save Order Update'}
            </button>
          </form>
        )}

        {section === 'quotation' && (
          <form onSubmit={handleCreateQuotation} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Labour Costs (UGX)
                </label>
                <input
                  type="number"
                  min={0}
                  value={labourCost}
                  onChange={(e) => setLabourCost(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Materials (UGX)
                </label>
                <input
                  type="number"
                  min={0}
                  value={materialsCost}
                  onChange={(e) => setMaterialsCost(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Transport Charges (UGX)
                </label>
                <input
                  type="number"
                  min={0}
                  value={transportCost}
                  onChange={(e) => setTransportCost(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Other Costs (UGX)
                </label>
                <input
                  type="number"
                  min={0}
                  value={otherCost}
                  onChange={(e) => setOtherCost(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 items-center">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Validity Period (Days)
                </label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={validityDays}
                  onChange={(e) => setValidityDays(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm font-mono"
                />
              </div>
              <div className="rounded-xl bg-[#F3E8FF] dark:bg-violet-950/50 border border-transparent dark:border-violet-700/50 p-3 text-right">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
                  Total Estimated Amount
                </span>
                <span className="font-mono font-bold text-base text-[#7C2AE8] dark:text-violet-300 tabular-nums">
                  {formatUGX(quotTotal)}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Terms and Conditions
              </label>
              <textarea
                rows={2}
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-xs"
              />
            </div>

            {isClosedOrder && (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 p-3 text-xs text-amber-800 dark:text-amber-300">
                This order is {order.status.toLowerCase()}. Quotations cannot be sent for closed orders.
              </div>
            )}

            <button
              type="submit"
              disabled={busy || isClosedOrder}
              className="w-full py-3 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
            >
              {busy ? 'Sending...' : 'Send Quotation to Customer'}
            </button>
          </form>
        )}

        {section === 'payment' && (
          <div className="space-y-4">
            {orderPayments.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Submitted Payment Records</div>
                {orderPayments.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatUGX(p.amount)} · {p.method}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        Ref: {p.transactionReference || '—'} · Date: {p.paymentDate}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusLabel status={p.status} />
                      {p.status === 'Awaiting Verification' && (
                        <>
                          <button
                            disabled={busy}
                            onClick={() => void handleRecordPayment('Verify', p)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                          >
                            Verify
                          </button>
                          <button
                            disabled={busy}
                            onClick={() => void handleRecordPayment('Reject', p)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-3">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Record Direct Payment</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Amount Paid (UGX)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Method</label>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100"
                  >
                    {Object.values(PaymentMethod).map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Transaction Reference
                  </label>
                  <input
                    type="text"
                    value={payRef}
                    onChange={(e) => setPayRef(e.target.value)}
                    placeholder="Receipt / MoMo ID"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Payment Date
                  </label>
                  <input
                    type="date"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm"
                  />
                </div>
              </div>
              <input
                type="text"
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                placeholder="Verification note (optional)"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleRecordPayment('Verify')}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
              >
                {busy ? 'Recording...' : 'Record & Verify Payment'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
