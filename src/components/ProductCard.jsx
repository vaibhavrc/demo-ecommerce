import { Link } from 'react-router-dom';
import { formatINR, getStockMeta } from '../lib/formatters';

export default function ProductCard({ product }) {
  const stock = getStockMeta(product.stockCount);

  return (
    <Link
      to={`/product/${product.slug}`}
      className="group block focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-4 focus-visible:ring-offset-stone-50"
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-sm bg-stone-200/70">
        <img
          src={product.images?.[0]}
          alt={product.title}
          loading="lazy"
          className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
        />

        {/* Subtle status chip */}
        {product.stockCount <= 3 && (
          <span
            className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium tracking-wide ${stock.badgeClass}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${stock.dotClass}`} />
            {stock.label}
          </span>
        )}
      </div>

      <div className="mt-3.5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-stone-500">
            {product.category}
          </p>
          <h3 className="mt-1 truncate text-sm font-medium text-stone-900 transition-colors group-hover:text-stone-600">
            {product.title}
          </h3>
        </div>
        <p className="shrink-0 text-sm font-medium text-stone-900 tabular-nums">
          {formatINR(product.price)}
        </p>
      </div>

      <div className="mt-1.5 flex items-center gap-2 text-xs text-stone-500">
        <span>{product.variants?.length || 0} options</span>
        {product.featured && (
          <>
            <span aria-hidden="true">·</span>
            <span>Featured</span>
          </>
        )}
      </div>
    </Link>
  );
}
