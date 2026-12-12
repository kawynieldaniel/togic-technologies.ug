import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  MessageCircle,
  Minus,
  PhoneCall,
  Plus,
  ShoppingCart,
  Wrench,
} from 'lucide-react';
import { motion } from 'motion/react';
import { CatalogVisual } from '../components/CommonUI';
import { BusinessSettings, ProductItem, ServiceItem } from '../types';
import { formatUGX, toWhatsAppLink } from '../utils/formatters';

interface ItemDetailPageProps {
  mode: 'service' | 'product';
  service?: ServiceItem;
  product?: ProductItem;
  settings: BusinessSettings;
  onBack: () => void;
  onAddToCart: (product: ProductItem, qty: number) => void;
  onBuyNow: (product: ProductItem, qty: number) => void;
  onRequestQuotation: (service: ServiceItem) => void;
  onContactSupport: () => void;
}

export const ItemDetailPage: React.FC<ItemDetailPageProps> = ({
  mode,
  service,
  product,
  settings,
  onBack,
  onAddToCart,
  onBuyNow,
  onRequestQuotation,
  onContactSupport,
}) => {
  const [qty, setQty] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const handleAddProduct = (prod: ProductItem, amount: number) => {
    onAddToCart(prod, amount);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1200);
  };

  if (mode === 'service' && service) {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <button
          onClick={onBack}
          className="group inline-flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-1" />
          <span>Back to Services</span>
        </button>

        <div className="rounded-3xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 overflow-hidden grid grid-cols-1 md:grid-cols-2">
          <CatalogVisual
            imageUrl={service.imageUrl}
            title={service.name}
            categoryName={service.categoryName}
            type="service"
            className="h-64 md:h-full min-h-[260px]"
          />
          <div className="p-6 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {service.categoryName} · {service.available ? 'Available for Booking' : 'Unavailable'}
              </div>
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">{service.name}</h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{service.description}</p>

              <div className="pt-2 flex flex-wrap items-center gap-4 text-sm">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Pricing</div>
                  <div className="font-mono font-bold text-[#7C2AE8] dark:text-violet-400 tabular-nums">
                    {service.pricingMode === 'quotation_only'
                      ? 'Custom Quotation'
                      : `${service.pricingMode === 'starting_from' ? 'Starting from ' : ''}${formatUGX(service.basePrice)}`}
                  </div>
                </div>
                {service.estimatedDuration && (
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Estimated Duration</div>
                    <div className="font-semibold text-slate-800 dark:text-slate-200">{service.estimatedDuration}</div>
                  </div>
                )}
              </div>

              {service.specifications && service.specifications.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Specifications & Scope</div>
                  <ul className="space-y-1.5">
                    {service.specifications.map((spec, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                        <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{spec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="space-y-2.5 pt-2">
              <button
                disabled={!service.available}
                onClick={() => onRequestQuotation(service)}
                data-burst="true"
                className="group btn-sheen w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-semibold cursor-pointer min-h-[48px]"
              >
                <Wrench className="w-4 h-4 transition-transform duration-150 group-hover:-rotate-12" />
                <span>Request Quotation / Book Service</span>
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={toWhatsAppLink(
                    settings.phones[0],
                    `Hello TOGIC TECHNOLOGIES, I want to enquire about ${service.name}.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-burst="true"
                  className="btn-sheen inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold min-h-[44px]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp Inquiry</span>
                </a>
                <button
                  onClick={onContactSupport}
                  className="group inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold min-h-[44px] cursor-pointer"
                >
                  <PhoneCall className="w-4 h-4 text-[#7C2AE8] dark:text-violet-400 togic-bell-swing" />
                  <span>Contact Support</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'product' && product) {
    const inStock = product.available && product.stockQty > 0;
    const clampedQty = Math.min(Math.max(1, qty), Math.max(1, product.stockQty));

    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <button
          onClick={onBack}
          className="group inline-flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-1" />
          <span>Back to Catalogue</span>
        </button>

        <div className="rounded-3xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 overflow-hidden grid grid-cols-1 md:grid-cols-2">
          <CatalogVisual
            imageUrl={product.imageUrl}
            title={product.name}
            categoryName={product.categoryName}
            type="product"
            className="h-64 md:h-full min-h-[260px]"
          />
          <div className="p-6 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {product.categoryName} · SKU {product.sku} ·{' '}
                {inStock ? `${product.stockQty} units in stock` : 'Out of Stock'}
              </div>
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">{product.name}</h1>
              <div className="font-mono text-2xl font-bold text-[#7C2AE8] dark:text-violet-400 tabular-nums">
                {formatUGX(product.sellingPrice)}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{product.description}</p>

              {product.specifications && product.specifications.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Key Specifications</div>
                  <ul className="space-y-1.5">
                    {product.specifications.map((spec, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                        <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{spec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="space-y-3 pt-2">
              {inStock && (
                <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 pl-2">Select Quantity</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="w-9 h-9 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100 cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <motion.span
                      key={clampedQty}
                      initial={{ scale: 1.3 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 520, damping: 22 }}
                      className="w-8 text-center font-mono font-bold text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                    >
                      {clampedQty}
                    </motion.span>
                    <button
                      onClick={() => setQty((q) => Math.min(product.stockQty, q + 1))}
                      className="w-9 h-9 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100 cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  disabled={!inStock}
                  onClick={() => onBuyNow(product, clampedQty)}
                  data-burst="true"
                  className="btn-sheen inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#080514] dark:bg-slate-800 dark:border dark:border-slate-700 hover:bg-black dark:hover:bg-slate-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-semibold cursor-pointer min-h-[48px]"
                >
                  <span>Order Now</span>
                </button>
                <button
                  disabled={!inStock}
                  onClick={() => handleAddProduct(product, clampedQty)}
                  data-burst="true"
                  className={`btn-sheen inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-semibold cursor-pointer min-h-[48px] ${
                    addedFeedback
                      ? 'bg-emerald-600 hover:bg-emerald-600'
                      : 'bg-[#7C2AE8] hover:bg-[#6D28D9]'
                  }`}
                >
                  {addedFeedback ? (
                    <motion.span
                      initial={{ scale: 0.6 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                      className="inline-flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>Added to Cart</span>
                    </motion.span>
                  ) : (
                    <>
                      <ShoppingCart className="w-4 h-4" />
                      <span>Add to Cart</span>
                    </>
                  )}
                </button>
              </div>

              <button
                onClick={onContactSupport}
                className="group w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer min-h-[44px]"
              >
                <PhoneCall className="w-4 h-4 text-[#7C2AE8] dark:text-violet-400 togic-bell-swing" />
                <span>Contact Support About This Product</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
