import { createClient } from '@sanity/client';

const projectId = process.env.SANITY_STUDIO_PROJECT_ID || process.env.VITE_SANITY_PROJECT_ID;
const dataset = process.env.SANITY_STUDIO_DATASET || process.env.VITE_SANITY_DATASET || 'production';
const token = process.env.SANITY_API_WRITE_TOKEN;

if (!projectId || !token) {
  console.error('Missing SANITY_STUDIO_PROJECT_ID (or VITE_SANITY_PROJECT_ID) or SANITY_API_WRITE_TOKEN.');
  process.exit(1);
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: '2025-01-01',
  token,
  useCdn: false,
});

async function seedSettings() {
  const doc = {
    _id: 'storeSettings',
    _type: 'storeSettings',
    freeShippingThreshold: 2999,
    flatShippingFee: 149,
    estimatedDeliveryTime: '3–5 business days',
    dispatchTime: 'Within 48 hours',
  };
  await client.createIfNotExists(doc);
  console.log('Store Settings singleton ready in Sanity:', doc);
}

seedSettings().catch((err) => {
  console.error('Settings seed failed:', err.message);
  process.exit(1);
});
