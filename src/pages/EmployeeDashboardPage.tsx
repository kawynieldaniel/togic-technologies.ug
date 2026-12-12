import React, { useEffect, useState } from 'react';
import { Briefcase, Calendar, CheckCircle2, MapPin, Phone } from 'lucide-react';
import { StatusLabel } from '../components/CommonUI';
import {
  employeeUpdateJobProgress,
  fetchEmployeeAppointments,
  fetchEmployeeOrders,
} from '../services/firestoreService';
import { AppointmentRecord, OrderRecord, OrderStatus, UserRole } from '../types';
import { formatUGX } from '../utils/formatters';

interface EmployeeDashboardPageProps {
  userId?: string;
  employeeName: string;
  role: UserRole;
}

export const EmployeeDashboardPage: React.FC<EmployeeDashboardPageProps> = ({
  userId,
  employeeName,
  role,
}) => {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [nextStatus, setNextStatus] = useState<OrderStatus>(OrderStatus.IN_PROGRESS);
  const [workNote, setWorkNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const authorized = role === 'employee' || role === 'admin' || role === 'super_admin';

  const loadJobs = async () => {
    if (!userId || !authorized) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [ords, appts] = await Promise.all([
        fetchEmployeeOrders(userId),
        fetchEmployeeAppointments(userId),
      ]);
      setOrders(ords);
      setAppointments(appts);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to load assigned jobs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadJobs();
  }, [userId, authorized]);

  if (!authorized) {
    return (
      <div className="max-w-lg mx-auto rounded-3xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
        <Briefcase className="w-10 h-10 text-rose-500 mx-auto" />
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">Employee Access Required</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          This workspace is restricted to authorized TOGIC TECHNOLOGIES technicians and staff.
        </p>
      </div>
    );
  }

  const handleUpdateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !workNote.trim()) return;
    setSaving(true);
    try {
      const matchingAppt = appointments.find((a) => a.orderId === selectedOrder.id);
      await employeeUpdateJobProgress({
        order: selectedOrder,
        appointment: matchingAppt,
        nextStatus,
        workNote: workNote.trim(),
        employeeName,
      });
      setFeedback(`Updated ${selectedOrder.orderRef} to ${nextStatus}.`);
      setSelectedOrder(null);
      setWorkNote('');
      await loadJobs();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to update job.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-[#080514] dark:bg-[#110B24] border border-transparent dark:border-slate-800 text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-cyan-300">Field & Operations Workspace</div>
          <h1 className="font-display text-2xl font-bold mt-0.5">Assigned Jobs — {employeeName}</h1>
        </div>
        <div className="text-xs text-slate-300 tabular-nums">
          {orders.length} Assigned Order(s) · {appointments.length} Scheduled Visit(s)
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 px-4 py-3 text-xs text-emerald-900 dark:text-emerald-200 flex justify-between">
          <span>{feedback}</span>
          <button onClick={() => setFeedback(null)} className="font-bold cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Loading assigned jobs...
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-10 text-center space-y-2">
          <p className="font-semibold text-slate-900 dark:text-slate-100">No jobs assigned yet</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            When an administrator assigns an installation or delivery to you, it will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {orders.map((ord) => (
            <div key={ord.id} className="togic-card rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-xs font-bold text-[#7C2AE8] dark:text-violet-400">{ord.orderRef}</div>
                  <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100 mt-0.5">
                    {ord.serviceName || 'Product Delivery'}
                  </h2>
                </div>
                <StatusLabel status={ord.status} />
              </div>

              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                <div className="font-semibold text-slate-800 dark:text-slate-200">{ord.customerName}</div>
                <div className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#7C2AE8] dark:text-violet-400" />
                  <a href={`tel:${ord.customerPhone}`} className="hover:underline font-mono">
                    {ord.customerPhone}
                  </a>
                </div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#7C2AE8] dark:text-violet-400" />
                  <span>{ord.location}</span>
                </div>
                {ord.scheduledDate && (
                  <div className="flex items-center gap-1.5 text-violet-700 dark:text-violet-400 font-semibold">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Scheduled: {ord.scheduledDate}</span>
                  </div>
                )}
              </div>

              {ord.workDescription && (
                <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3 border border-slate-100 dark:border-slate-700">
                  {ord.workDescription}
                </p>
              )}

              {ord.workNotes && ord.workNotes.length > 0 && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
                  {ord.workNotes.map((n, idx) => (
                    <div key={idx}>{n}</div>
                  ))}
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                  {ord.totalAmount > 0 ? formatUGX(ord.totalAmount) : 'Quote Based'}
                </span>
                {ord.status !== OrderStatus.COMPLETED && ord.status !== OrderStatus.CANCELLED && (
                  <button
                    onClick={() => {
                      setSelectedOrder(ord);
                      setNextStatus(
                        ord.status === OrderStatus.SCHEDULED
                          ? OrderStatus.IN_PROGRESS
                          : OrderStatus.COMPLETED
                      );
                    }}
                    data-burst="true"
                    className="btn-sheen inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] text-white text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Update Progress</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleUpdateJob}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#110B24] border border-transparent dark:border-slate-800 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                Update Job {selectedOrder.orderRef}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Job Stage</label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100"
              >
                <option value={OrderStatus.SCHEDULED}>Scheduled</option>
                <option value={OrderStatus.IN_PROGRESS}>In Progress</option>
                <option value={OrderStatus.READY_FOR_DELIVERY}>Ready for Delivery</option>
                <option value={OrderStatus.COMPLETED}>Completed</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Field Work Note
              </label>
              <textarea
                required
                rows={3}
                value={workNote}
                onChange={(e) => setWorkNote(e.target.value)}
                placeholder="Describe installation progress, tests completed, or materials used..."
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              data-burst="true"
              className="btn-sheen w-full py-3 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] text-white text-sm font-semibold cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Job Update'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
