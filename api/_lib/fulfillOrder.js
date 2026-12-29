import { orderDocId } from './sanityServer.js';

const MAX_TX_RETRIES = 3;

function isConflictError(error) {
  return (
    error?.statusCode === 409 ||
    error?.response?.statusCode === 409 ||
    String(error?.message || '').toLowerCase().includes('revision')
  );
}

/**
 * Atomically mark a Razorpay order as paid and decrement product stockCount in Sanity.
 * Uses optimistic concurrency (`ifRevisionId`) so simultaneous calls from
 * `/api/verify-payment` and `/api/razorpay-webhook` never double-decrement stock.
 */
export async function fulfillOrderAtomically({
  client,
  razorpayOrderId,
  razorpayPaymentId,
  confirmedVia,
  webhookNotes = null,
}) {
  const docId = orderDocId(razorpayOrderId);
  const now = new Date().toISOString();

  for (let attempt = 1; attempt <= MAX_TX_RETRIES; attempt += 1) {
    const order = await client.fetch(
      `*[_id == $id][0] {
        _id,
        _rev,
        orderNumber,
        status,
        stockAdjusted,
        razorpayOrderId,
        razorpayPaymentId,
        items,
        subtotal,
        couponCode,
        discountAmount,
        shippingFee,
        estimatedDeliveryTime,
        total,
        customer,
        notes
      }`,
      { id: docId }
    );

    if (!order) {
      // Order document wasn't created via /api/create-order (e.g., external payment).
      // Record a minimal audit entry so a captured payment is never silently lost.
      await client.createIfNotExists({
        _id: docId,
        _type: 'order',
        orderNumber: razorpayOrderId,
        status: 'paid_needs_review',
        razorpayOrderId,
        razorpayPaymentId,
        confirmedVia,
        stockAdjusted: false,
        notes:
          webhookNotes ||
          'Captured payment arrived with no matching pending order in Sanity. Review items and fulfill manually.',
        createdAt: now,
        paidAt: now,
      });

      return {
        fulfilled: true,
        alreadyFulfilled: false,
        status: 'paid_needs_review',
        orderId: razorpayOrderId,
        paymentId: razorpayPaymentId,
        order: null,
      };
    }

    // Idempotent exit: already marked paid and stock handled.
    if (
      (order.status === 'paid' && order.stockAdjusted) ||
      order.status === 'paid_needs_review'
    ) {
      return {
        fulfilled: true,
        alreadyFulfilled: true,
        status: order.status,
        orderId: razorpayOrderId,
        paymentId: order.razorpayPaymentId || razorpayPaymentId,
        order,
      };
    }

    // Aggregate quantities per Sanity product document ID.
    const qtyByProduct = new Map();
    for (const item of order.items || []) {
      const pid = item?.productId;
      const qty = Math.floor(Number(item?.quantity) || 0);
      if (!pid || qty <= 0) continue;
      qtyByProduct.set(pid, (qtyByProduct.get(pid) || 0) + qty);
    }

    const productIds = [...qtyByProduct.keys()];
    const products = productIds.length
      ? await client.fetch(
          `*[_type == "product" && _id in $ids] { _id, _rev, title, stockCount }`,
          { ids: productIds }
        )
      : [];

    const productMap = new Map(products.map((p) => [p._id, p]));
    const stockIssues = [];

    for (const [pid, qty] of qtyByProduct.entries()) {
      const product = productMap.get(pid);
      if (!product) {
        stockIssues.push(`Missing product ${pid} (needed ${qty})`);
        continue;
      }
      const available = Number.isFinite(Number(product.stockCount))
        ? Number(product.stockCount)
        : 0;
      if (available < qty) {
        stockIssues.push(
          `"${product.title}" had only ${available} in stock (ordered ${qty})`
        );
      }
    }

    const tx = client.transaction();

    if (stockIssues.length === 0) {
      tx.patch(order._id, {
        ifRevisionId: order._rev,
        set: {
          status: 'paid',
          stockAdjusted: true,
          razorpayPaymentId,
          confirmedVia,
          paidAt: now,
        },
      });

      for (const [pid, qty] of qtyByProduct.entries()) {
        const product = productMap.get(pid);
        tx.patch(product._id, {
          ifRevisionId: product._rev,
          dec: { stockCount: qty },
        });
      }
    } else {
      // Payment is captured, so keep an audit trail for manual refund/restock instead of failing.
      tx.patch(order._id, {
        ifRevisionId: order._rev,
        set: {
          status: 'paid_needs_review',
          stockAdjusted: false,
          razorpayPaymentId,
          confirmedVia,
          paidAt: now,
          notes: `Stock conflict at payment capture: ${stockIssues.join('; ')}.`,
        },
      });
    }

    try {
      await tx.commit();
      return {
        fulfilled: true,
        alreadyFulfilled: false,
        status: stockIssues.length === 0 ? 'paid' : 'paid_needs_review',
        stockIssues,
        orderId: razorpayOrderId,
        paymentId: razorpayPaymentId,
        order: {
          ...order,
          status: stockIssues.length === 0 ? 'paid' : 'paid_needs_review',
          razorpayPaymentId,
          paidAt: now,
        },
      };
    } catch (error) {
      if (isConflictError(error) && attempt < MAX_TX_RETRIES) {
        continue;
      }
      throw error;
    }
  }

  throw new Error('Could not complete atomic order transaction after retries.');
}
