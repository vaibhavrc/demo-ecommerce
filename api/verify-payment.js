import crypto from 'node:crypto';
import { getSanityWriteClient } from './_lib/sanityServer.js';
import { fulfillOrderAtomically } from './_lib/fulfillOrder.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keySecret) {
    return res.status(503).json({
      verified: false,
      code: 'RAZORPAY_NOT_CONFIGURED',
      error: 'Razorpay secret key is not configured on the server.',
    });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ verified: false, error: 'Invalid JSON request body.' });
    }
  }

  const orderId = String(body?.razorpay_order_id || '');
  const paymentId = String(body?.razorpay_payment_id || '');
  const signature = String(body?.razorpay_signature || '');

  if (!orderId || !paymentId || !signature) {
    return res.status(400).json({
      verified: false,
      error: 'Missing Razorpay payment verification fields.',
    });
  }

  const expectedHex = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  const receivedBuf = Buffer.from(signature, 'utf8');

  const isValid =
    expectedBuf.length === receivedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, receivedBuf);

  if (!isValid) {
    return res.status(400).json({
      verified: false,
      error: 'Payment signature verification failed.',
    });
  }

  const sanityClient = getSanityWriteClient();
  if (!sanityClient) {
    return res.status(503).json({
      verified: false,
      code: 'SANITY_NOT_CONFIGURED',
      error: 'Sanity write credentials are missing on the server.',
    });
  }

  try {
    const result = await fulfillOrderAtomically({
      client: sanityClient,
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      confirmedVia: 'verify_endpoint',
    });

    return res.status(200).json({
      verified: true,
      orderId: result.orderId,
      paymentId: result.paymentId,
      status: result.status,
      alreadyFulfilled: result.alreadyFulfilled,
    });
  } catch (error) {
    console.error('[verify-payment] Order fulfillment error:', error);
    return res.status(500).json({
      verified: false,
      error:
        'Payment signature is valid, but recording the order failed. The Razorpay webhook will retry automatically.',
    });
  }
}
