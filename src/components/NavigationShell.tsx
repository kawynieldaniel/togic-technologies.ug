import React from 'react';
import {
  Bell,
  Briefcase,
  ClipboardList,
  Grid2x2,
  Home,
  Moon,
  ShieldCheck,
  ShoppingCart,
  Sun,
  User,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useTheme } from '../hooks/useTheme';
import { AppScreen, BusinessSettings, UserRole } from '../types';
import { BrandLogo, PWAInstallButton } from './CommonUI';

interface NavigationShellProps {
  activeScreen: AppScreen;
  onNavigate: (screen: AppScreen) => void;
  cartCount: number;
  unreadNotifications: number;
  role: UserRole;
  settings: BusinessSettings;
  userName?: string;
  children: React.ReactNode;
}

export const NavigationShell: React.FC<NavigationShellProps> = ({
  activeScreen,
  onNavigate,
  cartCount,
  unreadNotifications,
  role,
  settings,
  userName,
  children,
}) => {
  const { isDark, toggleTheme } = useTheme();
  const isAdmin = role === 'admin' || role === 'super_admin';
  const isEmployee = role === 'employee' || isAdmin;

  const mobileTabs: { id: AppScreen; label: string; icon: React.FC<{ className?: string }>; badge?: number }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'services', label: 'Services', icon: Grid2x2 },
    { id: 'orders', label: 'Orders', icon: ClipboardList },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifications },
    { id: 'account', label: 'Account', icon: User },
  ];

  const desktopLinks: { id: AppScreen; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'services', label: 'Services' },
    { id: 'orders', label: 'Orders' },
    { id: 'track-order', label: 'Track Order' },
    { id: 'contact', label: 'Support' },
  ];

  const isNavActive = (id: AppScreen) => {
    if (
      id === 'services' &&
      (activeScreen === 'service-detail' ||
        activeScreen === 'product-detail' ||
        activeScreen === 'request-service')
    ) {
      return true;
    }
    if (id === 'orders' && activeScreen === 'track-order') {
      return true;
    }
    return activeScreen === id;
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#F4F6FB] dark:bg-[#070412] text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200">
      {/* Compact Sticky Top Header (Mobile + Tablet + Desktop — No Sidebar) */}
      <header className="sticky top-0 z-30 h-14 w-full bg-[#080514]/95 backdrop-blur-md text-white border-b border-white/10 px-3 sm:px-6">
        <div className="max-w-6xl mx-auto h-full flex items-center justify-between gap-2 sm:gap-3 min-w-0">
          {/* Left: Official Logo + Company Name */}
          <button
            onClick={() => onNavigate('home')}
            className="group flex items-center gap-2 sm:gap-2.5 min-w-0 cursor-pointer rounded-xl py-1 pr-2 hover:bg-white/5"
          >
            <BrandLogo
              logoUrl={settings.logoUrl}
              size="sm"
              className="transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3"
            />
            <span className="font-display font-bold text-sm sm:text-base tracking-tight text-white truncate">
              {settings.companyName}
            </span>
          </button>

          {/* Center (Tablet / Desktop): Compact Single-Line Top Navigation with Sliding Pill */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-1 lg:gap-1.5"
          >
            {desktopLinks.map((link) => {
              const active = isNavActive(link.id);
              return (
                <button
                  key={link.id}
                  onClick={() => onNavigate(link.id)}
                  className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    active ? 'text-white' : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-[#7C2AE8] shadow-sm shadow-violet-600/40 z-0"
                    />
                  )}
                  <span className="relative z-10">{link.label}</span>
                </button>
              );
            })}

            {isEmployee && (
              <button
                onClick={() => onNavigate('employee')}
                className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  activeScreen === 'employee'
                    ? 'text-[#080514]'
                    : 'text-cyan-300 hover:bg-white/10'
                }`}
              >
                {activeScreen === 'employee' && (
                  <motion.span
                    layoutId="desktop-nav-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-[#00A8E8] z-0"
                  />
                )}
                <Briefcase className="relative z-10 w-3.5 h-3.5" />
                <span className="relative z-10">Jobs</span>
              </button>
            )}

            {isAdmin && (
              <button
                onClick={() => onNavigate('admin')}
                className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  activeScreen === 'admin'
                    ? 'text-[#080514]'
                    : 'text-cyan-300 hover:bg-white/10'
                }`}
              >
                {activeScreen === 'admin' && (
                  <motion.span
                    layoutId="desktop-nav-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-[#00A8E8] z-0"
                  />
                )}
                <ShieldCheck className="relative z-10 w-3.5 h-3.5" />
                <span className="relative z-10">Admin</span>
              </button>
            )}
          </nav>

          {/* Right: Theme Switch + Notification + Cart + Profile + Optional PWA Install */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <div className="hidden lg:block">
              <PWAInstallButton compact />
            </div>

            {isAdmin && activeScreen !== 'admin' && (
              <button
                onClick={() => onNavigate('admin')}
                className="md:hidden inline-flex items-center justify-center min-h-[38px] px-2 rounded-xl bg-white/10 hover:bg-white/20 text-cyan-300 text-xs font-semibold cursor-pointer"
                aria-label="Admin Console"
              >
                <ShieldCheck className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="relative inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl hover:bg-white/15 text-slate-200 cursor-pointer overflow-hidden"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light mode' : 'Dark mode'}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={isDark ? 'sun' : 'moon'}
                  initial={{ rotate: -90, scale: 0.5, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: 90, scale: 0.5, opacity: 0 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="inline-flex items-center justify-center"
                >
                  {isDark ? (
                    <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
                  ) : (
                    <Moon className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-200" />
                  )}
                </motion.span>
              </AnimatePresence>
            </button>

            <button
              onClick={() => onNavigate('notifications')}
              className="group relative inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl hover:bg-white/15 text-slate-200 cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4 sm:w-5 sm:h-5 togic-bell-swing" />
              {unreadNotifications > 0 && (
                <motion.span
                  key={unreadNotifications}
                  initial={{ scale: 0.5 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                  className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#00A8E8] text-[#080514] text-[10px] font-bold flex items-center justify-center tabular-nums"
                >
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </motion.span>
              )}
            </button>

            <button
              onClick={() => onNavigate('cart')}
              className="group relative inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl hover:bg-white/15 text-slate-200 cursor-pointer"
              aria-label="Shopping Cart"
            >
              <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-150 group-hover:-rotate-6 group-hover:scale-105" />
              {cartCount > 0 && (
                <motion.span
                  key={cartCount}
                  initial={{ scale: 1.5 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 22 }}
                  className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#7C2AE8] text-white text-[10px] font-bold flex items-center justify-center tabular-nums shadow-xs shadow-violet-500/50"
                >
                  {cartCount > 9 ? '9+' : cartCount}
                </motion.span>
              )}
            </button>

            <button
              onClick={() => onNavigate('account')}
              className={`group inline-flex items-center justify-center gap-1.5 h-9 sm:h-10 px-2 sm:px-2.5 rounded-xl cursor-pointer ${
                activeScreen === 'account'
                  ? 'bg-[#7C2AE8] text-white shadow-sm shadow-violet-600/40'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
              aria-label="User Profile"
            >
              <User className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-110" />
              {userName && (
                <span className="hidden sm:inline text-xs font-semibold max-w-[90px] truncate">
                  {userName.split(' ')[0]}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Viewport with Snappy Screen Transition */}
      <main className="flex-1 pb-20 md:pb-6 px-3 sm:px-6 py-3 sm:py-5 max-w-6xl w-full min-w-0 mx-auto">
        <motion.div
          key={activeScreen}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        >
          {children}
        </motion.div>
      </main>

      {/* Fixed Bottom Navigation Bar (Mobile Only) with Sliding Spring Indicator */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0B061D]/95 backdrop-blur-md border-t border-slate-200 dark:border-white/10 pb-safe transition-colors duration-200"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = isNavActive(tab.id);
            return (
              <button
                key={tab.id}
                onClick={() => onNavigate(tab.id)}
                className={`relative flex flex-col items-center justify-center h-full min-h-[44px] cursor-pointer ${
                  active
                    ? 'text-[#7C2AE8] dark:text-violet-300'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-nav-indicator"
                    transition={{ type: 'spring', stiffness: 500, damping: 34 }}
                    className="absolute top-0 w-9 h-0.5 rounded-full bg-gradient-to-r from-[#7C2AE8] to-[#00A8E8]"
                  />
                )}
                <motion.div
                  animate={active ? { y: -2, scale: 1.08 } : { y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                  className="relative"
                >
                  <Icon className="w-5 h-5" />
                  {tab.badge && tab.badge > 0 ? (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {tab.badge > 9 ? '9+' : tab.badge}
                    </span>
                  ) : null}
                </motion.div>
                <span className={`text-[10px] mt-1 tracking-tight ${active ? 'font-bold' : 'font-medium'}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
