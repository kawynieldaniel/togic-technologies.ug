import React, { useMemo, useState } from 'react';
import {
  BatteryCharging,
  BellRing,
  Car,
  ChevronRight,
  ClipboardList,
  Code2,
  FilePlus2,
  Flame,
  Laptop,
  Lock,
  PhoneCall,
  Search,
  ShieldAlert,
  ShieldCheck,
  Slash,
  Smartphone,
  Sun,
  Wind,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import { BrandLogo, PWAInstallButton, StatusLabel } from '../components/CommonUI';
import {
  AppScreen,
  BusinessSettings,
  OrderRecord,
  ProductItem,
  ServiceItem,
} from '../types';
import { formatUGX } from '../utils/formatters';
import { resolveCatalogVisual } from '../utils/serviceImages';
import { SERVICE_TILES, ServiceTile } from '../utils/serviceTiles';

interface HomeDashboardProps {
  settings: BusinessSettings;
  services: ServiceItem[];
  products: ProductItem[];
  recentOrders: OrderRecord[];
  onNavigate: (screen: AppScreen) => void;
  onSelectTile: (tile: ServiceTile) => void;
  onOpenService: (service: ServiceItem) => void;
  onOpenProduct: (product: ProductItem) => void;
  onQuickRequestService: (service?: ServiceItem) => void;
}

const TileIcon: React.FC<{ id: string; className?: string }> = ({ id, className = 'w-5 h-5' }) => {
  switch (id) {
    case 'phones':
      return <Smartphone className={className} />;
    case 'computers':
      return <Laptop className={className} />;
    case 'software':
      return <Code2 className={className} />;
    case 'repairs':
      return <Wrench className={className} />;
    case 'electrical':
      return <Zap className={className} />;
    case 'solar':
      return <Sun className={className} />;
    case 'security':
      return <ShieldCheck className={className} />;
    case 'electric_fencing':
      return <ShieldAlert className={className} />;
    case 'automatic_gates':
      return <Lock className={className} />;
    case 'razor_wire':
      return <Slash className={className} />;
    case 'burglar_alarms':
      return <BellRing className={className} />;
    case 'fire_safety':
      return <Flame className={className} />;
    case 'car_batteries':
      return <BatteryCharging className={className} />;
    case 'car_shades':
      return <Car className={className} />;
    case 'air_conditioning':
      return <Wind className={className} />;
    default:
      return <Wrench className={className} />;
  }
};

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  settings,
  services,
  products,
  recentOrders,
  onNavigate,
  onSelectTile,
  onOpenService,
  onOpenProduct,
  onQuickRequestService,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    const matchedServices = services
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.categoryName.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q)
      )
      .slice(0, 4);
    const matchedProducts = products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      )
      .slice(0, 4);
    return { matchedServices, matchedProducts };
  }, [searchQuery, services, products]);

  const twoRecentOrders = recentOrders.slice(0, 2);

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Beautified Compact Welcome Section + Search Bar */}
      <section className="togic-card relative overflow-visible rounded-3xl bg-gradient-to-br from-[#0A051D] via-[#1B0D44] to-[#082E59] text-white p-4 sm:p-5 border border-violet-400/20 shadow-lg shadow-[#080514]/20 dark:shadow-black/40">
        {/* Subtle ambient brand glow & specular highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"
        >
          <div className="absolute -top-16 -left-16 w-56 h-56 rounded-full bg-[#7C2AE8]/30 blur-3xl" />
          <div className="absolute -bottom-20 -right-12 w-64 h-64 rounded-full bg-[#00A8E8]/25 blur-3xl" />
          <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent" />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
              <div className="relative p-1.5 rounded-2xl bg-[#070412]/80 border border-white/15 shadow-md shadow-black/30 shrink-0">
                <BrandLogo logoUrl={settings.logoUrl} size="md" className="w-10 h-10 sm:w-11 sm:h-11" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee] shrink-0" />
                  <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-widest text-cyan-200/90 truncate">
                    Uganda · Tech, Solar & Security
                  </span>
                </div>
                <h1 className="font-display flex flex-col items-start text-[17px] sm:text-2xl lg:text-[26px] font-bold tracking-[-0.02em] leading-[1.15] mt-1 text-balance">
                  <span className="font-semibold text-cyan-100/90">Welcome to </span>
                  <span className="font-[Space_Grotesk] text-[18px] min-[420px]:text-[19px] sm:text-[23px] lg:text-[27px] font-extrabold bg-gradient-to-r from-white via-cyan-100 to-violet-200 bg-clip-text text-transparent drop-shadow-[0_2px_12px_rgba(0,168,232,0.28)]">
                    {settings.companyName}.
                  </span>
                </h1>
                <p className="text-[11px] sm:text-xs font-bold tracking-wider uppercase bg-gradient-to-r from-cyan-300 via-sky-200 to-violet-300 bg-clip-text text-transparent mt-0.5">
                  {settings.motto}
                </p>
              </div>
            </div>

            <div className="md:hidden shrink-0">
              <PWAInstallButton compact />
            </div>
          </div>

          {/* Sleek Search Bar */}
          <div className="relative md:w-80 lg:w-96 shrink-0">
            <Search className="w-4 h-4 text-slate-400 dark:text-cyan-300/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search services, products and repairs..."
              className="w-full h-11 pl-10 pr-9 rounded-2xl bg-white/95 dark:bg-[#080517]/85 backdrop-blur-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-400 border border-white/30 dark:border-white/15 shadow-sm text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00A8E8] transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {searchResults && (
              <div className="absolute left-0 right-0 top-12 z-30 rounded-2xl bg-white dark:bg-[#110B24] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 shadow-2xl p-2 space-y-1">
                {searchResults.matchedServices.length === 0 &&
                searchResults.matchedProducts.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-2 px-2">
                    No results for "{searchQuery}".
                  </p>
                ) : (
                  <>
                    {searchResults.matchedServices.map((s) => {
                      const vis = resolveCatalogVisual(s.name, s.categoryName, s.imageUrl);
                      return (
                        <button
                          key={s.id}
                          onClick={() => {
                            setSearchQuery('');
                            onOpenService(s);
                          }}
                          className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                              <img
                                src={vis.url}
                                alt={s.name}
                                referrerPolicy="no-referrer"
                                className={`w-full h-full object-cover ${vis.cropClass}`}
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">{s.name}</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">{s.categoryName} · Service</div>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>
                      );
                    })}
                    {searchResults.matchedProducts.map((p) => {
                      const vis = resolveCatalogVisual(p.name, p.categoryName, p.imageUrl);
                      return (
                        <button
                          key={p.id}
                          onClick={() => {
                            setSearchQuery('');
                            onOpenProduct(p);
                          }}
                          className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                              <img
                                src={vis.url}
                                alt={p.name}
                                referrerPolicy="no-referrer"
                                className={`w-full h-full object-cover ${vis.cropClass}`}
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">{p.name}</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {p.categoryName} · Product
                              </div>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>
                      );
                    })}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Service Icon Grid (15 Square Cards) */}
      <section aria-label="Services Grid">
        <div className="grid grid-cols-3 min-[375px]:grid-cols-4 sm:grid-cols-5 gap-2 sm:gap-3">
          {SERVICE_TILES.map((tile, idx) => (
            <motion.button
              key={tile.id}
              type="button"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                duration: 0.22,
                delay: Math.min(idx * 0.015, 0.2),
                ease: [0.16, 1, 0.3, 1],
              }}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.93 }}
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                e.currentTarget.style.setProperty('--px', `${e.clientX - rect.left}px`);
                e.currentTarget.style.setProperty('--py', `${e.clientY - rect.top}px`);
              }}
              onClick={() => onSelectTile(tile)}
              data-burst="true"
              className="group togic-tile rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200/90 dark:border-slate-800 hover:border-[#7C2AE8]/70 dark:hover:border-cyan-400/60 hover:shadow-md hover:shadow-[#7C2AE8]/10 dark:hover:shadow-cyan-500/10 p-2 sm:p-3 flex flex-col items-center justify-center text-center gap-1.5 sm:gap-2 aspect-square min-h-[82px] cursor-pointer"
            >
              <div
                className={`relative z-10 w-10 h-10 sm:w-11 sm:h-11 rounded-xl border flex items-center justify-center transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110 group-hover:-rotate-6 group-active:scale-95 ${tile.tint} ${tile.iconColor}`}
              >
                <TileIcon id={tile.id} className="w-5 h-5" />
              </div>
              <span className="relative z-10 text-[11px] sm:text-xs font-semibold text-slate-800 dark:text-slate-100 leading-tight line-clamp-2 transition-colors group-hover:text-[#7C2AE8] dark:group-hover:text-cyan-200">
                {tile.label}
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1.5 inset-x-5 h-0.5 rounded-full bg-gradient-to-r from-[#7C2AE8] to-[#00A8E8] scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-100 transition-all duration-200"
              />
            </motion.button>
          ))}
        </div>
      </section>

      {/* Compact Bottom Strip: 3 Quick Actions + Max 2 Recent Orders */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Three Compact Quick Actions */}
        <div className="lg:col-span-5 grid grid-cols-3 gap-2">
          <button
            onClick={() => onQuickRequestService()}
            data-burst="true"
            className="group btn-sheen rounded-2xl bg-[#7C2AE8] hover:bg-[#6D28D9] text-white p-2.5 sm:p-3 flex flex-col items-center justify-center text-center gap-1.5 min-h-[68px] shadow-sm shadow-violet-700/25 hover:shadow-md hover:shadow-violet-600/35 hover:-translate-y-0.5 cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:rotate-6" />
            <span className="text-[11px] sm:text-xs font-semibold leading-tight">
              Request Quotation
            </span>
          </button>

          <button
            onClick={() => onNavigate('track-order')}
            data-burst="true"
            className="group btn-sheen rounded-2xl bg-[#080514] dark:bg-slate-800/90 dark:border dark:border-slate-700 hover:border-cyan-400/60 hover:bg-[#140B33] dark:hover:bg-slate-800 text-white p-2.5 sm:p-3 flex flex-col items-center justify-center text-center gap-1.5 min-h-[68px] hover:-translate-y-0.5 cursor-pointer"
          >
            <Search className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-300 transition-transform duration-200 group-hover:scale-110 group-hover:rotate-12" />
            <span className="text-[11px] sm:text-xs font-semibold leading-tight">
              Track Order
            </span>
          </button>

          <button
            onClick={() => onNavigate('contact')}
            data-burst="true"
            className="group btn-sheen rounded-2xl bg-white dark:bg-[#110B24] hover:bg-slate-50 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-400/60 text-slate-900 dark:text-slate-100 p-2.5 sm:p-3 flex flex-col items-center justify-center text-center gap-1.5 min-h-[68px] hover:-translate-y-0.5 cursor-pointer"
          >
            <PhoneCall className="w-4 h-4 sm:w-5 sm:h-5 text-[#0284C7] dark:text-sky-400 togic-bell-swing" />
            <span className="text-[11px] sm:text-xs font-semibold leading-tight">
              Contact Support
            </span>
          </button>
        </div>

        {/* Compact Recent Orders (Max 2) */}
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 flex flex-col justify-center">
          <div className="flex items-center justify-between gap-2 pb-1.5">
            <div className="flex items-center gap-1.5">
              <ClipboardList className="w-4 h-4 text-[#7C2AE8] dark:text-violet-400" />
              <h2 className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                Recent Orders
              </h2>
            </div>
            <button
              onClick={() => onNavigate('orders')}
              className="group inline-flex items-center gap-0.5 text-xs font-semibold text-[#7C2AE8] dark:text-violet-400 hover:underline cursor-pointer"
            >
              <span>View All</span>
              <ChevronRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
            </button>
          </div>

          {twoRecentOrders.length === 0 ? (
            <div className="py-1.5 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>No recent orders under your account yet.</span>
              <button
                onClick={() => onNavigate('services')}
                className="group inline-flex items-center gap-0.5 font-semibold text-[#0284C7] dark:text-sky-400 hover:underline whitespace-nowrap cursor-pointer"
              >
                <span>Browse All</span>
                <ChevronRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {twoRecentOrders.map((ord) => (
                <button
                  key={ord.id}
                  onClick={() => onNavigate('orders')}
                  className="group w-full py-1.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 rounded-lg px-1.5 cursor-pointer"
                >
                  <div className="min-w-0 transition-transform duration-150 group-hover:translate-x-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-slate-900 dark:text-slate-100">
                        {ord.orderRef}
                      </span>
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                        {ord.serviceName ||
                          (ord.items && ord.items[0]?.name) ||
                          'Order'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                      {ord.totalAmount > 0 ? formatUGX(ord.totalAmount) : 'Quote'}
                    </span>
                    <StatusLabel status={ord.status} />
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 hidden sm:inline" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
