import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../context/CartContext';

const NAV_LINKS = [
  { label: 'Home', to: '/', end: true },
  { label: 'Shop', to: '/shop' },
  { label: 'Featured', to: '/product/heavyweight-linen-overshirt' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export default function Navbar() {
  const { itemCount, openCart } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const linkClass = ({ isActive }) =>
    `relative text-sm tracking-wide transition-colors ${
      isActive
        ? 'font-medium text-stone-950 after:absolute after:-bottom-1 after:left-0 after:right-0 after:h-px after:bg-stone-900'
        : 'text-stone-500 hover:text-stone-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-stone-50/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileMenuOpen}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-stone-700 transition-colors hover:bg-stone-200/60 md:hidden"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" strokeWidth={1.6} /> : <Menu className="h-5 w-5" strokeWidth={1.6} />}
        </button>

        {/* Brand logo */}
        <Link
          to="/"
          className="flex items-center gap-2 text-stone-950 transition-opacity hover:opacity-80"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full border border-stone-900 text-[10px] font-semibold tracking-tight">
            K
          </span>
          <span className="font-serif text-2xl font-medium tracking-[0.14em] uppercase leading-none">
            Kora
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Cart trigger */}
        <button
          type="button"
          onClick={openCart}
          aria-label={`Open cart with ${itemCount} item${itemCount === 1 ? '' : 's'}`}
          className="group relative inline-flex h-10 items-center gap-2 rounded-full border border-stone-200 bg-white/80 px-3.5 text-sm font-medium text-stone-900 transition-all hover:border-stone-400 hover:bg-white"
        >
          <ShoppingBag className="h-4 w-4 transition-transform group-hover:-translate-y-px" strokeWidth={1.7} />
          <span className="hidden text-xs tracking-wide sm:inline">Cart</span>
          <span
            className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-semibold tabular-nums transition-colors ${
              itemCount > 0 ? 'bg-stone-900 text-stone-50' : 'bg-stone-200 text-stone-700'
            }`}
          >
            {itemCount}
          </span>
        </button>
      </div>

      {/* Mobile navigation panel */}
      <div
        className={`overflow-hidden border-t border-stone-200/80 bg-stone-50 transition-all duration-300 ease-out md:hidden ${
          mobileMenuOpen ? 'max-h-80 opacity-100' : 'max-h-0 border-t-transparent opacity-0'
        }`}
      >
        <nav aria-label="Mobile navigation" className="flex flex-col px-4 py-3">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `border-b border-stone-200/60 py-3 text-sm tracking-wide last:border-b-0 ${
                  isActive ? 'font-medium text-stone-950' : 'text-stone-600'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
