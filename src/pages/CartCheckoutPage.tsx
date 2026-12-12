import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { createProductOrder, updateCustomerProfile } from '../services/firestoreService';
import { CartItem, OrderRecord, UserProfile } from '../types';
import { formatUGX } from '../utils/formatters';

interface CartCheckoutPageProps {
  cart: CartItem[];
  userId?: string;
  userEmail?: string | null;
  userProfile: UserProfile | null;
  signingIn: boolean;
  onSignIn: () => Promise<void>;
  onUpdateQty: (productId: string, qty: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onBackToCatalog: () => void;
  onOrderCreated: (order: OrderRecord) => void;
  onRefreshProfile: () => Promise<void>;
}

export const CartCheckoutPage: React.FC<CartCheckoutPageProps> = ({
  cart,
  userId,
  userEmail,
  userProfile,
  signingIn,
  onSignIn,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onBackToCatalog,
  onOrderCreated,
  onRefreshProfile,
}) => {
  const [fullName, setFullName] = useState(userProfile?.fullName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [location, setLocation] = useState(userProfile?.defaultLocation || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedOrder, setSubmittedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (userProfile) {
      setFullName((prev) => prev || userProfile.fullName || '');
      setPhone((prev) => prev || userProfile.phone || '');
      setLocation((prev) => prev || userProfile.defaultLocation || '');
    }
  }, [userProfile]);

  const totalAmount = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!userId) {
      setError('Please sign in first to submit and track your order.');
      return;
    }
    if (cart.length === 0) {
      setError('Your cart is empty.');
      return;
    }
    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 9) {
      setError('Please enter a valid Uganda phone number (e.g., 0704430743).');
      return;
    }
    if (location.trim().length < 2) {
      setError('Please enter your delivery location.');
      return;
    }

    setSubmitting(true);
    try {
      const savedLocs = Array.from(
        new Set([...(userProfile?.savedLocations || []), location.trim()])
      ).slice(0, 10);
      await updateCustomerProfile(
        userId,
        {
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: userEmail || userProfile?.email,
          defaultLocation: location.trim(),
          savedLocations: savedLocs,
        },
        !userProfile
      );
      await onRefreshProfile();

      const created = await createProductOrder({
        customerId: userId,
        customerName: fullName.trim(),
        customerPhone: phone.trim(),
        customerEmail: userEmail || userProfile?.email,
        location: location.trim(),
        cartItems: cart,
      });

      onClearCart();
      setSubmittedOrder(created);
      onOrderCreated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedOrder) {
    return (
      <div className="max-w-xl mx-auto rounded-3xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">Order Submitted</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Your order reference is{' '}
          <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{submittedOrder.orderRef}</span>.
          Our team will review and confirm stock availability shortly.
        </p>
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 text-left text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Order Total</span>
            <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {formatUGX(submittedOrder.totalAmount)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Order Status</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100">{submittedOrder.status}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Payment Status</span>
            <span className="font-semibold text-amber-700 dark:text-amber-300">{submittedOrder.paymentStatus}</span>
          </div>
        </div>
        <button
          onClick={onBackToCatalog}
          className="w-full py-3 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] text-white text-sm font-semibold cursor-pointer"
        >
          Continue Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <button
          onClick={onBackToCatalog}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Catalogue</span>
        </button>
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">Shopping Cart</h1>
      </div>

      {cart.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-10 text-center space-y-4">
          <ShoppingCart className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Your cart is empty</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Browse phones, laptops, car batteries, solar inverters, and fire extinguishers.
            </p>
          </div>
          <button
            onClick={onBackToCatalog}
            className="px-5 py-2.5 rounded-xl bg-[#7C2AE8] text-white text-sm font-semibold cursor-pointer"
          >
            Browse Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Cart Items */}
          <div className="lg:col-span-3 space-y-3">
            {cart.map((item) => (
              <div
                key={item.productId}
                className="togic-card rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {item.categoryName} · {item.sku}
                  </div>
                  <h3 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">{item.name}</h3>
                  <div className="font-mono text-xs font-semibold text-[#7C2AE8] dark:text-violet-400 tabular-nums">
                    {formatUGX(item.unitPrice)} each · Max available: {item.maxStock}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onUpdateQty(item.productId, item.quantity - 1)}
                      className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100 cursor-pointer"
                      aria-label="Decrease"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <motion.span
                      key={item.quantity}
                      initial={{ scale: 1.3 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 520, damping: 22 }}
                      className="w-8 text-center font-mono text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums"
                    >
                      {item.quantity}
                    </motion.span>
                    <button
                      disabled={item.quantity >= item.maxStock}
                      onClick={() => onUpdateQty(item.productId, item.quantity + 1)}
                      className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100 disabled:opacity-40 cursor-pointer"
                      aria-label="Increase"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="font-mono font-bold text-sm text-slate-900 dark:text-slate-100 tabular-nums min-w-[100px] text-right">
                    {formatUGX(item.unitPrice * item.quantity)}
                  </div>
                  <button
                    onClick={() => onRemoveItem(item.productId)}
                    className="p-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Delivery & Submit */}
          <form
            onSubmit={handleSubmitOrder}
            className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-5 space-y-4 self-start"
          >
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">Delivery Details</h2>

            {!userId && (
              <div className="rounded-xl bg-[#F3E8FF] dark:bg-violet-950/50 border border-[#7C2AE8]/30 dark:border-violet-700/50 p-3 space-y-2">
                <p className="text-xs text-slate-800 dark:text-slate-200 font-medium">
                  Sign in with Google to submit your order and track delivery status in real time.
                </p>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void onSignIn()}
                  className="w-full py-2.5 rounded-xl bg-[#080514] dark:bg-[#7C2AE8] text-white text-xs font-semibold cursor-pointer"
                >
                  {signingIn ? 'Signing in...' : 'Sign In with Google'}
                </button>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Daniel Kawooya"
                  className="w-full h-11 px-3 rounded-xl bg-white dark:bg-slate-950/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#7C2AE8]"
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
                  placeholder="e.g. 0704430743"
                  className="w-full h-11 px-3 rounded-xl bg-white dark:bg-slate-950/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#7C2AE8]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Delivery Location / Address
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Ntinda, Kampala — Plot 14"
                  className="w-full h-11 px-3 rounded-xl bg-white dark:bg-slate-950/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#7C2AE8]"
                />
                {userProfile?.savedLocations && userProfile.savedLocations.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {userProfile.savedLocations.slice(0, 3).map((loc, idx) => (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => setLocation(loc)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        {loc}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-sm">
              <div className="flex justify-between font-bold text-slate-900 dark:text-slate-100">
                <span>Order Total</span>
                <span className="font-mono text-[#7C2AE8] dark:text-violet-400 tabular-nums">{formatUGX(totalAmount)}</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Payment can be completed via Cash, MTN Mobile Money, Airtel Money, or Bank Transfer after submission.
              </p>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 p-3 text-xs text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !userId}
              data-burst="true"
              className="btn-sheen w-full py-3 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-semibold cursor-pointer min-h-[48px]"
            >
              {submitting ? 'Submitting Order...' : 'Submit Product Order'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
