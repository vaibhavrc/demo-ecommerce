import { createClient } from '@sanity/client';
import { createImageUrlBuilder } from '@sanity/image-url';
import mockProducts from '../data/products.json';
import mockCoupons from '../data/coupons.json';

const rawProjectId = (import.meta.env?.VITE_SANITY_PROJECT_ID || '').trim();
const placeholderIds = new Set(['', 'your_project_id', 'YOUR_PROJECT_ID']);

export const SANITY_CONFIG = {
  projectId: placeholderIds.has(rawProjectId) ? '' : rawProjectId,
  dataset: (import.meta.env?.VITE_SANITY_DATASET || 'production').trim(),
  apiVersion: (import.meta.env?.VITE_SANITY_API_VERSION || '2025-01-01').trim(),
  useCdn: import.meta.env?.VITE_SANITY_USE_CDN !== 'false',
};

export const isSanityConfigured = Boolean(SANITY_CONFIG.projectId);

/**
 * Live Sanity client instance (created only when a valid project ID is configured).
 */
export const sanityClient = isSanityConfigured
  ? createClient({
      projectId: SANITY_CONFIG.projectId,
      dataset: SANITY_CONFIG.dataset,
      apiVersion: SANITY_CONFIG.apiVersion,
      useCdn: SANITY_CONFIG.useCdn,
    })
  : null;

const imageBuilder = sanityClient ? createImageUrlBuilder(sanityClient) : null;

/**
 * Build an optimized Sanity CDN image URL from a Sanity image object or pass through raw URLs.
 */
export function urlFor(source, { width = 960, quality = 82 } = {}) {
  if (!source) return '';
  if (typeof source === 'string') return source;
  if (imageBuilder && source.asset) {
    return imageBuilder.image(source).auto('format').width(width).quality(quality).url();
  }
  return source.url || '';
}

/**
 * GROQ queries matching the local `src/data/products.json` product schema.
 */
export const PRODUCT_GROQ_QUERIES = {
  all: `*[_type == "product"] | order(featured desc, _createdAt desc) {
    "id": _id,
    title,
    "slug": slug.current,
    price,
    category,
    stockCount,
    variants,
    images[] {
      ...,
      "url": asset->url
    },
    description,
    featured
  }`,
  featured: `*[_type == "product" && featured == true] | order(_createdAt desc) {
    "id": _id,
    title,
    "slug": slug.current,
    price,
    category,
    stockCount,
    variants,
    images[] {
      ...,
      "url": asset->url
    },
    description,
    featured
  }`,
  bySlug: `*[_type == "product" && slug.current == $slug][0] {
    "id": _id,
    title,
    "slug": slug.current,
    price,
    category,
    stockCount,
    variants,
    images[] {
      ...,
      "url": asset->url
    },
    description,
    featured
  }`,
};

function normalizeProduct(doc) {
  if (!doc) return null;
  const resolvedImages = (doc.images || [])
    .map((img) => urlFor(img))
    .filter(Boolean);

  return {
    id: doc.id || doc._id,
    title: doc.title || 'Untitled Piece',
    slug: typeof doc.slug === 'string' ? doc.slug : doc.slug?.current || '',
    price: Number(doc.price) || 0,
    category: doc.category || 'Living',
    stockCount: Number.isFinite(Number(doc.stockCount)) ? Number(doc.stockCount) : 0,
    variants: Array.isArray(doc.variants) ? doc.variants : [],
    images: resolvedImages,
    description: doc.description || '',
    featured: Boolean(doc.featured),
  };
}

/**
 * Execute a GROQ query against Sanity when configured, falling back to local mock data otherwise.
 */
async function queryProducts(query, params, mockFallback) {
  if (!sanityClient) {
    return mockFallback();
  }

  try {
    const result = await sanityClient.fetch(query, params);
    if (Array.isArray(result)) {
      if (result.length === 0) {
        console.info(
          `[Sanity] Query returned 0 products from ${SANITY_CONFIG.projectId}/${SANITY_CONFIG.dataset}. Falling back to mock catalog.`
        );
        return mockFallback();
      }
      return result.map(normalizeProduct);
    }
    return normalizeProduct(result);
  } catch (error) {
    console.warn(
      `[Sanity] Failed to fetch from ${SANITY_CONFIG.projectId}/${SANITY_CONFIG.dataset}; using local mock data.`,
      error
    );
    return mockFallback();
  }
}

/**
 * Fetch all catalog products.
 */
export async function fetchProducts() {
  return queryProducts(PRODUCT_GROQ_QUERIES.all, {}, () => [...mockProducts]);
}

/**
 * Fetch products flagged as `featured: true`.
 */
export async function fetchFeaturedProducts() {
  return queryProducts(PRODUCT_GROQ_QUERIES.featured, {}, () =>
    mockProducts.filter((item) => item.featured)
  );
}

/**
 * Fetch a single product by its URL slug.
 */
export async function fetchProductBySlug(slug) {
  if (!slug) return null;
  return queryProducts(
    PRODUCT_GROQ_QUERIES.bySlug,
    { slug },
    () => mockProducts.find((item) => item.slug === slug) || null
  );
}

/**
 * Derive unique product categories in display order.
 */
export async function fetchCategories() {
  const products = await fetchProducts();
  return [...new Set(products.map((item) => item.category))];
}

/**
 * GROQ query for validating a single coupon code against Sanity.
 */
export const COUPON_GROQ_QUERY = `*[_type == "coupon" && upper(code) == upper($code)][0] {
  "id": _id,
  code,
  description,
  discountType,
  discountValue,
  minOrderValue,
  active,
  expiresAt
}`;

/**
 * Calculate the whole-rupee discount amount for an applied coupon.
 */
export function calculateCouponDiscount(coupon, subtotal) {
  const safeSubtotal = Math.max(0, Number(subtotal) || 0);
  if (!coupon || safeSubtotal <= 0) return 0;

  const minOrder = Number(coupon.minOrderValue) || 0;
  if (safeSubtotal < minOrder) return 0;

  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return 0;
  }

  if (coupon.active === false) return 0;

  const rawValue = Math.max(0, Number(coupon.discountValue) || 0);
  const computed =
    coupon.discountType === 'percentage'
      ? Math.round((safeSubtotal * Math.min(100, rawValue)) / 100)
      : Math.round(rawValue);

  return Math.min(safeSubtotal, computed);
}

/**
 * Validate a promo code against Sanity (or local mock coupons when unconfigured).
 */
export async function validateCoupon(rawCode, subtotal) {
  const normalizedCode = (rawCode || '').trim().toUpperCase();
  if (!normalizedCode) {
    return { ok: false, error: 'Please enter a coupon code.' };
  }

  let coupon = null;

  if (sanityClient) {
    try {
      coupon = await sanityClient.fetch(COUPON_GROQ_QUERY, { code: normalizedCode });
    } catch (error) {
      console.warn('[Sanity] Failed to check coupon; falling back to local mock coupons.', error);
      coupon =
        mockCoupons.find((item) => item.code.toUpperCase() === normalizedCode) || null;
    }
  } else {
    coupon =
      mockCoupons.find((item) => item.code.toUpperCase() === normalizedCode) || null;
  }

  if (!coupon) {
    return { ok: false, error: `Coupon "${normalizedCode}" was not found.` };
  }

  if (coupon.active === false) {
    return { ok: false, error: `Coupon "${normalizedCode}" is currently inactive.` };
  }

  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { ok: false, error: `Coupon "${normalizedCode}" has expired.` };
  }

  const minOrder = Number(coupon.minOrderValue) || 0;
  if (subtotal < minOrder) {
    const formattedMin = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(minOrder);
    return {
      ok: false,
      error: `Add items worth ${formattedMin} or more to use ${normalizedCode}.`,
    };
  }

  const normalizedCoupon = {
    id: coupon.id || coupon._id,
    code: coupon.code.toUpperCase(),
    description: coupon.description || '',
    discountType: coupon.discountType === 'fixed' ? 'fixed' : 'percentage',
    discountValue: Number(coupon.discountValue) || 0,
    minOrderValue: minOrder,
    active: coupon.active !== false,
    expiresAt: coupon.expiresAt || null,
  };

  return {
    ok: true,
    coupon: normalizedCoupon,
    discountAmount: calculateCouponDiscount(normalizedCoupon, subtotal),
  };
}

export const DEFAULT_STORE_SETTINGS = {
  freeShippingThreshold: 2999,
  flatShippingFee: 149,
  estimatedDeliveryTime: '3–5 business days',
  dispatchTime: 'Within 48 hours',
};

export const STORE_SETTINGS_GROQ_QUERY = `*[_id == "storeSettings"][0] {
  freeShippingThreshold,
  flatShippingFee,
  estimatedDeliveryTime,
  dispatchTime
}`;

function normalizeStoreSettings(doc) {
  if (!doc) return { ...DEFAULT_STORE_SETTINGS };
  const threshold = Number(doc.freeShippingThreshold);
  const fee = Number(doc.flatShippingFee);
  return {
    freeShippingThreshold:
      Number.isFinite(threshold) && threshold >= 0
        ? Math.round(threshold)
        : DEFAULT_STORE_SETTINGS.freeShippingThreshold,
    flatShippingFee:
      Number.isFinite(fee) && fee >= 0
        ? Math.round(fee)
        : DEFAULT_STORE_SETTINGS.flatShippingFee,
    estimatedDeliveryTime:
      (doc.estimatedDeliveryTime || '').trim() ||
      DEFAULT_STORE_SETTINGS.estimatedDeliveryTime,
    dispatchTime:
      (doc.dispatchTime || '').trim() || DEFAULT_STORE_SETTINGS.dispatchTime,
  };
}

/**
 * Fetch store shipping & delivery settings from Sanity (with safe defaults).
 */
export async function fetchStoreSettings() {
  if (!sanityClient) {
    return { ...DEFAULT_STORE_SETTINGS };
  }
  try {
    const doc = await sanityClient.fetch(STORE_SETTINGS_GROQ_QUERY);
    return normalizeStoreSettings(doc);
  } catch (error) {
    console.warn('[Sanity] Failed to fetch storeSettings; using defaults.', error);
    return { ...DEFAULT_STORE_SETTINGS };
  }
}
