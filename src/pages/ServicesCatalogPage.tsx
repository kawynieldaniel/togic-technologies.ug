import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Package, Search, ShoppingBag, Wrench, X } from 'lucide-react';
import { motion } from 'motion/react';
import { CatalogVisual } from '../components/CommonUI';
import { Category, ProductItem, ServiceItem } from '../types';
import { formatUGX } from '../utils/formatters';
import {
  matchesTileProduct,
  matchesTileService,
  SERVICE_TILES,
} from '../utils/serviceTiles';

interface ServicesCatalogPageProps {
  categories: Category[];
  services: ServiceItem[];
  products: ProductItem[];
  selectedCategoryId: string;
  selectedTileId: string | null;
  onSelectCategory: (categoryId: string) => void;
  onClearTile: () => void;
  onOpenService: (service: ServiceItem) => void;
  onOpenProduct: (product: ProductItem) => void;
  onAddToCart: (product: ProductItem) => void;
  onQuickRequestService: (service: ServiceItem) => void;
}

export const ServicesCatalogPage: React.FC<ServicesCatalogPageProps> = ({
  categories,
  services,
  products,
  selectedCategoryId,
  selectedTileId,
  onSelectCategory,
  onClearTile,
  onOpenService,
  onOpenProduct,
  onAddToCart,
  onQuickRequestService,
}) => {
  const [tab, setTab] = useState<'all' | 'services' | 'products'>('all');
  const [search, setSearch] = useState('');
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const handleAddClick = (prod: ProductItem) => {
    onAddToCart(prod);
    setJustAddedId(prod.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === prod.id ? null : curr));
    }, 1100);
  };

  const activeTile = useMemo(
    () => SERVICE_TILES.find((t) => t.id === selectedTileId) || null,
    [selectedTileId]
  );

  const filteredServices = useMemo(() => {
    if (tab === 'products') return [];
    return services.filter((s) => {
      if (activeTile && !matchesTileService(activeTile, s)) return false;
      const catMatch =
        activeTile || selectedCategoryId === 'all' || s.categoryId === selectedCategoryId;
      const q = search.trim().toLowerCase();
      const qMatch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.categoryName.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [services, tab, activeTile, selectedCategoryId, search]);

  const filteredProducts = useMemo(() => {
    if (tab === 'services') return [];
    return products.filter((p) => {
      if (activeTile && !matchesTileProduct(activeTile, p)) return false;
      const catMatch =
        activeTile || selectedCategoryId === 'all' || p.categoryId === selectedCategoryId;
      const q = search.trim().toLowerCase();
      const qMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [products, tab, activeTile, selectedCategoryId, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          {activeTile ? (
            <div className="flex items-center gap-2.5">
              <button
                onClick={onClearTile}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>All</span>
              </button>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
                {activeTile.label}
              </h1>
            </div>
          ) : (
            <>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
                Services & Product Catalogue
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                Select any service or product for full specifications, pricing, or quotation booking.
              </p>
            </>
          )}
        </div>

        {/* Segmented Type Filter with Sliding Thumb */}
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 self-start">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'services', label: 'Services' },
              { id: 'products', label: 'Products' },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`relative px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  active
                    ? 'text-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="catalog-type-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-white dark:bg-slate-900 shadow-sm"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search & Category Filter Row */}
      <div className="flex flex-col md:flex-row gap-3 min-w-0">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search services, products and repairs..."
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#7C2AE8]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full min-w-0 pb-1">
          {activeTile && (
            <button
              onClick={onClearTile}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#7C2AE8] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <span>Topic: {activeTile.label}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={() => {
              onClearTile();
              onSelectCategory('all');
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer min-h-[40px] ${
              !activeTile && selectedCategoryId === 'all'
                ? 'bg-[#080514] dark:bg-[#7C2AE8] text-white'
                : 'bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            All Categories
          </button>
          {categories
            .filter((c) => c.active)
            .map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  onClearTile();
                  onSelectCategory(cat.id);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer min-h-[40px] ${
                  !activeTile && selectedCategoryId === cat.id
                    ? 'bg-[#7C2AE8] text-white'
                    : 'bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {cat.name}
              </button>
            ))}
        </div>
      </div>

      {/* Products Section */}
      {filteredProducts.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#7C2AE8] dark:text-violet-400" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Products ({filteredProducts.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProducts.map((prod) => (
              <div
                key={prod.id}
                className="group togic-card rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col justify-between"
              >
                <button onClick={() => onOpenProduct(prod)} className="text-left cursor-pointer">
                  <CatalogVisual
                    imageUrl={prod.imageUrl}
                    title={prod.name}
                    categoryName={prod.categoryName}
                    type="product"
                    className="h-36"
                  />
                  <div className="p-4 space-y-1.5">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {prod.categoryName} · {prod.sku} ·{' '}
                      {prod.available && prod.stockQty > 0
                        ? `${prod.stockQty} available`
                        : 'Out of stock'}
                    </div>
                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">{prod.name}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{prod.description}</p>
                  </div>
                </button>
                <div className="px-4 pb-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="font-mono font-bold text-sm text-[#7C2AE8] dark:text-violet-400 tabular-nums">
                    {formatUGX(prod.sellingPrice)}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onOpenProduct(prod)}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      Details
                    </button>
                    <button
                      disabled={!prod.available || prod.stockQty <= 0}
                      onClick={() => handleAddClick(prod)}
                      data-burst="true"
                      className={`btn-sheen inline-flex items-center gap-1.5 px-3 py-2 rounded-xl disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer ${
                        justAddedId === prod.id
                          ? 'bg-emerald-600 hover:bg-emerald-600'
                          : 'bg-[#7C2AE8] hover:bg-[#6D28D9]'
                      }`}
                    >
                      {justAddedId === prod.id ? (
                        <motion.span
                          initial={{ scale: 0.5, rotate: -20 }}
                          animate={{ scale: 1, rotate: 0 }}
                          transition={{ type: 'spring', stiffness: 520, damping: 20 }}
                          className="inline-flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Added</span>
                        </motion.span>
                      ) : (
                        <>
                          <Package className="w-3.5 h-3.5" />
                          <span>Add</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Services Section */}
      {filteredServices.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-[#00A8E8]" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Professional Services ({filteredServices.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredServices.map((srv) => (
              <div
                key={srv.id}
                className="group togic-card rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col justify-between"
              >
                <button onClick={() => onOpenService(srv)} className="text-left cursor-pointer">
                  <CatalogVisual
                    imageUrl={srv.imageUrl}
                    title={srv.name}
                    categoryName={srv.categoryName}
                    type="service"
                    className="h-36"
                  />
                  <div className="p-4 space-y-1.5">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {srv.categoryName} · {srv.available ? 'Available' : 'Currently Unavailable'}
                    </div>
                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">{srv.name}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{srv.description}</p>
                  </div>
                </button>
                <div className="px-4 pb-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {srv.pricingMode === 'quotation_only'
                      ? 'Quotation Required'
                      : `${srv.pricingMode === 'starting_from' ? 'From ' : ''}${formatUGX(srv.basePrice)}`}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onOpenService(srv)}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      Details
                    </button>
                    <button
                      disabled={!srv.available}
                      onClick={() => onQuickRequestService(srv)}
                      data-burst="true"
                      className="btn-sheen px-3 py-2 rounded-xl bg-[#080514] dark:bg-[#7C2AE8] hover:bg-[#7C2AE8] dark:hover:bg-[#6D28D9] disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Request Quote
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {filteredServices.length === 0 && filteredProducts.length === 0 && (
        <div className="rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">No offerings matched your filter</p>
          <button
            onClick={() => {
              onClearTile();
              onSelectCategory('all');
              setSearch('');
            }}
            className="px-4 py-2 rounded-xl bg-[#7C2AE8] text-white text-xs font-semibold cursor-pointer"
          >
            Show All Services & Products
          </button>
        </div>
      )}
    </div>
  );
};
