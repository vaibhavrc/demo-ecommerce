import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import {
  calculateCouponDiscount,
  DEFAULT_STORE_SETTINGS,
  fetchStoreSettings,
} from '../lib/sanityClient';

const STORAGE_KEY = 'kora_cart_v1';
const COUPON_STORAGE_KEY = 'kora_coupon_v1';

const CartContext = createContext(null);

function loadInitialCart() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadInitialCoupon() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(COUPON_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && parsed.code ? parsed : null;
  } catch {
    return null;
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadInitialCart);
  const [appliedCoupon, setAppliedCoupon] = useState(loadInitialCoupon);
  const [storeSettings, setStoreSettings] = useState(DEFAULT_STORE_SETTINGS);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // Load store-wide shipping & delivery settings from Sanity once on mount.
  useEffect(() => {
    let active = true;
    fetchStoreSettings().then((settings) => {
      if (active) setStoreSettings(settings);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist cart items to localStorage whenever they change.
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota or privacy-mode errors gracefully.
    }
  }, [items]);

  // Persist applied coupon to localStorage whenever it changes.
  useEffect(() => {
    try {
      if (appliedCoupon) {
        window.localStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify(appliedCoupon));
      } else {
        window.localStorage.removeItem(COUPON_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota or privacy-mode errors gracefully.
    }
  }, [appliedCoupon]);

  // Lock body scroll when cart drawer or checkout modal is open.
  useEffect(() => {
    if (isCartOpen || isCheckoutOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
    return undefined;
  }, [isCartOpen, isCheckoutOpen]);

  const addToCart = useCallback((product, selectedVariant, quantity = 1) => {
    if (!product || product.stockCount <= 0) return;

    const variant = selectedVariant || product.variants?.[0] || 'Default';
    const qtyToAdd = Math.max(1, Number(quantity) || 1);

    setItems((prev) => {
      const existingIndex = prev.findIndex(
        (entry) => entry.productId === product.id && entry.variant === variant
      );

      if (existingIndex >= 0) {
        const updated = [...prev];
        const existing = updated[existingIndex];
        const nextQty = Math.min(product.stockCount, existing.quantity + qtyToAdd);
        updated[existingIndex] = { ...existing, quantity: nextQty };
        return updated;
      }

      return [
        ...prev,
        {
          productId: product.id,
          slug: product.slug,
          title: product.title,
          price: product.price,
          category: product.category,
          image: product.images?.[0] || '',
          variant,
          stockCount: product.stockCount,
          quantity: Math.min(product.stockCount, qtyToAdd),
        },
      ];
    });
  }, []);

  const removeFromCart = useCallback((productId, variant) => {
    setItems((prev) =>
      prev.filter((entry) => !(entry.productId === productId && entry.variant === variant))
    );
  }, []);

  const updateQuantity = useCallback((productId, variant, nextQuantity) => {
    setItems((prev) => {
      if (nextQuantity <= 0) {
        return prev.filter(
          (entry) => !(entry.productId === productId && entry.variant === variant)
        );
      }

      return prev.map((entry) => {
        if (entry.productId !== productId || entry.variant !== variant) return entry;
        const maxStock = entry.stockCount > 0 ? entry.stockCount : nextQuantity;
        return {
          ...entry,
          quantity: Math.min(maxStock, nextQuantity),
        };
      });
    });
  }, []);

  const applyCoupon = useCallback((coupon) => {
    setAppliedCoupon(coupon);
  }, []);

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedCoupon(null);
  }, []);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const openCheckout = useCallback(() => {
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  }, []);

  const closeCheckout = useCallback(() => setIsCheckoutOpen(false), []);

  const itemCount = useMemo(
    () => items.reduce((sum, entry) => sum + entry.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, entry) => sum + entry.price * entry.quantity, 0),
    [items]
  );

  const discountAmount = useMemo(
    () => calculateCouponDiscount(appliedCoupon, subtotal),
    [appliedCoupon, subtotal]
  );

  const discountedSubtotal = useMemo(
    () => Math.max(0, subtotal - discountAmount),
    [subtotal, discountAmount]
  );

  const freeShippingThreshold = storeSettings.freeShippingThreshold;
  const flatShippingFee = storeSettings.flatShippingFee;

  const shippingFee = useMemo(() => {
    if (subtotal <= 0 || flatShippingFee <= 0) return 0;
    if (freeShippingThreshold === 0) return 0;
    return subtotal >= freeShippingThreshold ? 0 : flatShippingFee;
  }, [subtotal, freeShippingThreshold, flatShippingFee]);

  const grandTotal = useMemo(
    () => discountedSubtotal + shippingFee,
    [discountedSubtotal, shippingFee]
  );

  const remainingForFreeShipping = useMemo(() => {
    if (freeShippingThreshold <= 0 || flatShippingFee <= 0) return 0;
    return Math.max(0, freeShippingThreshold - subtotal);
  }, [freeShippingThreshold, flatShippingFee, subtotal]);

  const freeShippingProgress = useMemo(() => {
    if (freeShippingThreshold <= 0 || flatShippingFee <= 0) return 100;
    return Math.min(100, (subtotal / freeShippingThreshold) * 100);
  }, [freeShippingThreshold, flatShippingFee, subtotal]);

  const value = useMemo(
    () => ({
      items,
      itemCount,
      subtotal,
      appliedCoupon,
      discountAmount,
      discountedSubtotal,
      storeSettings,
      shippingFee,
      grandTotal,
      remainingForFreeShipping,
      freeShippingProgress,
      isCartOpen,
      isCheckoutOpen,
      addToCart,
      removeFromCart,
      updateQuantity,
      applyCoupon,
      removeCoupon,
      clearCart,
      openCart,
      closeCart,
      openCheckout,
      closeCheckout,
    }),
    [
      items,
      itemCount,
      subtotal,
      appliedCoupon,
      discountAmount,
      discountedSubtotal,
      storeSettings,
      shippingFee,
      grandTotal,
      remainingForFreeShipping,
      freeShippingProgress,
      isCartOpen,
      isCheckoutOpen,
      addToCart,
      removeFromCart,
      updateQuantity,
      applyCoupon,
      removeCoupon,
      clearCart,
      openCart,
      closeCart,
      openCheckout,
      closeCheckout,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
