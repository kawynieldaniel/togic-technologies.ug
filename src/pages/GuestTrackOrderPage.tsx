import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Search, ShieldCheck } from 'lucide-react';
import { StatusLabel } from '../components/CommonUI';
import { lookupGuestOrderTracking } from '../services/firestoreService';
import { ORDER_STATUS_FLOW, OrderStatus, OrderTrackingRecord } from '../types';
import { formatDateTime, formatErrorMessage, formatUGX } from '../utils/formatters';

interface GuestTrackOrderPageProps {
  onBack: () => void;
}

export const GuestTrackOrderPage: React.FC<GuestTrackOrderPageProps> = ({ onBack }) => {
  const [orderRef, setOrderRef] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<OrderTrackingRecord | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    const cleanRef = orderRef.trim().toUpperCase();
    if (!/^TOG-[0-9]{4}-[0-9]{5}$/.test(cleanRef)) {
      setError('Enter a valid Order Reference in format TOG-YYYY-NNNNN (e.g., TOG-2026-10421).');
      return;
    }
    if (phone.replace(/\D/g, '').length < 4) {
      setError('Enter the phone number (or last 4 digits) used when placing the order.');
      return;
    }

    setLoading(true);
    try {
      const record = await lookupGuestOrderTracking(cleanRef, phone);
      if (!record) {
        setError('No matching order found. Verify both the Order Reference and Phone Number.');
      } else {
        setResult(record);
      }
    } catch (err) {
      setError(formatErrorMessage(err, 'Unable to look up order.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back</span>
      </button>

      <div className="rounded-3xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#F3E8FF] dark:bg-violet-950/70 text-[#7C2AE8] dark:text-violet-300 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">Guest Order Tracking</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Verify your order reference and phone number to check live progress securely.
            </p>
          </div>
        </div>

        <form onSubmit={handleLookup} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Order Reference
            </label>
            <input
              type="text"
              required
              value={orderRef}
              onChange={(e) => setOrderRef(e.target.value)}
              placeholder="TOG-2026-00001"
              className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#7C2AE8]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Order Phone Number
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 0776744523"
              className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#7C2AE8]"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={loading}
              data-burst="true"
              className="group btn-sheen w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#080514] dark:bg-[#7C2AE8] hover:bg-[#7C2AE8] dark:hover:bg-[#6D28D9] text-white text-sm font-semibold cursor-pointer min-h-[48px]"
            >
              <Search className="w-4 h-4 transition-transform duration-150 group-hover:scale-110 group-hover:rotate-12" />
              <span>{loading ? 'Verifying...' : 'Track Order'}</span>
            </button>
          </div>
        </form>

        {error && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 p-3 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {result && (
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono text-xs font-bold text-[#7C2AE8] dark:text-violet-400">{result.orderRef}</div>
                <div className="font-display font-bold text-base text-slate-900 dark:text-slate-100 mt-0.5">
                  {result.summary}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusLabel status={result.status} />
                <StatusLabel status={result.paymentStatus} />
              </div>
            </div>

            {result.status !== OrderStatus.CANCELLED && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                {ORDER_STATUS_FLOW.map((step, idx) => {
                  const currentIdx = ORDER_STATUS_FLOW.indexOf(result.status);
                  const reached = idx <= currentIdx;
                  return (
                    <div
                      key={step}
                      className={`rounded-lg p-2 border text-[11px] font-medium ${
                        reached
                          ? 'bg-white dark:bg-violet-950/70 border-[#7C2AE8] dark:border-violet-500 text-[#5B21B6] dark:text-violet-200 font-semibold'
                          : 'bg-slate-100 dark:bg-slate-900/70 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {reached && <CheckCircle2 className="w-3 h-3 inline mr-1" />}
                      {step}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-200 dark:border-slate-700">
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">Total Amount</span>
                <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {result.totalAmount > 0 ? formatUGX(result.totalAmount) : 'Quotation Pending'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">Last Updated</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{formatDateTime(result.updatedAt)}</span>
              </div>
              {result.scheduledDate && (
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Scheduled Date</span>
                  <span className="font-semibold text-[#7C2AE8] dark:text-violet-400">{result.scheduledDate}</span>
                </div>
              )}
            </div>

            {result.adminNote && (
              <div className="rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 p-3 text-xs text-slate-700 dark:text-slate-300">
                <span className="font-semibold text-slate-900 dark:text-slate-100">Update: </span>
                {result.adminNote}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
