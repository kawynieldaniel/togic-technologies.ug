import React, { useCallback, useEffect, useRef, useState } from 'react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { OfflineIndicator } from './components/CommonUI';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InteractiveFeedbackLayer } from './components/InteractiveFeedbackLayer';
import { NavigationShell } from './components/NavigationShell';
import { SplashScreen } from './components/SplashScreen';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ThemeProvider } from './hooks/useTheme';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CartCheckoutPage } from './pages/CartCheckoutPage';
import { ContactSupportPage } from './pages/ContactSupportPage';
import { EmployeeDashboardPage } from './pages/EmployeeDashboardPage';
import { GuestTrackOrderPage } from './pages/GuestTrackOrderPage';
import { HomeDashboard } from './pages/HomeDashboard';
import { ItemDetailPage } from './pages/ItemDetailPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { OrdersPage } from './pages/OrdersPage';
import { ServiceRequestPage } from './pages/ServiceRequestPage';
import { ServicesCatalogPage } from './pages/ServicesCatalogPage';
import { db } from './services/firebase';
import {
  fetchBusinessSettings,
  fetchCatalogData,
  fetchCustomerOrders,
  fetchCustomerPayments,
  fetchCustomerQuotations,
} from './services/firestoreService';
import {
  DEFAULT_BUSINESS_SETTINGS,
  DEFAULT_CATEGORIES,
  DEFAULT_PRODUCTS,
  DEFAULT_SERVICES,
} from './services/seedData';
import {
  AppScreen,
  BusinessSettings,
  CartItem,
  Category,
  NotificationRecord,
  OrderRecord,
  PaymentRecord,
  ProductItem,
  QuotationRecord,
  ServiceItem,
} from './types';
import { toDateObj } from './utils/formatters';

const TogicPlatform: React.FC = () => {
  const {
    firebaseUser,
    authReady,
    role,
    userProfile,
    adminRecord,
    employeeRecord,
    authError,
    signingIn,
    signInWithGoogle,
    signOut,
    refreshProfile,
  } = useAuth();

  const [showSplash, setShowSplash] = useState(true);
  const [screen, setScreen] = useState<AppScreen>('home');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const [activeService, setActiveService] = useState<ServiceItem | undefined>(undefined);
  const [activeProduct, setActiveProduct] = useState<ProductItem | undefined>(undefined);
  const [requestTargetService, setRequestTargetService] = useState<ServiceItem | undefined>(undefined);

  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_BUSINESS_SETTINGS);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [services, setServices] = useState<ServiceItem[]>(DEFAULT_SERVICES);
  const [products, setProducts] = useState<ProductItem[]>(DEFAULT_PRODUCTS);
  const [isCloudSeeded, setIsCloudSeeded] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('togic_cart_v1');
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [cartToast, setCartToast] = useState<string | null>(null);
  const cartToastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 900);
    return () => {
      clearTimeout(timer);
      if (cartToastTimerRef.current !== null) {
        window.clearTimeout(cartToastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('togic_cart_v1', JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  const loadCatalogAndSettings = useCallback(async () => {
    try {
      const [cfg, catData] = await Promise.all([
        fetchBusinessSettings(),
        fetchCatalogData(),
      ]);
      setSettings(cfg);
      setCategories(catData.categories);
      setServices(catData.services);
      setProducts(catData.products);
      setIsCloudSeeded(catData.isCloudSeeded);
    } catch (err) {
      console.warn('Unable to refresh catalog from cloud right now:', err);
    }
  }, []);

  const loadCustomerRecords = useCallback(async () => {
    if (!firebaseUser) {
      setOrders([]);
      setQuotations([]);
      setPayments([]);
      return;
    }
    try {
      const [ords, quots, pays] = await Promise.all([
        fetchCustomerOrders(firebaseUser.uid),
        fetchCustomerQuotations(firebaseUser.uid),
        fetchCustomerPayments(firebaseUser.uid),
      ]);
      ords.sort((a, b) => toDateObj(b.createdAt).getTime() - toDateObj(a.createdAt).getTime());
      quots.sort((a, b) => toDateObj(b.createdAt).getTime() - toDateObj(a.createdAt).getTime());
      pays.sort((a, b) => toDateObj(b.createdAt).getTime() - toDateObj(a.createdAt).getTime());
      setOrders(ords);
      setQuotations(quots);
      setPayments(pays);
    } catch (err) {
      console.warn('Unable to refresh customer records right now:', err);
    }
  }, [firebaseUser]);

  useEffect(() => {
    void loadCatalogAndSettings();
  }, [loadCatalogAndSettings]);

  useEffect(() => {
    if (authReady) {
      void loadCustomerRecords();
    }
  }, [authReady, loadCustomerRecords]);

  useEffect(() => {
    const handleOnline = () => {
      void loadCatalogAndSettings();
      if (authReady) {
        void loadCustomerRecords();
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [authReady, loadCatalogAndSettings, loadCustomerRecords]);

  // Real-time Notifications Listener (gated on authReady + firebaseUser)
  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!authReady || !uid) {
      setNotifications([]);
      return;
    }

    const isAdm = role === 'admin' || role === 'super_admin';
    const q = isAdm
      ? query(
          collection(db, 'notifications'),
          where('recipientRole', '==', 'admin'),
          limit(40)
        )
      : query(
          collection(db, 'notifications'),
          where('recipientId', '==', uid),
          limit(40)
        );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as NotificationRecord);
        list.sort((a, b) => toDateObj(b.createdAt).getTime() - toDateObj(a.createdAt).getTime());
        setNotifications(list);
      },
      (error) => {
        console.warn('Notifications listener error:', error);
      }
    );

    return unsubscribe;
  }, [authReady, firebaseUser?.uid, role]);

  const handleAddToCart = (product: ProductItem, qty = 1) => {
    if (!product.available || product.stockQty <= 0) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        const nextQty = Math.min(product.stockQty, existing.quantity + qty);
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: nextQty, maxStock: product.stockQty } : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          sku: product.sku,
          unitPrice: 0,
          quantity: Math.min(qty, product.stockQty),
          maxStock: product.stockQty,
          categoryName: product.categoryName,
        },
      ];
    });
    setCartToast(`${product.name} added to cart.`);
    if (cartToastTimerRef.current !== null) {
      window.clearTimeout(cartToastTimerRef.current);
    }
    cartToastTimerRef.current = window.setTimeout(() => {
      setCartToast(null);
      cartToastTimerRef.current = null;
    }, 2500);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const displayName =
    userProfile?.fullName || adminRecord?.fullName || employeeRecord?.fullName || firebaseUser?.displayName || undefined;

  if (showSplash || !authReady) {
    return (
      <SplashScreen
        companyName={settings.companyName}
        motto={settings.motto}
        logoUrl={settings.logoUrl}
      />
    );
  }

  return (
    <>
      <OfflineIndicator />

      <AnimatePresence>
        {cartToast && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="fixed top-16 right-4 z-50 rounded-xl bg-[#080514] dark:bg-[#170F33] border border-violet-500/30 text-white px-4 py-2.5 text-xs font-semibold shadow-lg shadow-violet-950/30 flex items-center gap-3"
          >
            <span>{cartToast}</span>
            <button
              onClick={() => {
                setCartToast(null);
                setScreen('cart');
              }}
              className="text-cyan-300 hover:text-cyan-200 underline cursor-pointer"
            >
              View Cart
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <NavigationShell
        activeScreen={screen}
        onNavigate={(next) => {
          if (next === 'services') {
            setSelectedTileId(null);
            setSelectedCategoryId('all');
          }
          setScreen(next);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        cartCount={cartCount}
        unreadNotifications={unreadCount}
        role={role}
        settings={settings}
        userName={displayName}
      >
        {screen === 'home' && (
          <HomeDashboard
            settings={settings}
            services={services}
            products={products}
            recentOrders={orders}
            onNavigate={(next) => {
              if (next === 'services') {
                setSelectedTileId(null);
                setSelectedCategoryId('all');
              }
              setScreen(next);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectTile={(tile) => {
              setSelectedTileId(tile.id);
              setSelectedCategoryId('all');
              setScreen('services');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenService={(srv) => {
              setActiveService(srv);
              setScreen('service-detail');
            }}
            onOpenProduct={(prod) => {
              setActiveProduct(prod);
              setScreen('product-detail');
            }}
            onQuickRequestService={(srv) => {
              setRequestTargetService(srv);
              setScreen('request-service');
            }}
          />
        )}

        {screen === 'services' && (
          <ServicesCatalogPage
            categories={categories}
            services={services}
            products={products}
            selectedCategoryId={selectedCategoryId}
            selectedTileId={selectedTileId}
            onSelectCategory={setSelectedCategoryId}
            onClearTile={() => setSelectedTileId(null)}
            onOpenService={(srv) => {
              setActiveService(srv);
              setScreen('service-detail');
            }}
            onOpenProduct={(prod) => {
              setActiveProduct(prod);
              setScreen('product-detail');
            }}
            onAddToCart={(prod) => handleAddToCart(prod, 1)}
            onQuickRequestService={(srv) => {
              setRequestTargetService(srv);
              setScreen('request-service');
            }}
          />
        )}

        {screen === 'service-detail' && (
          <ItemDetailPage
            mode="service"
            service={activeService}
            settings={settings}
            onBack={() => setScreen('services')}
            onAddToCart={handleAddToCart}
            onBuyNow={(prod, qty) => {
              handleAddToCart(prod, qty);
              setScreen('cart');
            }}
            onRequestQuotation={(srv) => {
              setRequestTargetService(srv);
              setScreen('request-service');
            }}
            onContactSupport={() => setScreen('contact')}
          />
        )}

        {screen === 'product-detail' && (
          <ItemDetailPage
            mode="product"
            product={activeProduct}
            settings={settings}
            onBack={() => setScreen('services')}
            onAddToCart={handleAddToCart}
            onBuyNow={(prod, qty) => {
              handleAddToCart(prod, qty);
              setScreen('cart');
            }}
            onRequestQuotation={(srv) => {
              setRequestTargetService(srv);
              setScreen('request-service');
            }}
            onContactSupport={() => setScreen('contact')}
          />
        )}

        {screen === 'cart' && (
          <CartCheckoutPage
            cart={cart}
            userId={firebaseUser?.uid}
            userEmail={firebaseUser?.email}
            userProfile={userProfile}
            signingIn={signingIn}
            onSignIn={signInWithGoogle}
            onUpdateQty={(prodId, qty) => {
              if (qty <= 0) {
                setCart((prev) => prev.filter((i) => i.productId !== prodId));
              } else {
                setCart((prev) =>
                  prev.map((i) =>
                    i.productId === prodId
                      ? { ...i, quantity: Math.min(i.maxStock, qty) }
                      : i
                  )
                );
              }
            }}
            onRemoveItem={(prodId) =>
              setCart((prev) => prev.filter((i) => i.productId !== prodId))
            }
            onClearCart={() => setCart([])}
            onBackToCatalog={() => setScreen('services')}
            onOrderCreated={() => {
              void loadCustomerRecords();
            }}
            onRefreshProfile={refreshProfile}
          />
        )}

        {screen === 'request-service' && (
          <ServiceRequestPage
            services={services}
            initialService={requestTargetService}
            userId={firebaseUser?.uid}
            userEmail={firebaseUser?.email}
            userProfile={userProfile}
            signingIn={signingIn}
            onSignIn={signInWithGoogle}
            onBack={() => setScreen('orders')}
            onCreated={() => {
              void loadCustomerRecords();
            }}
            onRefreshProfile={refreshProfile}
          />
        )}

        {screen === 'orders' && (
          <OrdersPage
            userId={firebaseUser?.uid}
            orders={orders}
            quotations={quotations}
            payments={payments}
            settings={settings}
            signingIn={signingIn}
            onSignIn={signInWithGoogle}
            onNavigate={setScreen}
            onRefresh={loadCustomerRecords}
          />
        )}

        {screen === 'track-order' && (
          <GuestTrackOrderPage onBack={() => setScreen('home')} />
        )}

        {screen === 'notifications' && (
          <NotificationsPage
            userId={firebaseUser?.uid}
            notifications={notifications}
            signingIn={signingIn}
            onSignIn={signInWithGoogle}
            onNavigate={setScreen}
          />
        )}

        {screen === 'account' && (
          <AccountPage
            userId={firebaseUser?.uid}
            userEmail={firebaseUser?.email}
            displayName={firebaseUser?.displayName}
            role={role}
            userProfile={userProfile}
            settings={settings}
            signingIn={signingIn}
            authError={authError}
            onSignIn={signInWithGoogle}
            onSignOut={signOut}
            onRefreshProfile={refreshProfile}
            onNavigate={setScreen}
          />
        )}

        {screen === 'contact' && (
          <ContactSupportPage
            settings={settings}
            userId={firebaseUser?.uid}
            userProfile={userProfile}
            signingIn={signingIn}
            onSignIn={signInWithGoogle}
          />
        )}

        {screen === 'employee' && (
          <EmployeeDashboardPage
            userId={firebaseUser?.uid}
            employeeName={displayName || 'Staff'}
            role={role}
          />
        )}

        {screen === 'admin' && (
          <AdminDashboardPage
            userId={firebaseUser?.uid}
            actorName={displayName || 'Administrator'}
            role={role}
            categories={categories}
            services={services}
            products={products}
            settings={settings}
            isCloudSeeded={isCloudSeeded}
            onRefreshCatalog={loadCatalogAndSettings}
          />
        )}
      </NavigationShell>
    </>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ErrorBoundary>
          <AuthProvider>
            <InteractiveFeedbackLayer />
            <TogicPlatform />
          </AuthProvider>
        </ErrorBoundary>
      </ThemeProvider>
    </MotionConfig>
  );
}
