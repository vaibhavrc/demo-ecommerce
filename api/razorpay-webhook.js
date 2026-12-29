import crypto from 'node:crypto';
import { getSanityWriteClient } from './_lib/sanityServer.js';
import { fulfillOrderAtomically } from './_lib/fulfillOrder.js';

// Disable Vercel's default JSON body parsing so we verify the exact raw payload bytes.
export const config = {
  api: {
    bodyParser: false,
  },
};

async function readRawBody(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body, 'utf8');

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk);
  }
  return Buffer.concat(chunks);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
  if (!webhookSecret) {
    return res.status(503).json({
      code: 'WEBHOOK_NOT_CONFIGURED',
      error: 'RAZORPAY_WEBHOOK_SECRET is not configured on the server.',
    });
  }

  const signature = String(req.headers['x-razorpay-signature'] || '');
  if (!signature) {
    return res.status(400).json({ error: 'Missing x-razorpay-signature header.' });
  }

  const rawBody = await readRawBody(req);
  const expectedHex = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  const receivedBuf = Buffer.from(signature, 'utf8');

  const isValid =
    expectedBuf.length === receivedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, receivedBuf);

  if (!isValid) {
    return res.status(400).json({ error: 'Invalid webhook signature.' });
  }

  let event;
  try {
    event = JSON.parse(rawBody.toString('utf8'));
  } catch {
    return res.status(400).json({ error: 'Invalid webhook JSON payload.' });
  }

  const eventType = event?.event;

  if (eventType !== 'payment.captured') {
    return res.status(200).json({ received: true, ignored: eventType || 'unknown' });
  }

  const payment = event?.payload?.payment?.entity;
  const razorpayOrderId = String(payment?.order_id || '');
  const razorpayPaymentId = String(payment?.id || '');

  if (!razorpayOrderId || !razorpayPaymentId) {
    return res.status(400).json({ error: 'Webhook payload missing payment order_id or id.' });
  }

  const sanityClient = getSanityWriteClient();
  if (!sanityClient) {
    return res.status(503).json({
      code: 'SANITY_NOT_CONFIGURED',
      error: 'Sanity write credentials are missing on the server.',
    });
  }

  try {
    const result = await fulfillOrderAtomically({
      client: sanityClient,
      razorpayOrderId,
      razorpayPaymentId,
      confirmedVia: 'webhook',
      webhookNotes: `Recorded via payment.captured webhook (₹${(Number(payment.amount) || 0) / 100}).`,
    });

    return res.status(200).json({
      received: true,
      fulfilled: result.fulfilled,
      alreadyFulfilled: result.alreadyFulfilled,
      status: result.status,
      orderId: result.orderId,
      paymentId: result.paymentId,
    });
  } catch (error) {
    console.error('[razorpay-webhook] Atomic fulfillment failed:', error);
    // Return 500 so Razorpay automatically retries the webhook.
    return res.status(500).json({ error: 'Failed to fulfill order; will retry.' });
  }
}
