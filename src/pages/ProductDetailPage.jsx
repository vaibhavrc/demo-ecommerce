import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Minus, Plus, RotateCcw, ShoppingBag, Truck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatINR, getStockMeta } from '../lib/formatters';
import { fetchProductBySlug, fetchProducts } from '../lib/sanityClient';
import ProductCard from '../components/ProductCard';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { addToCart, openCart, storeSettings } = useCart();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setActiveImageIndex(0);
    setQuantity(1);
    setAddedFeedback(false);

    Promise.all([fetchProductBySlug(slug), fetchProducts()])
      .then(([found, allProducts]) => {
        if (!active) return;
        setProduct(found);
        setSelectedVariant(found?.variants?.[0] || '');
        if (found) {
          const others = allProducts.filter((item) => item.id !== found.id);
          const sameCategory = others.filter((item) => item.category === found.category);
          const remainder = others.filter((item) => item.category !== found.category);
          setRelated([...sameCategory, ...remainder].slice(0, 4));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="aspect-[4/5] animate-pulse rounded-sm bg-stone-200 lg:col-span-7" />
          <div className="space-y-4 lg:col-span-5">
            <div className="h-4 w-24 animate-pulse rounded bg-stone-200" />
            <div className="h-10 w-3/4 animate-pulse rounded bg-stone-200" />
            <div className="h-6 w-32 animate-pulse rounded bg-stone-200" />
            <div className="h-24 w-full animate-pulse rounded bg-stone-200" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-28 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-stone-500">404</p>
        <h1 className="mt-2 font-serif text-4xl font-medium text-stone-950">Piece not found</h1>
        <p className="mt-3 text-sm text-stone-600">
          The product you are looking for may have been moved or is no longer in the catalog.
        </p>
        <Link
          to="/shop"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-stone-900 px-6 py-3 text-xs font-medium uppercase tracking-[0.15em] text-stone-50 transition-colors hover:bg-stone-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Shop
        </Link>
      </div>
    );
  }

  const stock = getStockMeta(product.stockCount);
  const images = product.images?.length ? product.images : [];
  const activeImage = images[activeImageIndex] || images[0] || '';

  function handleAddToCart() {
    if (!stock.inStock) return;
    addToCart(product, selectedVariant, quantity);
    setAddedFeedback(true);
    openCart();
    window.setTimeout(() => setAddedFeedback(false), 1800);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 animate-fade-in">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-xs text-stone-500">
        <Link to="/" className="transition-colors hover:text-stone-900">
          Home
        </Link>
        <span>/</span>
        <Link to="/shop" className="transition-colors hover:text-stone-900">
          Shop
        </Link>
        <span>/</span>
        <Link
          to={`/shop?category=${encodeURIComponent(product.category)}`}
          className="transition-colors hover:text-stone-900"
        >
          {product.category}
        </Link>
        <span>/</span>
        <span className="text-stone-900">{product.title}</span>
      </nav>

      {/* Main layout */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
        {/* Image gallery */}
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-sm bg-stone-200/60">
            <img
              src={activeImage}
              alt={`${product.title} — view ${activeImageIndex + 1}`}
              className="aspect-[4/5] w-full object-cover object-center transition-all duration-300"
            />
          </div>

          {images.length > 1 && (
            <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
              {images.map((src, idx) => {
                const isActive = idx === activeImageIndex;
                return (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    aria-label={`View image ${idx + 1} of ${product.title}`}
                    aria-current={isActive ? 'true' : undefined}
                    className={`overflow-hidden rounded-sm border-2 transition-all ${
                      isActive
                        ? 'border-stone-900 opacity-100'
                        : 'border-transparent opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={src}
                      alt=""
                      className="aspect-[4/5] w-full object-cover object-center"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Product details */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-stone-500">
              {product.category}
            </p>
            <h1 className="mt-2 font-serif text-4xl font-medium leading-tight text-stone-950 sm:text-5xl">
              {product.title}
            </h1>

            <div className="mt-5 flex flex-wrap items-center gap-4">
              <p className="text-2xl font-medium text-stone-950 tabular-nums">
                {formatINR(product.price)}
              </p>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${stock.badgeClass}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${stock.dotClass}`} />
                {stock.label}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-stone-500">
              Inclusive of all taxes · {stock.detail}
            </p>

            <p className="mt-6 text-sm leading-relaxed text-stone-700">{product.description}</p>

            {/* Variant selector */}
            {product.variants?.length > 0 && (
              <div className="mt-8">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-900">
                    Select Option
                  </span>
                  <span className="text-xs text-stone-500">{selectedVariant}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const isSelected = selectedVariant === variant;
                    return (
                      <button
                        key={variant}
                        type="button"
                        onClick={() => setSelectedVariant(variant)}
                        aria-pressed={isSelected}
                        className={`min-w-12 rounded-full border px-4 py-2 text-xs font-medium transition-all ${
                          isSelected
                            ? 'border-stone-900 bg-stone-900 text-stone-50'
                            : 'border-stone-300 bg-white text-stone-700 hover:border-stone-500 hover:text-stone-950'
                        }`}
                      >
                        {variant}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity + Add to Cart */}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="inline-flex h-12 w-fit items-center rounded-full border border-stone-300 bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                  disabled={!stock.inStock || quantity <= 1}
                  aria-label="Decrease quantity"
                  className="flex h-full w-11 items-center justify-center rounded-l-full text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-950 disabled:opacity-35"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-10 text-center text-sm font-medium text-stone-950 tabular-nums">
                  {stock.inStock ? quantity : 0}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((prev) => Math.min(product.stockCount, prev + 1))}
                  disabled={!stock.inStock || quantity >= product.stockCount}
                  aria-label="Increase quantity"
                  className="flex h-full w-11 items-center justify-center rounded-r-full text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-950 disabled:opacity-35"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!stock.inStock}
                className={`inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full px-7 text-xs font-medium uppercase tracking-[0.16em] transition-all ${
                  !stock.inStock
                    ? 'bg-stone-200 text-stone-500'
                    : addedFeedback
                    ? 'bg-emerald-800 text-stone-50'
                    : 'bg-stone-900 text-stone-50 hover:bg-stone-800'
                }`}
              >
                {!stock.inStock ? (
                  'Out of Stock'
                ) : addedFeedback ? (
                  <>
                    <Check className="h-4 w-4" />
                    Added to Cart
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" strokeWidth={1.7} />
                    Add to Cart · {formatINR(product.price * quantity)}
                  </>
                )}
              </button>
            </div>

            {/* Assurance notes */}
            <div className="mt-8 space-y-3 border-t border-stone-200 pt-6 text-xs text-stone-600">
              <div className="flex items-start gap-3">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" strokeWidth={1.6} />
                <p>
                  {storeSettings.freeShippingThreshold > 0 && storeSettings.flatShippingFee > 0 ? (
                    <>
                      Free standard delivery on orders above{' '}
                      {formatINR(storeSettings.freeShippingThreshold)} (otherwise{' '}
                      {formatINR(storeSettings.flatShippingFee)} flat).{' '}
                    </>
                  ) : (
                    <>Complimentary standard delivery on all orders. </>
                  )}
                  Dispatches {storeSettings.dispatchTime.toLowerCase()} · Est. delivery:{' '}
                  <span className="font-medium text-stone-800">
                    {storeSettings.estimatedDeliveryTime}
                  </span>
                  .
                </p>
              </div>
              <div className="flex items-start gap-3">
                <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" strokeWidth={1.6} />
                <p>14-day easy returns &amp; exchanges on unworn apparel and unused homeware.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Related products */}
      {related.length > 0 && (
        <section className="mt-24 border-t border-stone-200 pt-14">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-stone-500">
                Complete the Space
              </p>
              <h2 className="mt-1.5 font-serif text-3xl font-medium text-stone-950">
                You May Also Like
              </h2>
            </div>
            <Link
              to="/shop"
              className="text-xs font-medium uppercase tracking-[0.14em] text-stone-700 hover:text-stone-950"
            >
              View All
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
