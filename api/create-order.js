import { getSanityWriteClient, orderDocId } from './_lib/sanityServer.js';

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

  const sanityClient = getSanityWriteClient();
  if (!sanityClient) {
    return res.status(503).json({
      code: 'SANITY_NOT_CONFIGURED',
      error:
        'Sanity server credentials are missing. Ensure VITE_SANITY_PROJECT_ID and SANITY_API_WRITE_TOKEN are configured on the server.',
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

  // Fail closed: fetch authoritative product data directly from Sanity (no mock fallback).
  let catalog;
  try {
    catalog = await sanityClient.fetch(
      `*[_type == "product"] { "id": _id, title, price, stockCount }`
    );
  } catch (error) {
    console.error('[create-order] Sanity catalog unreachable:', error.message);
    return res.status(503).json({
      code: 'CATALOG_UNAVAILABLE',
      error: 'Unable to verify live product prices right now. Please try again shortly.',
    });
  }

  if (!Array.isArray(catalog) || catalog.length === 0) {
    return res.status(503).json({
      code: 'CATALOG_UNAVAILABLE',
      error: 'Product catalog is temporarily unavailable. Please try again shortly.',
    });
  }

  const catalogMap = new Map(catalog.map((doc) => [doc.id, doc]));

  let subtotal = 0;
  const orderItems = [];
  const requestedQtyByProduct = new Map();

  for (const line of items) {
    const qty = Math.floor(Number(line?.quantity) || 0);
    if (qty <= 0) {
      return res.status(400).json({ error: 'Invalid item quantity.' });
    }

    const rawId = String(line?.productId || '');
    const product = catalogMap.get(rawId);
    if (!product) {
      return res.status(400).json({ error: 'One or more products are no longer available.' });
    }

    const cumulativeQty = (requestedQtyByProduct.get(product.id) || 0) + qty;
    requestedQtyByProduct.set(product.id, cumulativeQty);

    const stock = Number.isFinite(Number(product.stockCount)) ? Number(product.stockCount) : 0;
    if (stock <= 0 || cumulativeQty > stock) {
      return res.status(400).json({
        error: `"${product.title}" does not have enough stock (${stock} available).`,
      });
    }

    const unitPrice = Number(product.price);
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      return res.status(503).json({
        code: 'INVALID_PRICE',
        error: `Price verification failed for "${product.title}".`,
      });
    }

    subtotal += unitPrice * qty;
    orderItems.push({
      _key: `${product.id}-${orderItems.length}`,
      productId: product.id,
      title: product.title,
      variant: String(line?.variant || 'Default').slice(0, 60),
      quantity: qty,
      unitPrice,
    });
  }

  const normalizedCouponCode = String(body?.couponCode || '').trim().toUpperCase();
  let appliedCouponCode = null;
  let discountAmount = 0;

  if (normalizedCouponCode) {
    let coupon;
    try {
      coupon = await sanityClient.fetch(
        `*[_type == "coupon" && upper(code) == upper($code)][0] {
          "id": _id,
          code,
          discountType,
          discountValue,
          minOrderValue,
          active,
          expiresAt
        }`,
        { code: normalizedCouponCode }
      );
    } catch (error) {
      console.error('[create-order] Sanity coupon lookup failed:', error.message);
      return res.status(503).json({
        code: 'COUPON_CHECK_UNAVAILABLE',
        error: 'Unable to verify coupon right now. Please try again shortly.',
      });
    }

    discountAmount = computeDiscount(coupon, subtotal);
    if (discountAmount > 0 && coupon?.code) {
      appliedCouponCode = coupon.code.toUpperCase();
    }
  }

  // Fail closed: fetch authoritative shipping & delivery settings from Sanity.
  let settingsDoc;
  try {
    settingsDoc = await sanityClient.fetch(
      `*[_id == "storeSettings"][0] {
        freeShippingThreshold,
        flatShippingFee,
        estimatedDeliveryTime,
        dispatchTime
      }`
    );
  } catch (error) {
    console.error('[create-order] Sanity storeSettings lookup failed:', error.message);
    return res.status(503).json({
      code: 'SETTINGS_UNAVAILABLE',
      error: 'Unable to verify shipping settings right now. Please try again shortly.',
    });
  }

  if (
    !settingsDoc ||
    !Number.isFinite(Number(settingsDoc.freeShippingThreshold)) ||
    !Number.isFinite(Number(settingsDoc.flatShippingFee)) ||
    Number(settingsDoc.freeShippingThreshold) < 0 ||
    Number(settingsDoc.flatShippingFee) < 0
  ) {
    return res.status(503).json({
      code: 'SETTINGS_UNAVAILABLE',
      error: 'Store shipping settings are not published in Sanity yet.',
    });
  }

  const freeShippingThreshold = Math.round(Number(settingsDoc.freeShippingThreshold));
  const flatShippingFee = Math.round(Number(settingsDoc.flatShippingFee));
  const estimatedDeliveryTime =
    String(settingsDoc.estimatedDeliveryTime || '').trim() || '3–5 business days';

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  let shippingFee = 0;
  if (subtotal > 0 && flatShippingFee > 0 && freeShippingThreshold > 0) {
    shippingFee = subtotal >= freeShippingThreshold ? 0 : flatShippingFee;
  }
  const totalINR = discountedSubtotal + shippingFee;

  if (totalINR < 1) {
    return res.status(400).json({ error: 'Order total must be at least ₹1 for online payment.' });
  }

  const customer = {
    name: String(body?.customer?.name || '').trim().slice(0, 120),
    phone: String(body?.customer?.phone || '').trim().slice(0, 30),
    address: String(body?.customer?.address || '').trim().slice(0, 500),
  };

  const amountInPaise = Math.round(totalINR * 100);
  const receipt = `kora_${Date.now().toString(36)}`.slice(0, 40);

  let rzpOrder;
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
          customerName: customer.name,
          customerPhone: customer.phone,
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
    rzpOrder = data;
  } catch (error) {
    console.error('[create-order] Could not reach Razorpay:', error.message);
    return res.status(500).json({ error: 'Could not reach Razorpay. Please try again.' });
  }

  // Persist pending order snapshot so webhook & verify endpoint share exact items/prices.
  try {
    await sanityClient.createIfNotExists({
      _id: orderDocId(rzpOrder.id),
      _type: 'order',
      orderNumber: rzpOrder.receipt || receipt,
      status: 'pending',
      razorpayOrderId: rzpOrder.id,
      stockAdjusted: false,
      customer,
      items: orderItems,
      subtotal,
      couponCode: appliedCouponCode || '',
      discountAmount,
      shippingFee,
      estimatedDeliveryTime,
      total: totalINR,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[create-order] Failed to save pending order to Sanity:', error.message);
    return res.status(503).json({
      code: 'ORDER_PERSIST_FAILED',
      error: 'Unable to initialize your order record. Please try again.',
    });
  }

  return res.status(200).json({
    orderId: rzpOrder.id,
    amount: rzpOrder.amount,
    currency: rzpOrder.currency || 'INR',
    keyId,
    receipt: rzpOrder.receipt || receipt,
    subtotal,
    couponCode: appliedCouponCode,
    discountAmount,
    shippingFee,
    estimatedDeliveryTime,
    total: totalINR,
  });
}
