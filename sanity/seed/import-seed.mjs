import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@sanity/client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const productsPath = path.join(rootDir, 'src', 'data', 'products.json');
const publicDir = path.join(rootDir, 'public');

const projectId = process.env.SANITY_STUDIO_PROJECT_ID || process.env.VITE_SANITY_PROJECT_ID;
const dataset = process.env.SANITY_STUDIO_DATASET || process.env.VITE_SANITY_DATASET || 'production';
const token = process.env.SANITY_API_WRITE_TOKEN;

if (!projectId || !token) {
  console.error(
    'Missing required env vars.\n' +
      'Set SANITY_STUDIO_PROJECT_ID (or VITE_SANITY_PROJECT_ID) and SANITY_API_WRITE_TOKEN before running this script.\n' +
      'Example:\n' +
      '  $env:SANITY_STUDIO_PROJECT_ID="abc12345"\n' +
      '  $env:SANITY_API_WRITE_TOKEN="sk..."\n' +
      '  npm run seed'
  );
  process.exit(1);
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: '2025-01-01',
  token,
  useCdn: false,
});

const products = JSON.parse(fs.readFileSync(productsPath, 'utf8'));
const uploadedAssets = new Map();

async function uploadImageOnce(relativeWebPath) {
  if (uploadedAssets.has(relativeWebPath)) {
    return uploadedAssets.get(relativeWebPath);
  }
  const diskPath = path.join(publicDir, relativeWebPath.replace(/^\//, ''));
  if (!fs.existsSync(diskPath)) {
    throw new Error(`Image file not found: ${diskPath}`);
  }
  const filename = path.basename(diskPath);
  const asset = await client.assets.upload('image', fs.createReadStream(diskPath), {
    filename,
  });
  uploadedAssets.set(relativeWebPath, asset._id);
  console.log(`Uploaded image: ${filename} -> ${asset._id}`);
  return asset._id;
}

async function seed() {
  console.log(`Seeding ${products.length} products into Sanity (${projectId}/${dataset})...`);

  for (const product of products) {
    const imageRefs = [];
    for (let i = 0; i < (product.images || []).length; i += 1) {
      const assetId = await uploadImageOnce(product.images[i]);
      imageRefs.push({
        _type: 'image',
        _key: `${product.id}-img-${i}`,
        alt: `${product.title} view ${i + 1}`,
        asset: {
          _type: 'reference',
          _ref: assetId,
        },
      });
    }

    const doc = {
      _id: `product-${product.id}`,
      _type: 'product',
      title: product.title,
      slug: {
        _type: 'slug',
        current: product.slug,
      },
      price: product.price,
      category: product.category,
      stockCount: product.stockCount,
      variants: product.variants,
      images: imageRefs,
      description: product.description,
      featured: Boolean(product.featured),
    };

    await client.createOrReplace(doc);
    console.log(`Upserted product: ${product.title} (${doc._id})`);
  }

  console.log('Done! All 8 products and images are now live in Sanity.');
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
