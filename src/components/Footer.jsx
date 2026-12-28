import { Link } from 'react-router-dom';
import { isSanityConfigured } from '../lib/sanityClient';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-stone-200 bg-stone-100/80">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand column */}
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-2 text-stone-950">
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-stone-900 text-[10px] font-semibold">
                K
              </span>
              <span className="font-serif text-2xl font-medium tracking-[0.14em] uppercase leading-none">
                Kora
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-stone-600">
              Thoughtfully designed apparel and everyday objects crafted in small batches with
              natural fibres, honest materials, and quiet restraint.
            </p>
            <p className="mt-4 text-xs text-stone-500">
              Bengaluru &amp; Jaipur, India · All prices in INR (₹)
            </p>
          </div>

          {/* Storefront links */}
          <div className="md:col-span-3 md:col-start-7">
            <h4 className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-900">
              Navigate
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-stone-600">
              <li>
                <Link to="/" className="transition-colors hover:text-stone-950">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/shop" className="transition-colors hover:text-stone-950">
                  Shop All
                </Link>
              </li>
              <li>
                <Link
                  to="/product/heavyweight-linen-overshirt"
                  className="transition-colors hover:text-stone-950"
                >
                  Featured Piece
                </Link>
              </li>
              <li>
                <Link to="/about" className="transition-colors hover:text-stone-950">
                  Our Story
                </Link>
              </li>
              <li>
                <Link to="/contact" className="transition-colors hover:text-stone-950">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Collections */}
          <div className="md:col-span-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-900">
              Collections
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-stone-600">
              <li>
                <Link to="/shop?category=Apparel" className="transition-colors hover:text-stone-950">
                  Apparel
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Homeware" className="transition-colors hover:text-stone-950">
                  Homeware
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Living" className="transition-colors hover:text-stone-950">
                  Living Objects
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-stone-200 pt-6 text-xs text-stone-500 sm:flex-row sm:items-center">
          <p>© {year} Kora Studio. Demo storefront for preview purposes.</p>
          <p>
            {isSanityConfigured
              ? 'Powered by Sanity CMS'
              : 'Mock catalog · Sanity CMS ready'}
          </p>
        </div>
      </div>
    </footer>
  );
}
