import fs from 'node:fs';
import { createClient } from '@sanity/client';

const FREE_SHIPPING_THRESHOLD = 2999;
const FLAT_SHIPPING_FEE = 149;

function loadFallbackProducts() {
  const raw = fs.readFileSync(new URL('../src/data/products.json', import.meta.url), 'utf8');
  return JSON.parse(raw);
}

function loadFallbackCoupons() {
  const raw = fs.readFileSync(new URL('../src/data/coupons.json', import.meta.url), 'utf8');
  return JSON.parse(raw);
}

function getSanityClient() {
  const projectId = (
    process.env.VITE_SANITY_PROJECT_ID ||
    process.env.SANITY_PROJECT_ID ||
    process.env.SANITY_STUDIO_PROJECT_ID ||
    ''
  ).trim();
  if (!projectId) return null;

  return createClient({
    projectId,
    dataset: (
      process.env.VITE_SANITY_DATASET ||
      process.env.SANITY_DATASET ||
      'production'
    ).trim(),
    apiVersion: (process.env.VITE_SANITY_API_VERSION || '2025-01-01').trim(),
    useCdn: false,
  });
}

async function fetchAuthoritativeProducts(client) {
  if (!client) return loadFallbackProducts();
  try {
    const docs = await client.fetch(
      `*[_type == "product"] { "id": _id, title, price, stockCount }`
    );
    if (Array.isArray(docs) && docs.length > 0) return docs;
  } catch (error) {
    console.warn('[create-order] Sanity product fetch failed, using fallback:', error.message);
  }
  return loadFallbackProducts();
}

async function fetchAuthoritativeCoupon(client, normalizedCode) {
  if (!normalizedCode) return null;
  if (!client) {
    return (
      loadFallbackCoupons().find((c) => c.code.toUpperCase() === normalizedCode) || null
    );
  }
  try {
    return await client.fetch(
      `*[_type == "coupon" && upper(code) == upper($code)][0] {
        "id": _id,
        code,
        discountType,
        discountValue,
        minOrderValue,
        active,
        expiresAt
      }`,
      { code: normalizedCode }
    );
  } catch (error) {
    console.warn('[create-order] Sanity coupon fetch failed, using fallback:', error.message);
    return (
      loadFallbackCoupons().find((c) => c.code.toUpperCase() === normalizedCode) || null
    );
  }
}

function computeDiscount(coupon, subtotal) {
  if (!coupon || subtotal <= 0) return 0;
  if (coupon.active === false) return 0;
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) return 0;
  if (subtotal < (Number(coupon.minOrderValue) || 0)) return 0;

  const rawValue = Math.max(0, Number(coupon.discountValue) || 0);
  const amount =
    coupon.discountType === 'percentage'
      ? Math.round((subtotal * Math.min(100, rawValue)) / 100)
      : Math.round(rawValue);

  return Math.min(subtotal, amount);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();

  if (!keyId || !keySecret) {
    return res.status(503).json({
      code: 'RAZORPAY_NOT_CONFIGURED',
      error:
        'Razorpay keys are not configured on the server yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Vercel Environment Variables.',
    });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
  }

  const items = Array.isArray(body?.items) ? body.items : [];
  if (items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty.' });
  }

  const client = getSanityClient();
  const catalog = await fetchAuthoritativeProducts(client);

  // Match catalog entries by Sanity `_id` or local fallback `id` (handling `product-prod-01` vs `prod-01`).
  const catalogMap = new Map();
  for (const doc of catalog) {
    catalogMap.set(doc.id, doc);
    if (typeof doc.id === 'string' && doc.id.startsWith('product-')) {
      catalogMap.set(doc.id.replace(/^product-/, ''), doc);
    }
  }

  let subtotal = 0;
  for (const line of items) {
    const qty = Math.floor(Number(line?.quantity) || 0);
    if (qty <= 0) {
      return res.status(400).json({ error: 'Invalid item quantity.' });
    }
    const product = catalogMap.get(line?.productId);
    if (!product) {
      return res.status(400).json({ error: 'One or more products are no longer available.' });
    }
    const stock = Number.isFinite(Number(product.stockCount)) ? Number(product.stockCount) : 0;
    if (stock <= 0 || qty > stock) {
      return res.status(400).json({
        error: `"${product.title}" does not have enough stock (${stock} available).`,
      });
    }
    subtotal += Number(product.price) * qty;
  }

  const normalizedCouponCode = (body?.couponCode || '').trim().toUpperCase();
  let appliedCouponCode = null;
  let discountAmount = 0;

  if (normalizedCouponCode) {
    const coupon = await fetchAuthoritativeCoupon(client, normalizedCouponCode);
    discountAmount = computeDiscount(coupon, subtotal);
    if (discountAmount > 0 && coupon?.code) {
      appliedCouponCode = coupon.code.toUpperCase();
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0 ? 0 : FLAT_SHIPPING_FEE;
  const totalINR = discountedSubtotal + shippingFee;

  if (totalINR < 1) {
    return res.status(400).json({ error: 'Order total must be at least ₹1 for online payment.' });
  }

  const amountInPaise = Math.round(totalINR * 100);
  const receipt = `kora_${Date.now().toString(36)}`.slice(0, 40);

  try {
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: 'INR',
        receipt,
        notes: {
          customerName: String(body?.customer?.name || '').slice(0, 100),
          customerPhone: String(body?.customer?.phone || '').slice(0, 30),
          couponCode: appliedCouponCode || '',
        },
      }),
    });

    const data = await rzpResponse.json();
    if (!rzpResponse.ok) {
      console.error('[create-order] Razorpay API error:', data?.error || data);
      return res.status(502).json({
        error: data?.error?.description || 'Failed to create Razorpay order.',
      });
    }

    return res.status(200).json({
      orderId: data.id,
      amount: data.amount,
      currency: data.currency || 'INR',
      keyId,
      receipt: data.receipt || receipt,
      subtotal,
      couponCode: appliedCouponCode,
      discountAmount,
      shippingFee,
      total: totalINR,
    });
  } catch (error) {
    console.error('[create-order] Unexpected error:', error);
    return res.status(500).json({ error: 'Could not reach Razorpay. Please try again.' });
  }
}
