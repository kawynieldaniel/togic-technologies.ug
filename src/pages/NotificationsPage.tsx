import React from 'react';
import { Bell, CheckCheck, ChevronRight } from 'lucide-react';
import { markNotificationRead } from '../services/firestoreService';
import { AppScreen, NotificationRecord } from '../types';
import { formatDateTime } from '../utils/formatters';

interface NotificationsPageProps {
  userId?: string;
  notifications: NotificationRecord[];
  signingIn: boolean;
  onSignIn: () => Promise<void>;
  onNavigate: (screen: AppScreen) => void;
}

export const NotificationsPage: React.FC<NotificationsPageProps> = ({
  userId,
  notifications,
  signingIn,
  onSignIn,
  onNavigate,
}) => {
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    try {
      await Promise.all(unread.map((n) => markNotificationRead(n.id)));
    } catch {
      // ignore transient network errors when marking read
    }
  };

  if (!userId) {
    return (
      <div className="max-w-xl mx-auto rounded-3xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-4">
        <Bell className="w-10 h-10 text-[#7C2AE8] dark:text-violet-400 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">Notifications</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Sign in to receive live alerts when quotations are ready, installations are scheduled, or payments are verified.
        </p>
        <button
          disabled={signingIn}
          onClick={() => void onSignIn()}
          data-burst="true"
          className="btn-sheen px-5 py-3 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] text-white text-sm font-semibold cursor-pointer"
        >
          {signingIn ? 'Signing in...' : 'Sign In with Google'}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">Notifications</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {unreadCount > 0 ? `${unreadCount} unread update(s)` : 'You are all caught up'}
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={() => void handleMarkAllRead()}
            data-burst="true"
            className="group btn-sheen inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#110B24] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <CheckCheck className="w-4 h-4 text-[#7C2AE8] dark:text-violet-400 transition-transform duration-150 group-hover:scale-110" />
            <span>Mark All Read</span>
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No notifications yet. Order updates, quotation alerts, and payment confirmations appear here in real time.
        </div>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <button
              key={n.id}
              onClick={() => {
                if (!n.read) void markNotificationRead(n.id).catch(() => {});
                if (n.relatedOrderId) onNavigate('orders');
              }}
              data-burst="true"
              className={`group togic-card w-full rounded-2xl border p-4 text-left flex items-center justify-between gap-3 cursor-pointer ${
                n.read
                  ? 'bg-white dark:bg-[#110B24] border-slate-200 dark:border-slate-800'
                  : 'bg-[#F3E8FF]/60 dark:bg-violet-950/50 border-[#7C2AE8]/40 dark:border-violet-700/60'
              }`}
            >
              <div className="space-y-1 transition-transform duration-150 group-hover:translate-x-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">{n.title}</span>
                  {!n.read && (
                    <span className="text-[11px] font-bold text-[#7C2AE8] dark:text-violet-400">New</span>
                  )}
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{n.message}</p>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {n.relatedOrderRef ? `${n.relatedOrderRef} · ` : ''}
                  {formatDateTime(n.createdAt)}
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-[#7C2AE8] dark:group-hover:text-cyan-300 transition-all duration-150 shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
