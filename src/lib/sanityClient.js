import { createClient } from '@sanity/client';
import { createImageUrlBuilder } from '@sanity/image-url';
import mockProducts from '../data/products.json';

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
