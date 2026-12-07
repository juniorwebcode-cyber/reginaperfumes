import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { INITIAL_PRODUCTS, INITIAL_SETTINGS } from '../data/initialData.ts';
import {
  auth,
  fetchPublicProductsFromFirestore,
  fetchSettingsFromFirestore,
  signOutFirebase,
} from '../lib/firebase.ts';
import { getBottleUrlForSize, getPriceForSize } from '../lib/utils.ts';
import type {
  BottleSize,
  CartItem,
  Coupon,
  Order,
  Product,
  SiteSettings,
} from '../types/index.ts';

export type AppView =
  | 'home'
  | 'catalog'
  | 'product'
  | 'about'
  | 'contact'
  | 'policy'
  | 'admin';

interface StoreContextValue {
  view: AppView;
  selectedProductId: string | null;
  navigate: (view: AppView, productId?: string) => void;
  products: Product[];
  settings: SiteSettings;
  loadingStore: boolean;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isCheckoutOpen: boolean;
  setIsCheckoutOpen: (open: boolean) => void;
  addToCart: (product: Product, size: BottleSize, quantity?: number) => void;
  updateCartQuantity: (productId: string, size: BottleSize, quantity: number) => void;
  removeFromCart: (productId: string, size: BottleSize) => void;
  clearCart: () => void;
  refreshPublicStore: () => Promise<void>;
  // Admin Session (in-memory Bearer token only)
  adminToken: string | null;
  adminEmail: string | null;
  firebaseUser: User | null;
  authReady: boolean;
  setAdminSession: (token: string | null, email: string | null) => void;
  logoutAdmin: () => Promise<void>;
  adminProducts: Product[];
  adminOrders: Order[];
  adminCoupons: Coupon[];
  refreshAdminData: (overrideToken?: string) => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'regina_perfumes_cart_v1';

function parseRouteFromLocation(): { view: AppView; productId: string | null } {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  if (pathname === '/admin') return { view: 'admin', productId: null };
  if (pathname === '/produtos') return { view: 'catalog', productId: null };
  if (pathname === '/sobre') return { view: 'about', productId: null };
  if (pathname === '/contato') return { view: 'contact', productId: null };
  if (pathname === '/politicas') return { view: 'policy', productId: null };
  if (pathname.startsWith('/produto/')) {
    const id = decodeURIComponent(pathname.slice('/produto/'.length));
    return { view: 'product', productId: id || null };
  }
  return { view: 'home', productId: null };
}

function pathForView(view: AppView, productId?: string): string {
  if (view === 'admin') return '/admin';
  if (view === 'catalog') return '/produtos';
  if (view === 'about') return '/sobre';
  if (view === 'contact') return '/contato';
  if (view === 'policy') return '/politicas';
  if (view === 'product' && productId) return `/produto/${encodeURIComponent(productId)}`;
  return '/';
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const initialRoute = parseRouteFromLocation();
  const [view, setView] = useState<AppView>(initialRoute.view);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    initialRoute.productId
  );

  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [settings, setSettings] = useState<SiteSettings>(INITIAL_SETTINGS);
  const [loadingStore, setLoadingStore] = useState<boolean>(true);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as CartItem[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [adminProducts, setAdminProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [adminCoupons, setAdminCoupons] = useState<Coupon[]>([]);

  useEffect(() => {
    const onPopState = () => {
      const next = parseRouteFromLocation();
      setView(next.view);
      setSelectedProductId(next.productId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextView: AppView, productId?: string) => {
    const nextPath = pathForView(nextView, productId);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setView(nextView);
    setSelectedProductId(productId || null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshPublicStore = useCallback(async () => {
    try {
      const resp = await fetch('/api/store');
      if (resp.ok) {
        const data = (await resp.json()) as {
          products?: Product[];
          settings?: SiteSettings;
        };
        if (Array.isArray(data.products) && data.products.length > 0) {
          setProducts(data.products);
        }
        if (data.settings) {
          setSettings(data.settings);
        }
      } else {
        const [fsProducts, fsSettings] = await Promise.all([
          fetchPublicProductsFromFirestore(),
          fetchSettingsFromFirestore(),
        ]);
        if (fsProducts && fsProducts.length > 0) setProducts(fsProducts);
        if (fsSettings) setSettings(fsSettings);
      }
    } catch {
      const [fsProducts, fsSettings] = await Promise.all([
        fetchPublicProductsFromFirestore(),
        fetchSettingsFromFirestore(),
      ]);
      if (fsProducts && fsProducts.length > 0) setProducts(fsProducts);
      if (fsSettings) setSettings(fsSettings);
    } finally {
      setLoadingStore(false);
    }
  }, []);

  useEffect(() => {
    void refreshPublicStore();
  }, [refreshPublicStore]);

  const setAdminSession = useCallback((token: string | null, email: string | null) => {
    setAdminToken(token);
    setAdminEmail(email);
  }, []);

  const refreshAdminData = useCallback(
    async (overrideToken?: string) => {
      const tokenToUse = overrideToken ?? adminToken;
      if (!tokenToUse) return;
      const resp = await fetch('/api/admin/data', {
        headers: {
          Authorization: `Bearer ${tokenToUse}`,
        },
      });
      if (!resp.ok) {
        if (resp.status === 401) {
          setAdminToken(null);
          setAdminEmail(null);
        }
        return;
      }
      const data = (await resp.json()) as {
        products: Product[];
        orders: Order[];
        coupons: Coupon[];
        settings: SiteSettings;
      };
      setAdminProducts(data.products);
      setAdminOrders(data.orders);
      setAdminCoupons(data.coupons);
      setSettings(data.settings);
      setProducts(data.products.filter((p) => p.active));
    },
    [adminToken]
  );

  const logoutAdmin = useCallback(async () => {
    setAdminToken(null);
    setAdminEmail(null);
    if (auth.currentUser) {
      await signOutFirebase();
    }
  }, []);

  const addToCart = useCallback(
    (product: Product, size: BottleSize, quantity = 1) => {
      const unitPrice = getPriceForSize(product, size);
      const bottleUrl = getBottleUrlForSize(product, size, settings);
      setCart((prev) => {
        const idx = prev.findIndex(
          (item) => item.productId === product.id && item.size === size
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            quantity: Math.min(50, next[idx].quantity + quantity),
            unitPrice,
            bottleUrl,
          };
          return next;
        }
        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            category: product.category,
            size,
            unitPrice,
            quantity,
            bottleUrl,
          },
        ];
      });
      setIsCartOpen(true);
    },
    [settings]
  );

  const updateCartQuantity = useCallback(
    (productId: string, size: BottleSize, quantity: number) => {
      if (quantity <= 0) {
        setCart((prev) =>
          prev.filter((i) => !(i.productId === productId && i.size === size))
        );
        return;
      }
      setCart((prev) =>
        prev.map((i) =>
          i.productId === productId && i.size === size
            ? { ...i, quantity: Math.min(50, quantity) }
            : i
        )
      );
    },
    []
  );

  const removeFromCart = useCallback((productId: string, size: BottleSize) => {
    setCart((prev) =>
      prev.filter((i) => !(i.productId === productId && i.size === size))
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = Number(
    cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0).toFixed(2)
  );

  return (
    <StoreContext.Provider
      value={{
        view,
        selectedProductId,
        navigate,
        products,
        settings,
        loadingStore,
        cart,
        cartCount,
        cartSubtotal,
        isCartOpen,
        setIsCartOpen,
        isCheckoutOpen,
        setIsCheckoutOpen,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        refreshPublicStore,
        adminToken,
        adminEmail,
        firebaseUser,
        authReady,
        setAdminSession,
        logoutAdmin,
        adminProducts,
        adminOrders,
        adminCoupons,
        refreshAdminData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
