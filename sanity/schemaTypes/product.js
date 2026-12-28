import { defineArrayMember, defineField, defineType } from 'sanity';

export const productType = defineType({
  name: 'product',
  title: 'Product',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (rule) => rule.required().min(2).max(120),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: {
        source: 'title',
        maxLength: 96,
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'price',
      title: 'Price (INR ₹)',
      type: 'number',
      description: 'Whole rupee amount shown on the storefront (e.g. 3499).',
      validation: (rule) => rule.required().integer().min(0),
    }),
    defineField({
      name: 'category',
      title: 'Category',
      type: 'string',
      options: {
        list: [
          { title: 'Apparel', value: 'Apparel' },
          { title: 'Homeware', value: 'Homeware' },
          { title: 'Living', value: 'Living' },
        ],
        layout: 'radio',
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'stockCount',
      title: 'Stock Count',
      type: 'number',
      description: '0 shows "Out of Stock", 1–3 shows "Low Stock", 4+ shows "In Stock".',
      initialValue: 10,
      validation: (rule) => rule.required().integer().min(0),
    }),
    defineField({
      name: 'variants',
      title: 'Variants',
      type: 'array',
      description: 'Options such as sizes ("S", "M", "L") or finishes ("Oat", "Charcoal").',
      of: [defineArrayMember({ type: 'string' })],
      validation: (rule) => rule.min(1),
    }),
    defineField({
      name: 'images',
      title: 'Product Images',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'image',
          options: {
            hotspot: true,
          },
          fields: [
            defineField({
              name: 'alt',
              title: 'Alternative Text',
              type: 'string',
            }),
          ],
        }),
      ],
      validation: (rule) => rule.required().min(1),
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      rows: 4,
      validation: (rule) => rule.required().min(10),
    }),
    defineField({
      name: 'featured',
      title: 'Featured on Home Page',
      type: 'boolean',
      initialValue: false,
    }),
  ],
  preview: {
    select: {
      title: 'title',
      price: 'price',
      category: 'category',
      stockCount: 'stockCount',
      media: 'images.0',
    },
    prepare({ title, price, category, stockCount, media }) {
      const formattedPrice = Number.isFinite(price)
        ? `₹${price.toLocaleString('en-IN')}`
        : 'No price';
      const stockLabel =
        stockCount === 0 ? 'Out of stock' : stockCount <= 3 ? `Low (${stockCount})` : `${stockCount} in stock`;
      return {
        title,
        subtitle: `${formattedPrice} · ${category || 'Uncategorized'} · ${stockLabel}`,
        media,
      };
    },
  },
});
