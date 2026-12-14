import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { BrandLogo } from '../components/CommonUI';
import { submitEnquiry } from '../services/firestoreService';
import { BusinessSettings, UserProfile } from '../types';
import { formatErrorMessage, toWhatsAppLink, toWhatsAppNumber } from '../utils/formatters';

interface ContactSupportPageProps {
  settings: BusinessSettings;
  userId?: string;
  userProfile: UserProfile | null;
  signingIn: boolean;
  onSignIn: () => Promise<void>;
}

export const ContactSupportPage: React.FC<ContactSupportPageProps> = ({
  settings,
  userId,
  userProfile,
  signingIn,
  onSignIn,
}) => {
  const [name, setName] = useState(userProfile?.fullName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (userProfile) {
      setName((prev) => prev || userProfile.fullName || '');
      setPhone((prev) => prev || userProfile.phone || '');
    }
  }, [userProfile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!userId) {
      setError('Please sign in first to submit an enquiry, or call/WhatsApp us directly above.');
      return;
    }
    if (name.trim().length < 2 || phone.replace(/\D/g, '').length < 9 || subject.trim().length < 2 || message.trim().length < 5) {
      setError('Please complete all enquiry fields.');
      return;
    }

    setSending(true);
    try {
      await submitEnquiry({
        userId,
        name: name.trim(),
        phone: phone.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setSent(true);
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(formatErrorMessage(err, 'Unable to send enquiry.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="rounded-3xl bg-[#080514] dark:bg-[#110B24] border border-transparent dark:border-slate-800 text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <BrandLogo logoUrl={settings.logoUrl} size="md" />
          <div>
            <h1 className="font-display text-2xl font-bold">Contact & Customer Support</h1>
            <p className="text-xs text-cyan-300">{settings.motto}</p>
          </div>
        </div>
        <div className="text-xs text-slate-300 space-y-1">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-300" />
            <span>{settings.businessHours}</span>
          </div>
          {settings.location && (
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-cyan-300" />
              <span>{settings.location}</span>
            </div>
          )}
        </div>
      </div>

      {/* Direct Call & WhatsApp Lines */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {settings.phones.map((num, idx) => (
          <div
            key={idx}
            className="togic-card rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-4 space-y-3"
          >
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Support Line {idx + 1}</div>
              <div className="font-mono text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">{num}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                WhatsApp: {toWhatsAppNumber(num)}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <a
                href={`tel:${num}`}
                data-burst="true"
                className="group btn-sheen inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#080514] dark:bg-[#7C2AE8] hover:bg-[#7C2AE8] dark:hover:bg-[#6D28D9] text-white text-xs font-semibold min-h-[44px]"
              >
                <Phone className="w-3.5 h-3.5 togic-bell-swing" />
                <span>Call</span>
              </a>
              <a
                href={toWhatsAppLink(num, 'Hello TOGIC TECHNOLOGIES, I would like to make an enquiry.')}
                target="_blank"
                rel="noopener noreferrer"
                data-burst="true"
                className="btn-sheen inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold min-h-[44px]"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* Enquiry Form */}
      <div className="togic-card rounded-3xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Send a Support Enquiry</h2>

        {!userId && (
          <div className="rounded-2xl bg-[#F3E8FF] dark:bg-violet-950/50 border border-[#7C2AE8]/30 dark:border-violet-700/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-800 dark:text-slate-200">
              Sign in with Google to log a tracked support ticket, or use the Call / WhatsApp buttons above anytime.
            </p>
            <button
              disabled={signingIn}
              onClick={() => void onSignIn()}
              className="px-4 py-2 rounded-xl bg-[#080514] dark:bg-[#7C2AE8] hover:opacity-90 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              {signingIn ? 'Signing in...' : 'Sign In'}
            </button>
          </div>
        )}

        {sent && (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 p-3.5 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Your enquiry has been sent to TOGIC TECHNOLOGIES support. We will respond promptly.</span>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 p-3 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Your Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-[#7C2AE8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0704430743"
                className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#7C2AE8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Subject</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Solar site inspection in Entebbe"
              className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#7C2AE8]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Message</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can TOGIC TECHNOLOGIES assist you?"
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#7C2AE8]"
            />
          </div>

          <button
            type="submit"
            disabled={sending || !userId}
            data-burst="true"
            className="group btn-sheen inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-semibold cursor-pointer min-h-[48px]"
          >
            <Send className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            <span>{sending ? 'Sending...' : 'Send Enquiry'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
