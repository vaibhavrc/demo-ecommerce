import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Lock, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatINR, generateOrderId } from '../lib/formatters';

const INITIAL_FORM = {
  name: '',
  phone: '',
  address: '',
};

export default function CheckoutModal() {
  const {
    items,
    subtotal,
    appliedCoupon,
    discountAmount,
    discountedSubtotal,
    isCheckoutOpen,
    closeCheckout,
    clearCart,
  } = useCart();
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const handleClose = useCallback(() => {
    setForm(INITIAL_FORM);
    setErrors({});
    setConfirmedOrder(null);
    closeCheckout();
  }, [closeCheckout]);

  useEffect(() => {
    if (!isCheckoutOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCheckoutOpen, handleClose]);

  if (!isCheckoutOpen) return null;

  const shippingFee = subtotal >= 2999 || subtotal === 0 ? 0 : 149;
  const grandTotal = discountedSubtotal + shippingFee;

  function validate() {
    const nextErrors = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      nextErrors.name = 'Please enter your full name.';
    }
    const digitsOnly = form.phone.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      nextErrors.phone = 'Please enter a valid 10-digit phone number.';
    }
    if (!form.address.trim() || form.address.trim().length < 10) {
      nextErrors.address = 'Please enter your complete delivery address.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;

    const orderSnapshot = {
      orderId: generateOrderId(),
      customer: {
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
      },
      items: items.map((entry) => ({ ...entry })),
      subtotal,
      couponCode: discountAmount > 0 && appliedCoupon ? appliedCoupon.code : null,
      discountAmount,
      shippingFee,
      total: grandTotal,
      placedAt: new Date().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    };

    setConfirmedOrder(orderSnapshot);
    clearCart();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Demo checkout"
    >
      {/* Backdrop */}
      <div
        onClick={handleClose}
        className="absolute inset-0 bg-stone-950/50 backdrop-blur-[2px] animate-fade-in"
      />

      {/* Modal card */}
      <div className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-md border border-stone-200 bg-stone-50 shadow-2xl animate-fade-in">
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stone-200 bg-stone-50/95 px-6 py-4 backdrop-blur-sm">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-500">
              {confirmedOrder ? 'Receipt · Demo Mode' : 'Demo Mode · No Charge'}
            </p>
            <h2 className="mt-0.5 text-lg font-medium text-stone-950">
              {confirmedOrder ? 'Order Confirmed' : 'Express Checkout'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close checkout modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-stone-500 transition-colors hover:bg-stone-200/70 hover:text-stone-900"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>

        <div className="p-6">
          {confirmedOrder ? (
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-6 w-6" strokeWidth={1.8} />
              </div>
              <h3 className="mt-4 font-serif text-3xl font-medium text-stone-950">
                Order Confirmed (Demo Mode)
              </h3>
              <p className="mt-2 text-sm text-stone-600">
                Thank you, {confirmedOrder.customer.name}. Your simulated order has been received
                and your cart has been cleared.
              </p>

              {/* Receipt card */}
              <div className="mt-6 rounded-sm border border-stone-200 bg-white p-5 text-left">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-stone-500">
                      Order ID
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-stone-950">
                      {confirmedOrder.orderId}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-stone-500">
                      Date
                    </p>
                    <p className="mt-0.5 text-sm text-stone-800">{confirmedOrder.placedAt}</p>
                  </div>
                </div>

                <div className="border-b border-stone-200 py-3 text-xs text-stone-600">
                  <p className="font-medium text-stone-900">Delivering to</p>
                  <p className="mt-1">
                    {confirmedOrder.customer.name} · {confirmedOrder.customer.phone}
                  </p>
                  <p className="mt-0.5 leading-relaxed">{confirmedOrder.customer.address}</p>
                </div>

                <ul className="divide-y divide-stone-100 py-2">
                  {confirmedOrder.items.map((item) => (
                    <li
                      key={`${item.productId}-${item.variant}`}
                      className="flex items-center justify-between py-2 text-xs"
                    >
                      <span className="text-stone-700">
                        {item.title}{' '}
                        <span className="text-stone-400">
                          ({item.variant}) × {item.quantity}
                        </span>
                      </span>
                      <span className="font-medium text-stone-900 tabular-nums">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="space-y-1 border-t border-stone-200 pt-3 text-xs">
                  <div className="flex justify-between text-stone-600">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatINR(confirmedOrder.subtotal)}</span>
                  </div>
                  {confirmedOrder.discountAmount > 0 && confirmedOrder.couponCode && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount ({confirmedOrder.couponCode})</span>
                      <span className="tabular-nums">
                        -{formatINR(confirmedOrder.discountAmount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-stone-600">
                    <span>Shipping</span>
                    <span className="tabular-nums">
                      {confirmedOrder.shippingFee === 0
                        ? 'Free'
                        : formatINR(confirmedOrder.shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 text-sm font-semibold text-stone-950">
                    <span>Total (Demo)</span>
                    <span className="tabular-nums">{formatINR(confirmedOrder.total)}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="mt-6 w-full rounded-full bg-stone-900 px-6 py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-stone-50 transition-colors hover:bg-stone-800"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Compact summary */}
              <div className="rounded-sm border border-stone-200 bg-white px-4 py-3 text-xs">
                <div className="flex items-center justify-between text-stone-600">
                  <span>
                    {items.reduce((sum, entry) => sum + entry.quantity, 0)} item(s) · Subtotal
                  </span>
                  <span className="font-medium text-stone-900 tabular-nums">
                    {formatINR(subtotal)}
                  </span>
                </div>
                {discountAmount > 0 && appliedCoupon && (
                  <div className="mt-1 flex items-center justify-between text-emerald-700">
                    <span>Coupon ({appliedCoupon.code})</span>
                    <span className="font-medium tabular-nums">-{formatINR(discountAmount)}</span>
                  </div>
                )}
                <div className="mt-1 flex items-center justify-between text-stone-600">
                  <span>Standard shipping</span>
                  <span className="tabular-nums">
                    {shippingFee === 0 ? 'Free' : formatINR(shippingFee)}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-stone-100 pt-2 text-sm font-semibold text-stone-950">
                  <span>Order Total</span>
                  <span className="tabular-nums">{formatINR(grandTotal)}</span>
                </div>
              </div>

              {/* Name */}
              <div>
                <label
                  htmlFor="checkout-name"
                  className="block text-xs font-medium uppercase tracking-[0.12em] text-stone-700"
                >
                  Full Name
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  autoComplete="name"
                  value={form.name}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, name: e.target.value }));
                    if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
                  }}
                  placeholder="Aarav Mehta"
                  className={`mt-1.5 w-full rounded-sm border bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-1 ${
                    errors.name
                      ? 'border-red-400 focus:border-red-500 focus:ring-red-400'
                      : 'border-stone-300 focus:border-stone-900 focus:ring-stone-900'
                  }`}
                />
                {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
              </div>

              {/* Phone */}
              <div>
                <label
                  htmlFor="checkout-phone"
                  className="block text-xs font-medium uppercase tracking-[0.12em] text-stone-700"
                >
                  Phone Number
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, phone: e.target.value }));
                    if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
                  }}
                  placeholder="+91 98765 43210"
                  className={`mt-1.5 w-full rounded-sm border bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-1 ${
                    errors.phone
                      ? 'border-red-400 focus:border-red-500 focus:ring-red-400'
                      : 'border-stone-300 focus:border-stone-900 focus:ring-stone-900'
                  }`}
                />
                {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
              </div>

              {/* Address */}
              <div>
                <label
                  htmlFor="checkout-address"
                  className="block text-xs font-medium uppercase tracking-[0.12em] text-stone-700"
                >
                  Delivery Address
                </label>
                <textarea
                  id="checkout-address"
                  rows={3}
                  autoComplete="street-address"
                  value={form.address}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, address: e.target.value }));
                    if (errors.address) setErrors((prev) => ({ ...prev, address: '' }));
                  }}
                  placeholder="42 Indiranagar 12th Main, Bengaluru, Karnataka 560038"
                  className={`mt-1.5 w-full resize-none rounded-sm border bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-1 ${
                    errors.address
                      ? 'border-red-400 focus:border-red-500 focus:ring-red-400'
                      : 'border-stone-300 focus:border-stone-900 focus:ring-stone-900'
                  }`}
                />
                {errors.address && <p className="mt-1 text-xs text-red-600">{errors.address}</p>}
              </div>

              <div className="flex items-start gap-2 rounded-sm bg-stone-200/50 px-3.5 py-2.5 text-xs text-stone-600">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-500" />
                <span>
                  This is a simulated demo checkout. No payment details are requested and no real
                  order is placed.
                </span>
              </div>

              <button
                type="submit"
                disabled={items.length === 0}
                className="w-full rounded-full bg-stone-900 px-6 py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-stone-50 transition-colors hover:bg-stone-800 disabled:bg-stone-300"
              >
                Place Demo Order · {formatINR(grandTotal)}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
