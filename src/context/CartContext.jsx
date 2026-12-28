import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';

const STORAGE_KEY = 'kora_cart_v1';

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

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadInitialCart);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // Persist cart items to localStorage whenever they change.
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota or privacy-mode errors gracefully.
    }
  }, [items]);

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

  const clearCart = useCallback(() => {
    setItems([]);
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

  const value = useMemo(
    () => ({
      items,
      itemCount,
      subtotal,
      isCartOpen,
      isCheckoutOpen,
      addToCart,
      removeFromCart,
      updateQuantity,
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
      isCartOpen,
      isCheckoutOpen,
      addToCart,
      removeFromCart,
      updateQuantity,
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
