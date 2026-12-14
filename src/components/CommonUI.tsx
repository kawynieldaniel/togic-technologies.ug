import React, { useState } from 'react';
import {
  AlertCircle,
  Car,
  CheckCircle2,
  Clock,
  Cpu,
  Download,
  Package,
  Shield,
  Smartphone,
  WifiOff,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { OrderStatus, PaymentStatus, TOGIC_LOGO_URL } from '../types';
import { resolveCatalogVisual } from '../utils/serviceImages';

export const BrandLogo: React.FC<{
  logoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}> = ({ logoUrl, size = 'md', className = '' }) => {
  const [imgError, setImgError] = useState(false);
  const dim =
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-20 h-20' : 'w-12 h-12';

  if (imgError) {
    return (
      <div
        className={`${dim} rounded-xl bg-[#080514] border border-white/15 flex items-center justify-center text-white font-display font-bold shrink-0 ${className}`}
      >
        T
      </div>
    );
  }

  return (
    <img
      src={logoUrl || TOGIC_LOGO_URL}
      alt="TOGIC TECHNOLOGIES"
      onError={() => setImgError(true)}
      referrerPolicy="no-referrer"
      className={`${dim} object-contain shrink-0 ${className}`}
    />
  );
};

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] text-white font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-2 text-xs min-h-[40px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#110B24] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 px-3 py-2 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 min-h-[40px]"
        >
          <Smartphone className="w-4 h-4 shrink-0 text-[#7C2AE8] dark:text-violet-400" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Install TOGIC App</h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-sm text-slate-600 dark:text-slate-300 space-y-2 list-decimal list-inside">
                <li>Tap the <strong>Share</strong> button in your Safari toolbar.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> to launch TOGIC TECHNOLOGIES like a native app.</li>
              </ol>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-xl bg-[#080514] dark:bg-[#7C2AE8] text-white text-sm font-semibold cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Offline Mode — Showing cached catalog</span>
    </div>
  );
};

export const CategoryIcon: React.FC<{ iconKey?: string; className?: string }> = ({
  iconKey,
  className = 'w-6 h-6',
}) => {
  switch (iconKey) {
    case 'cpu':
      return <Cpu className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'car':
      return <Car className={className} />;
    default:
      return <Wrench className={className} />;
  }
};

export const CatalogVisual: React.FC<{
  imageUrl?: string;
  title: string;
  categoryName: string;
  type: 'service' | 'product';
  className?: string;
}> = ({ imageUrl, title, categoryName, type, className = 'h-40' }) => {
  const [failed, setFailed] = useState(false);

  const iconKey = categoryName.toLowerCase().includes('tech')
    ? 'cpu'
    : categoryName.toLowerCase().includes('electr')
    ? 'zap'
    : categoryName.toLowerCase().includes('secur')
    ? 'shield'
    : categoryName.toLowerCase().includes('auto')
    ? 'car'
    : 'wrench';

  const resolved = resolveCatalogVisual(title, categoryName, imageUrl);

  if (resolved.url && !failed) {
    return (
      <div className={`relative w-full overflow-hidden bg-slate-100 dark:bg-slate-900 ${className}`}>
        <div className="w-full h-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105">
          <img
            src={resolved.url}
            alt={title}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className={`w-full h-full object-cover ${resolved.cropClass}`}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden bg-gradient-to-br from-[#080514] via-[#130C33] to-[#0B2545] flex flex-col items-center justify-center p-4 text-center ${className}`}
    >
      <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-cyan-300 mb-2">
        {type === 'product' ? (
          <Package className="w-6 h-6" />
        ) : (
          <CategoryIcon iconKey={iconKey} className="w-6 h-6" />
        )}
      </div>
      <span className="text-[11px] font-medium text-slate-300 line-clamp-1">
        {categoryName}
      </span>
    </div>
  );
};

export const StatusLabel: React.FC<{ status: string; kind?: 'order' | 'payment' }> = ({
  status,
}) => {
  let colorClasses =
    'text-slate-700 bg-slate-100 border-slate-200 dark:text-slate-300 dark:bg-slate-800 dark:border-slate-700';
  let Icon = Clock;

  if (
    status === OrderStatus.COMPLETED ||
    status === PaymentStatus.PAID ||
    status === 'Verified' ||
    status === 'Accepted' ||
    status === 'Resolved'
  ) {
    colorClasses =
      'text-emerald-800 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/60 dark:border-emerald-800/60';
    Icon = CheckCircle2;
  } else if (
    status === OrderStatus.CANCELLED ||
    status === 'Declined' ||
    status === 'Rejected' ||
    status === PaymentStatus.REFUNDED
  ) {
    colorClasses =
      'text-rose-800 bg-rose-50 border-rose-200 dark:text-rose-300 dark:bg-rose-950/60 dark:border-rose-800/60';
    Icon = AlertCircle;
  } else if (
    status === OrderStatus.AWAITING_CUSTOMER_APPROVAL ||
    status === OrderStatus.QUOTATION_SENT ||
    status === PaymentStatus.AWAITING_VERIFICATION ||
    status === PaymentStatus.PARTIALLY_PAID
  ) {
    colorClasses =
      'text-amber-800 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/60 dark:border-amber-800/60';
    Icon = Clock;
  } else if (
    status === OrderStatus.CONFIRMED ||
    status === OrderStatus.SCHEDULED ||
    status === OrderStatus.IN_PROGRESS ||
    status === OrderStatus.READY_FOR_DELIVERY
  ) {
    colorClasses =
      'text-violet-800 bg-violet-50 border-violet-200 dark:text-violet-300 dark:bg-violet-950/60 dark:border-violet-800/60';
    Icon = CheckCircle2;
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold whitespace-nowrap shrink-0 ${colorClasses}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
};
