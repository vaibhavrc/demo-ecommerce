import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatINR } from '../lib/formatters';

const FREE_SHIPPING_THRESHOLD = 2999;

export default function CartDrawer() {
  const {
    items,
    itemCount,
    subtotal,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeFromCart,
    openCheckout,
  } = useCart();

  useEffect(() => {
    if (!isCartOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeCart();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCartOpen, closeCart]);

  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeShippingProgress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <div
      className={`fixed inset-0 z-50 transition-[visibility] duration-300 ${
        isCartOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
      }`}
      aria-hidden={!isCartOpen}
    >
      {/* Backdrop */}
      <div
        onClick={closeCart}
        className={`absolute inset-0 bg-stone-950/40 backdrop-blur-[2px] transition-opacity duration-300 ease-out ${
          isCartOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Slide-over panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-stone-50 shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isCartOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-medium tracking-wide text-stone-900">Your Cart</h2>
            <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs font-medium text-stone-700 tabular-nums">
              {itemCount}
            </span>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close cart drawer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-stone-500 transition-colors hover:bg-stone-200/70 hover:text-stone-900"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>

        {/* Free shipping indicator */}
        {items.length > 0 && (
          <div className="border-b border-stone-200/80 bg-stone-100/70 px-6 py-3">
            <p className="text-xs text-stone-600">
              {remainingForFreeShipping > 0 ? (
                <>
                  Add <span className="font-medium text-stone-900">{formatINR(remainingForFreeShipping)}</span> more for complimentary shipping.
                </>
              ) : (
                <span className="font-medium text-emerald-800">
                  Complimentary standard shipping unlocked.
                </span>
              )}
            </p>
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-stone-200">
              <div
                className="h-full rounded-full bg-stone-900 transition-all duration-500 ease-out"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Item list */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-stone-200/70 text-stone-500">
                <ShoppingBag className="h-6 w-6" strokeWidth={1.4} />
              </div>
              <h3 className="mt-4 text-sm font-medium text-stone-900">Your cart is empty</h3>
              <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-stone-500">
                Explore our minimalist apparel and everyday homeware pieces to get started.
              </p>
              <Link
                to="/shop"
                onClick={closeCart}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-stone-900 px-5 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-stone-50 transition-colors hover:bg-stone-800"
              >
                Browse Shop
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-stone-200">
              {items.map((entry) => (
                <li
                  key={`${entry.productId}-${entry.variant}`}
                  className="flex gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <Link
                    to={`/product/${entry.slug}`}
                    onClick={closeCart}
                    className="h-24 w-20 shrink-0 overflow-hidden rounded-sm bg-stone-200/70"
                  >
                    <img
                      src={entry.image}
                      alt={entry.title}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/product/${entry.slug}`}
                          onClick={closeCart}
                          className="text-sm font-medium leading-snug text-stone-900 hover:underline"
                        >
                          {entry.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-stone-500">
                          Variant: <span className="text-stone-700">{entry.variant}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(entry.productId, entry.variant)}
                        aria-label={`Remove ${entry.title} (${entry.variant})`}
                        className="rounded-full p-1 text-stone-400 transition-colors hover:bg-stone-200/70 hover:text-stone-800"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      {/* Quantity stepper */}
                      <div className="inline-flex items-center rounded-full border border-stone-300 bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(entry.productId, entry.variant, entry.quantity - 1)
                          }
                          aria-label={`Decrease quantity of ${entry.title}`}
                          className="flex h-7 w-7 items-center justify-center rounded-l-full text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-950"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-7 text-center text-xs font-medium text-stone-900 tabular-nums">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(entry.productId, entry.variant, entry.quantity + 1)
                          }
                          disabled={entry.quantity >= entry.stockCount}
                          aria-label={`Increase quantity of ${entry.title}`}
                          className="flex h-7 w-7 items-center justify-center rounded-r-full text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-950 disabled:opacity-35"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <p className="text-sm font-medium text-stone-900 tabular-nums">
                        {formatINR(entry.price * entry.quantity)}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-stone-200 bg-white px-6 py-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-stone-600">Subtotal</span>
              <span className="text-base font-semibold text-stone-950 tabular-nums">
                {formatINR(subtotal)}
              </span>
            </div>
            <p className="mt-1 text-xs text-stone-500">
              Taxes included. Shipping confirmed at checkout (Demo Mode).
            </p>
            <button
              type="button"
              onClick={openCheckout}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-stone-900 px-6 py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-stone-50 transition-colors hover:bg-stone-800"
            >
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
