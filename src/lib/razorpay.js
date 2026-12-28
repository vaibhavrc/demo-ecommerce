const RAZORPAY_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

let scriptPromise = null;

/**
 * Dynamically load Razorpay's checkout script once.
 */
export function loadRazorpayScript() {
  if (typeof window === 'undefined') {
    return Promise.resolve(false);
  }

  if (window.Razorpay) {
    return Promise.resolve(true);
  }

  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(true), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      scriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

async function postJson(url, payload) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const err = new Error(
      'Payment API endpoint is unavailable here. Deploy to Vercel (or run `npx vercel dev`) with your Razorpay test keys.'
    );
    err.code = 'API_UNAVAILABLE';
    throw err;
  }

  const data = await response.json();
  if (!response.ok) {
    const err = new Error(data?.error || 'Request failed. Please try again.');
    err.code = data?.code || 'REQUEST_FAILED';
    throw err;
  }

  return data;
}

/**
 * Ask the serverless backend to compute authoritative INR totals and create a Razorpay order.
 */
export async function createRazorpayOrder({ items, couponCode, customer }) {
  return postJson('/api/create-order', {
    items: items.map((entry) => ({
      productId: entry.productId,
      variant: entry.variant,
      quantity: entry.quantity,
    })),
    couponCode: couponCode || '',
    customer,
  });
}

/**
 * Verify the Razorpay HMAC signature on the serverless backend.
 */
export async function verifyRazorpayPayment(paymentResponse) {
  return postJson('/api/verify-payment', {
    razorpay_order_id: paymentResponse.razorpay_order_id,
    razorpay_payment_id: paymentResponse.razorpay_payment_id,
    razorpay_signature: paymentResponse.razorpay_signature,
  });
}
