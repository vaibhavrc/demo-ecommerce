/**
 * Format a numeric amount into Indian Rupees (INR) without trailing decimals.
 * Example: 3499 -> "₹3,499"
 */
export function formatINR(amount) {
  const safeAmount = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safeAmount);
}

/**
 * Derive consistent stock badge presentation from a product's stockCount.
 */
export function getStockMeta(stockCount) {
  const count = Number(stockCount) || 0;

  if (count <= 0) {
    return {
      label: 'Out of Stock',
      detail: 'Currently unavailable',
      inStock: false,
      badgeClass: 'bg-stone-200 text-stone-600 border-stone-300',
      dotClass: 'bg-stone-400',
    };
  }

  if (count <= 3) {
    return {
      label: `Low Stock`,
      detail: `Only ${count} left in stock`,
      inStock: true,
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
      dotClass: 'bg-amber-500',
    };
  }

  return {
    label: 'In Stock',
    detail: `${count} ready to ship`,
    inStock: true,
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-500',
  };
}

/**
 * Generate a readable demo order ID such as "KORA-2026-4819".
 */
export function generateOrderId() {
  const year = new Date().getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `KORA-${year}-${suffix}`;
}
