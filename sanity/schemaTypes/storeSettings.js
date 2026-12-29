import { defineField, defineType } from 'sanity';

export const storeSettingsType = defineType({
  name: 'storeSettings',
  title: 'Store Settings',
  type: 'document',
  fields: [
    defineField({
      name: 'freeShippingThreshold',
      title: 'Free Shipping Threshold (INR ₹)',
      type: 'number',
      description:
        'Cart subtotal required for complimentary shipping (e.g. 2999). Set to 0 to make shipping free on all orders.',
      initialValue: 2999,
      validation: (rule) => rule.required().integer().min(0),
    }),
    defineField({
      name: 'flatShippingFee',
      title: 'Flat Shipping Fee (INR ₹)',
      type: 'number',
      description:
        'Shipping fee charged below the free shipping threshold (e.g. 149). Set to 0 for free shipping.',
      initialValue: 149,
      validation: (rule) => rule.required().integer().min(0),
    }),
    defineField({
      name: 'estimatedDeliveryTime',
      title: 'Approximate Delivery Time',
      type: 'string',
      description: 'Shown on product pages, cart drawer, checkout, and receipts (e.g. "3–5 business days").',
      initialValue: '3–5 business days',
      validation: (rule) => rule.required().min(2).max(80),
    }),
    defineField({
      name: 'dispatchTime',
      title: 'Dispatch Time',
      type: 'string',
      description: 'How quickly orders leave your studio (e.g. "Within 48 hours").',
      initialValue: 'Within 48 hours',
      validation: (rule) => rule.max(80),
    }),
  ],
  preview: {
    select: {
      threshold: 'freeShippingThreshold',
      fee: 'flatShippingFee',
      delivery: 'estimatedDeliveryTime',
    },
    prepare({ threshold, fee, delivery }) {
      const feeText = fee === 0 ? 'Free shipping' : `₹${Number(fee || 0).toLocaleString('en-IN')} flat`;
      const threshText =
        threshold > 0 ? `free over ₹${Number(threshold).toLocaleString('en-IN')}` : 'always free';
      return {
        title: 'Store Settings',
        subtitle: `${feeText} (${threshText}) · ${delivery || 'No delivery time'}`,
      };
    },
  },
});
