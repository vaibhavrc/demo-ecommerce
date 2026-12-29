# Kora Studio — Minimalist E-Commerce Storefront Demo

A 5-page modern minimalist e-commerce storefront built with **Vite**, **React**, **Tailwind CSS v4**, **react-router-dom**, and **Sanity CMS** (`@sanity/client` + `@sanity/image-url`), priced in **INR (₹)**.

The storefront works out of the box on local mock data (`src/data/products.json`) and automatically switches to live Sanity GROQ queries once `VITE_SANITY_PROJECT_ID` is configured.

## Features

- **5 Routes**:
  - `/` — Home with editorial hero CTA, featured products grid (`featured === true`), and 3-column value proposition strip (Fast Shipping, Easy Returns, Secure Checkout).
  - `/shop` — Responsive catalog with category filter pills (`All`, `Apparel`, `Homeware`, `Living`), live search input, and URL query sync (`?category=...`).
  - `/product/:slug` — Image gallery switcher, INR price formatting, stock badge (`In Stock`, `Low Stock` when `<= 3`, `Out of Stock` when `0`), variant selector pills, quantity picker, and Add to Cart (disabled when out of stock).
  - `/about` — Brand story, mission statement, and craft pillars.
  - `/contact` — Contact form with client-side validation and simulated "Message Sent" state.
- **Global Components**:
  - Sticky responsive Navbar with live cart item count badge and mobile menu drawer.
  - Smooth slide-over Cart Drawer with free shipping progress indicator, variant labels, quantity `+/-` steppers, item removal, subtotal in `₹`, and Proceed to Checkout.
  - Checkout Modal (Demo Mode) collecting Name, Phone, and Address with validation, clearing the cart on confirmation, and displaying a receipt with a generated order ID (`KORA-YYYY-XXXX`).
  - Footer showing navigation links and live Sanity connection status.

## Running the Storefront

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Connecting Sanity CMS

Sanity integration lives in:

- [src/lib/sanityClient.js](src/lib/sanityClient.js) — Live `@sanity/client` + `createImageUrlBuilder` helper (`urlFor`), GROQ queries, product normalizer, and graceful fallback to `src/data/products.json`.
- [sanity/](sanity/) — Standalone Sanity Studio configuration, `product` schema matching the storefront (`sanity/schemaTypes/product.js`), and an idempotent seed script (`sanity/seed/import-seed.mjs`).

### Setup Steps

1. **Create a Sanity project** at [sanity.io/manage](https://www.sanity.io/manage) (or via `npx sanity init`).
2. **Add CORS origin** in your Sanity project settings (**API → CORS origins**) for:
   - `http://localhost:5173`
   - `http://127.0.0.1:5173`
   - (and your production domain when deployed)
3. **Configure storefront environment variables**:
   ```bash
   cp .env.example .env.local
   ```
   Fill in:
   ```env
   VITE_SANITY_PROJECT_ID=your_project_id
   VITE_SANITY_DATASET=production
   VITE_SANITY_API_VERSION=2025-01-01
   VITE_SANITY_USE_CDN=true
   ```
4. **Seed all 8 demo products and images into Sanity** (create an Editor API token in Sanity project settings first):
   ```powershell
   cd sanity
   npm install
   $env:SANITY_STUDIO_PROJECT_ID="your_project_id"
   $env:SANITY_STUDIO_DATASET="production"
   $env:SANITY_API_WRITE_TOKEN="your_write_token"
   npm run seed
   ```
5. **Run Sanity Studio** (to manage products, prices, stock counts, and images):
   ```powershell
   cd sanity
   npm run dev
   ```
6. **Restart the storefront dev server** (`npm run dev`). The footer will switch from `Mock catalog · Sanity CMS ready` to `Powered by Sanity CMS` and load products directly via GROQ.

## Razorpay Test Mode Checkout (Vercel Serverless)

Checkout uses three Vercel serverless functions so secret keys never reach the browser, prices/coupons are verified strictly against Sanity (fails closed with `503` if Sanity is unreachable), verified orders are saved in Sanity, and stock is decremented atomically with `ifRevisionId` transactions:

- `api/create-order.js` — Re-computes INR totals strictly from Sanity (no mock JSON fallback), creates the Razorpay order, and saves a `pending` order snapshot in Sanity.
- `api/verify-payment.js` — Verifies the `HMAC-SHA256` signature and atomically marks the order `paid` + decrements `stockCount`.
- `api/razorpay-webhook.js` — Verifies the raw-body `x-razorpay-signature` header for `payment.captured` and runs the same idempotent atomic fulfillment if the customer closes their tab early.

1. In [dashboard.razorpay.com](https://dashboard.razorpay.com), stay in **Test Mode** and go to **Account & Settings → API Keys → Generate Test Key**.
2. In **Account & Settings → Webhooks → Add New Webhook**:
   - **Webhook URL:** `https://<your-vercel-domain>/api/razorpay-webhook`
   - **Secret:** choose a strong secret string
   - **Active Events:** check **`payment.captured`**
3. In **Vercel → Project Settings → Environment Variables**, add (with **no** `VITE_` prefix on secrets):
   - `SANITY_API_WRITE_TOKEN` = your Sanity Editor write token
   - `RAZORPAY_KEY_ID` = `rzp_test_...`
   - `RAZORPAY_KEY_SECRET` = your test secret
   - `RAZORPAY_WEBHOOK_SECRET` = the exact webhook secret from step 2
4. Redeploy on Vercel. (`vercel.json` excludes `/api/` from the SPA rewrite.)
5. Test payments using UPI `success@razorpay` or Razorpay's test cards.

> To test `/api/*` routes locally, run `npx vercel dev` instead of `npm run dev`. If keys aren't configured yet, the modal lets you finish with **Complete as Demo Order Instead**.
