import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@sanity/client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const couponsPath = path.join(rootDir, 'src', 'data', 'coupons.json');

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

const coupons = JSON.parse(fs.readFileSync(couponsPath, 'utf8'));

async function seedCoupons() {
  console.log(`Seeding ${coupons.length} sample coupons into Sanity (${projectId}/${dataset})...`);
  for (const coupon of coupons) {
    const doc = {
      _id: coupon.id,
      _type: 'coupon',
      code: coupon.code.toUpperCase(),
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minOrderValue: coupon.minOrderValue || 0,
      active: Boolean(coupon.active),
      ...(coupon.expiresAt ? { expiresAt: coupon.expiresAt } : {}),
    };
    await client.createOrReplace(doc);
    console.log(`Upserted coupon: ${doc.code} (${doc._id})`);
  }
  console.log('Done! Sample coupons are now live in Sanity.');
}

seedCoupons().catch((err) => {
  console.error('Coupon seed failed:', err.message);
  process.exit(1);
});
