import { createClient } from '@sanity/client';

/**
 * Resolve Sanity connection config from server environment variables.
 */
export function getSanityEnv() {
  const projectId = (
    process.env.VITE_SANITY_PROJECT_ID ||
    process.env.SANITY_PROJECT_ID ||
    process.env.SANITY_STUDIO_PROJECT_ID ||
    ''
  ).trim();

  const dataset = (
    process.env.VITE_SANITY_DATASET ||
    process.env.SANITY_DATASET ||
    process.env.SANITY_STUDIO_DATASET ||
    'production'
  ).trim();

  const apiVersion = (process.env.VITE_SANITY_API_VERSION || '2025-01-01').trim();
  const token = (process.env.SANITY_API_WRITE_TOKEN || '').trim();

  return { projectId, dataset, apiVersion, token };
}

/**
 * Build a non-CDN Sanity client authenticated with a write token.
 * Returns null if required env vars are missing so callers fail closed (503).
 */
export function getSanityWriteClient() {
  const { projectId, dataset, apiVersion, token } = getSanityEnv();
  if (!projectId || !token) return null;

  return createClient({
    projectId,
    dataset,
    apiVersion,
    token,
    useCdn: false,
  });
}

/**
 * Build a deterministic Sanity document ID for a Razorpay order ID.
 */
export function orderDocId(razorpayOrderId) {
  return `order-${String(razorpayOrderId).replace(/[^A-Za-z0-9_-]/g, '')}`;
}
