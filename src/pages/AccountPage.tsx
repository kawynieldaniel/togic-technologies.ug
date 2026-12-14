import React, { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  LogOut,
  MapPin,
  Moon,
  Plus,
  ShieldCheck,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { motion } from 'motion/react';
import { BrandLogo, PWAInstallButton } from '../components/CommonUI';
import { useTheme } from '../hooks/useTheme';
import { updateCustomerProfile } from '../services/firestoreService';
import { AppScreen, BusinessSettings, UserProfile, UserRole } from '../types';
import { formatErrorMessage } from '../utils/formatters';

interface AccountPageProps {
  userId?: string;
  userEmail?: string | null;
  displayName?: string | null;
  role: UserRole;
  userProfile: UserProfile | null;
  settings: BusinessSettings;
  signingIn: boolean;
  authError: string | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onRefreshProfile: () => Promise<void>;
  onNavigate: (screen: AppScreen) => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({
  userId,
  userEmail,
  displayName,
  role,
  userProfile,
  settings,
  signingIn,
  authError,
  onSignIn,
  onSignOut,
  onRefreshProfile,
  onNavigate,
}) => {
  const { isDark, toggleTheme } = useTheme();
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState(userProfile?.fullName || displayName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [defaultLocation, setDefaultLocation] = useState(userProfile?.defaultLocation || '');
  const [newLoc, setNewLoc] = useState('');
  const [savedLocations, setSavedLocations] = useState<string[]>(userProfile?.savedLocations || []);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const appliedDisplayNameRef = useRef(Boolean(userProfile?.fullName || displayName));

  useEffect(() => {
    if (userProfile) {
      setFullName(userProfile.fullName);
      setPhone(userProfile.phone);
      setDefaultLocation(userProfile.defaultLocation || '');
      setSavedLocations(userProfile.savedLocations || []);
      appliedDisplayNameRef.current = true;
    } else if (displayName && !appliedDisplayNameRef.current) {
      setFullName((prev) => prev || displayName);
      appliedDisplayNameRef.current = true;
    }
  }, [userProfile, displayName]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setStatusMsg(null);
    if (fullName.trim().length < 2 || phone.replace(/\D/g, '').length < 9) {
      setStatusMsg('Enter your full name and valid Uganda phone number.');
      return;
    }

    setSaving(true);
    try {
      const mergedLocations = Array.from(
        new Set([
          ...savedLocations,
          ...(defaultLocation.trim() ? [defaultLocation.trim()] : []),
        ])
      ).slice(0, 10);

      await updateCustomerProfile(
        userId,
        {
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: userEmail || userProfile?.email,
          defaultLocation: defaultLocation.trim() || undefined,
          savedLocations: mergedLocations,
        },
        !userProfile
      );
      await onRefreshProfile();
      setStatusMsg('Profile saved successfully.');
    } catch (err) {
      setStatusMsg(formatErrorMessage(err, 'Unable to save profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleAddLocation = () => {
    const trimmed = newLoc.trim();
    if (!trimmed) return;
    if (!savedLocations.includes(trimmed)) {
      setSavedLocations((prev) => [...prev, trimmed].slice(0, 10));
    }
    if (!defaultLocation) setDefaultLocation(trimmed);
    setNewLoc('');
  };

  // Unauthenticated Login / Registration Screen with Official Logo
  if (!userId) {
    return (
      <div className="max-w-md mx-auto rounded-3xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="bg-[#080514] text-white p-6 text-center space-y-2">
          <BrandLogo logoUrl={settings.logoUrl} size="lg" className="mx-auto" />
          <h1 className="font-display text-xl font-bold">{settings.companyName}</h1>
          <p className="text-xs text-cyan-300">{settings.motto}</p>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
            <button
              onClick={() => setAuthTab('login')}
              className={`relative py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                authTab === 'login'
                  ? 'text-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {authTab === 'login' && (
                <motion.span
                  layoutId="auth-tab-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-white dark:bg-slate-900 shadow-sm"
                />
              )}
              <span className="relative z-10">Sign In</span>
            </button>
            <button
              onClick={() => setAuthTab('register')}
              className={`relative py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                authTab === 'register'
                  ? 'text-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {authTab === 'register' && (
                <motion.span
                  layoutId="auth-tab-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-white dark:bg-slate-900 shadow-sm"
                />
              )}
              <span className="relative z-10">Create Account</span>
            </button>
          </div>

          <div className="text-center space-y-1.5">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              {authTab === 'login' ? 'Welcome Back' : 'Register Customer Account'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {authTab === 'login'
                ? 'Sign in securely with your verified Google account to manage orders, quotations, and payments.'
                : 'Continue with Google to create your TOGIC TECHNOLOGIES customer profile and save delivery locations.'}
            </p>
          </div>

          {authError && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 p-3 text-xs text-rose-700 dark:text-rose-300">
              {authError}
            </div>
          )}

          <button
            disabled={signingIn}
            onClick={() => void onSignIn()}
            data-burst="true"
            className="btn-sheen w-full py-3.5 px-4 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] text-white text-sm font-semibold cursor-pointer min-h-[48px]"
          >
            {signingIn
              ? 'Connecting...'
              : authTab === 'login'
              ? 'Sign In with Google'
              : 'Register with Google'}
          </button>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-2">
              {isDark ? <Moon className="w-4 h-4 text-violet-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
              <span className="font-semibold">Dark Mode</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isDark}
              aria-label="Toggle dark mode"
              onClick={toggleTheme}
              data-burst="true"
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                isDark ? 'bg-[#7C2AE8] justify-end' : 'bg-slate-300 justify-start'
              }`}
            >
              <motion.span
                layout
                transition={{ type: 'spring', stiffness: 520, damping: 32 }}
                className="inline-block h-5 w-5 rounded-full bg-white shadow-xs"
              />
            </button>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Just tracking an order?</span>
            <button
              onClick={() => onNavigate('track-order')}
              className="font-semibold text-[#7C2AE8] dark:text-violet-400 hover:underline cursor-pointer"
            >
              Guest Tracker
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isAdmin = role === 'admin' || role === 'super_admin';
  const isEmployee = role === 'employee' || isAdmin;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Identity Header */}
      <div className="rounded-3xl bg-[#080514] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <BrandLogo logoUrl={settings.logoUrl} size="md" />
          <div>
            <div className="text-xs font-semibold text-cyan-300 uppercase tracking-wider">
              {role.replace('_', ' ')} Account
            </div>
            <h1 className="font-display text-xl font-bold">
              {userProfile?.fullName || displayName || 'TOGIC Customer'}
            </h1>
            <p className="text-xs text-slate-300">{userEmail}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <PWAInstallButton compact />
          <button
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer min-h-[40px]"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Appearance Switch */}
      <div className="togic-card rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 px-5 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-violet-300 flex items-center justify-center">
            {isDark ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-500" />}
          </div>
          <div>
            <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
              Dark Mode
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {isDark ? 'Dark theme enabled across all screens' : 'Switch to a low-glare dark interface'}
            </div>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isDark}
          aria-label="Toggle dark mode"
          onClick={toggleTheme}
          data-burst="true"
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors cursor-pointer ${
            isDark ? 'bg-[#7C2AE8] justify-end' : 'bg-slate-300 justify-start'
          }`}
        >
          <motion.span
            layout
            transition={{ type: 'spring', stiffness: 520, damping: 32 }}
            className="inline-block h-5 w-5 rounded-full bg-white shadow-xs"
          />
        </button>
      </div>

      {/* Role Workspaces (Only shown when authorized) */}
      {(isAdmin || isEmployee) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {isAdmin && (
            <button
              onClick={() => onNavigate('admin')}
              data-burst="true"
              className="group togic-card rounded-2xl bg-white dark:bg-[#110B24] border border-[#7C2AE8]/40 hover:border-[#7C2AE8] p-4 flex items-center justify-between text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#F3E8FF] dark:bg-violet-950/60 text-[#7C2AE8] dark:text-violet-300 flex items-center justify-center transition-transform duration-150 group-hover:scale-110 group-hover:-rotate-6">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                    Administration Console
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Orders, Quotations, Stock, Staff & Reports</div>
                </div>
              </div>
            </button>
          )}
          {isEmployee && (
            <button
              onClick={() => onNavigate('employee')}
              data-burst="true"
              className="group togic-card rounded-2xl bg-white dark:bg-[#110B24] border border-sky-300 dark:border-sky-800 hover:border-sky-500 p-4 flex items-center justify-between text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 flex items-center justify-center transition-transform duration-150 group-hover:scale-110 group-hover:-rotate-6">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                    Employee Job Board
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Assigned installations & field notes</div>
                </div>
              </div>
            </button>
          )}
        </div>
      )}

      {/* Profile & Saved Locations Form */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-3xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <UserIcon className="w-5 h-5 text-[#7C2AE8] dark:text-violet-400" />
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            {userProfile ? 'Personal Profile & Delivery Locations' : 'Complete Customer Registration'}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-white dark:bg-slate-950/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Phone Number (Uganda)
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0704430743"
              className="w-full h-11 px-3 rounded-xl bg-white dark:bg-slate-950/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Default Delivery Location
          </label>
          <input
            type="text"
            value={defaultLocation}
            onChange={(e) => setDefaultLocation(e.target.value)}
            placeholder="e.g. Kampala — Ntinda / Bukoto"
            className="w-full h-11 px-3 rounded-xl bg-white dark:bg-slate-950/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Saved Delivery Locations
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newLoc}
              onChange={(e) => setNewLoc(e.target.value)}
              placeholder="Add another address (Home, Office, Site)..."
              className="flex-1 h-10 px-3 rounded-xl bg-white dark:bg-slate-950/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={handleAddLocation}
              className="inline-flex items-center gap-1 px-3.5 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
          {savedLocations.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {savedLocations.map((loc, idx) => (
                <div
                  key={idx}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#7C2AE8] dark:text-violet-400" />
                  <span>{loc}</span>
                  <button
                    type="button"
                    onClick={() => setSavedLocations((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 font-bold cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {statusMsg && (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 p-3 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          data-burst="true"
          className="btn-sheen px-6 py-3 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] text-white text-sm font-semibold cursor-pointer min-h-[44px]"
        >
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>
    </div>
  );
};
