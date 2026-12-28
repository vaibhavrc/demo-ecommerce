import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { fetchProducts } from '../lib/sanityClient';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'All';

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    fetchProducts()
      .then((data) => {
        if (active) setProducts(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Keep category synced if URL query param changes (e.g. clicking footer links).
  useEffect(() => {
    const paramCat = searchParams.get('category') || 'All';
    setActiveCategory(paramCat);
  }, [searchParams]);

  const categories = useMemo(() => {
    const unique = [...new Set(products.map((item) => item.category))];
    return ['All', ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return products.filter((item) => {
      const matchesCategory = activeCategory === 'All' || item.category === activeCategory;
      if (!matchesCategory) return false;
      if (!normalizedQuery) return true;
      return (
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.category.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [products, activeCategory, query]);

  function handleCategoryChange(category) {
    setActiveCategory(category);
    if (category === 'All') {
      searchParams.delete('category');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ category }, { replace: true });
    }
  }

  function resetFilters() {
    setQuery('');
    handleCategoryChange('All');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 animate-fade-in">
      {/* Page heading */}
      <div className="border-b border-stone-200 pb-8">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-stone-500">
          Catalog
        </p>
        <h1 className="mt-2 font-serif text-4xl font-medium tracking-tight text-stone-950 sm:text-5xl">
          All Objects &amp; Apparel
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-stone-600">
          Small-batch garments, stoneware ceramics, and calm living essentials priced in INR (₹).
        </p>
      </div>

      {/* Filter pills + search toolbar */}
      <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div
          role="tablist"
          aria-label="Filter products by category"
          className="flex flex-wrap items-center gap-2"
        >
          {categories.map((category) => {
            const isSelected = activeCategory === category;
            return (
              <button
                key={category}
                role="tab"
                aria-selected={isSelected}
                type="button"
                onClick={() => handleCategoryChange(category)}
                className={`rounded-full border px-4 py-2 text-xs font-medium tracking-wide transition-all ${
                  isSelected
                    ? 'border-stone-900 bg-stone-900 text-stone-50'
                    : 'border-stone-300 bg-white text-stone-700 hover:border-stone-500 hover:text-stone-950'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
            strokeWidth={1.7}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pieces..."
            aria-label="Search products"
            className="w-full rounded-full border border-stone-300 bg-white py-2 pl-10 pr-9 text-sm text-stone-900 placeholder:text-stone-400 transition-colors focus:border-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-800"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Results count */}
      {!loading && (
        <p className="mt-6 text-xs text-stone-500">
          Showing <span className="font-medium text-stone-900">{filteredProducts.length}</span> of{' '}
          {products.length} pieces
          {activeCategory !== 'All' ? ` in ${activeCategory}` : ''}
          {query.trim() ? ` matching “${query.trim()}”` : ''}
        </p>
      )}

      {/* Product grid */}
      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((slot) => (
            <div key={slot} className="animate-pulse">
              <div className="aspect-[4/5] rounded-sm bg-stone-200" />
              <div className="mt-3.5 h-3 w-16 rounded bg-stone-200" />
              <div className="mt-2 h-4 w-3/4 rounded bg-stone-200" />
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="mt-16 flex flex-col items-center justify-center rounded-md border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
          <h2 className="text-base font-medium text-stone-900">No matching pieces found</h2>
          <p className="mt-1.5 max-w-sm text-sm text-stone-500">
            Try clearing your search term or switching to another category filter.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-6 rounded-full bg-stone-900 px-5 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-stone-50 transition-colors hover:bg-stone-800"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
