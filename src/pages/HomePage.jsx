import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { useCart } from '../context/CartContext';
import { formatINR } from '../lib/formatters';
import { fetchFeaturedProducts } from '../lib/sanityClient';

export default function HomePage() {
  const { storeSettings } = useCart();
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  const shippingDescription =
    storeSettings.freeShippingThreshold > 0 && storeSettings.flatShippingFee > 0
      ? `Dispatched ${storeSettings.dispatchTime.toLowerCase()} (est. ${storeSettings.estimatedDeliveryTime}). Free over ${formatINR(storeSettings.freeShippingThreshold)}.`
      : `Dispatched ${storeSettings.dispatchTime.toLowerCase()} with free delivery (est. ${storeSettings.estimatedDeliveryTime}).`;

  const valueProps = [
    {
      icon: Truck,
      title: 'Fast Shipping',
      description: shippingDescription,
    },
    {
      icon: RotateCcw,
      title: 'Easy Returns',
      description: 'Simple 14-day exchanges and hassle-free returns on unworn and unused pieces.',
    },
    {
      icon: ShieldCheck,
      title: 'Secure Checkout',
      description: 'Protected order flow with transparent INR pricing and zero hidden charges.',
    },
  ];

  useEffect(() => {
    let active = true;
    fetchFeaturedProducts()
      .then((data) => {
        if (active) setFeatured(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="animate-fade-in">
      {/* Hero section */}
      <section className="relative overflow-hidden bg-stone-900">
        <div className="relative mx-auto min-h-[540px] max-w-7xl sm:min-h-[600px] lg:min-h-[660px]">
          <img
            src="/images/hero.jpg"
            alt="Sunlit minimalist oak bench with folded linen garments and ceramic vase"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950/75 via-stone-950/25 to-stone-950/10" />

          <div className="relative z-10 flex min-h-[540px] flex-col justify-end px-4 pb-16 pt-28 sm:min-h-[600px] sm:px-6 lg:min-h-[660px] lg:px-8 lg:pb-24">
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-stone-200">
              Autumn / Everyday Collection
            </p>
            <h1 className="mt-3 max-w-2xl font-serif text-5xl font-normal leading-[1.06] tracking-tight text-stone-50 sm:text-6xl lg:text-7xl">
              Quiet essentials for calm living.
            </h1>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-stone-200 sm:text-base">
              Small-batch linen apparel and hand-thrown stoneware crafted for daily rituals.
              Honest materials, considered silhouettes, made to endure.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-stone-50 px-7 py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-stone-950 transition-all hover:bg-white hover:shadow-lg"
              >
                Shop Collection
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center gap-2 rounded-full border border-stone-200/70 bg-stone-950/25 px-6 py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-stone-50 backdrop-blur-sm transition-colors hover:bg-stone-950/45"
              >
                Our Story
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured products */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <div className="flex flex-col items-start justify-between gap-4 border-b border-stone-200 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-stone-500">
              Curated Edit
            </p>
            <h2 className="mt-2 font-serif text-4xl font-medium tracking-tight text-stone-950">
              Featured Pieces
            </h2>
          </div>
          <Link
            to="/shop"
            className="group inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.15em] text-stone-900 transition-colors hover:text-stone-600"
          >
            View All Products
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((slot) => (
              <div key={slot} className="animate-pulse">
                <div className="aspect-[4/5] rounded-sm bg-stone-200" />
                <div className="mt-3.5 h-3 w-16 rounded bg-stone-200" />
                <div className="mt-2 h-4 w-3/4 rounded bg-stone-200" />
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Value proposition strip */}
      <section className="border-y border-stone-200 bg-stone-100/60">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
            {valueProps.map(({ icon: Icon, title, description }) => (
              <div key={title} className="flex flex-col items-start md:items-center md:text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-stone-300 bg-stone-50 text-stone-800">
                  <Icon className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <h3 className="mt-4 text-sm font-semibold uppercase tracking-[0.14em] text-stone-950">
                  {title}
                </h3>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-stone-600">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Subtle editorial banner */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 rounded-md border border-stone-200 bg-white p-8 sm:p-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-stone-500">
              Design Philosophy
            </p>
            <h2 className="mt-3 font-serif text-3xl font-medium leading-tight text-stone-950 sm:text-4xl">
              Fewer objects, crafted with longer conversations in mind.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-stone-600">
              We partner directly with weavers in Bhagalpur, potters in Jaipur, and small-scale
              tailoring workshops in Bengaluru to produce limited runs that respect both material
              and maker.
            </p>
            <Link
              to="/about"
              className="mt-6 inline-flex items-center gap-2 border-b border-stone-900 pb-1 text-xs font-medium uppercase tracking-[0.16em] text-stone-900 transition-colors hover:border-stone-500 hover:text-stone-600"
            >
              Read Our Story
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="lg:col-span-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="overflow-hidden rounded-sm bg-stone-100">
                <img
                  src="/images/prod-05.jpg"
                  alt="Hand-thrown speckled stoneware mugs"
                  className="aspect-[4/5] w-full object-cover"
                />
              </div>
              <div className="mt-6 overflow-hidden rounded-sm bg-stone-100">
                <img
                  src="/images/prod-01.jpg"
                  alt="Heavyweight oatmeal linen overshirt"
                  className="aspect-[4/5] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
