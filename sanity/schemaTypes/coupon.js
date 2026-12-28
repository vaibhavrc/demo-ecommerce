import { defineField, defineType } from 'sanity';

export const couponType = defineType({
  name: 'coupon',
  title: 'Coupon',
  type: 'document',
  fields: [
    defineField({
      name: 'code',
      title: 'Coupon Code',
      type: 'string',
      description: 'Uppercase code customers enter in the cart (e.g. WELCOME10, FLAT500).',
      validation: (rule) =>
        rule
          .required()
          .min(2)
          .max(32)
          .regex(/^[A-Za-z0-9_-]+$/, {
            name: 'alphanumeric code',
            invert: false,
          })
          .error('Use letters, numbers, hyphens, or underscores only (no spaces).'),
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'string',
      description: 'Short label shown when applied (e.g. "10% off your first order").',
    }),
    defineField({
      name: 'discountType',
      title: 'Discount Type',
      type: 'string',
      options: {
        list: [
          { title: 'Percentage (%)', value: 'percentage' },
          { title: 'Fixed Amount (₹)', value: 'fixed' },
        ],
        layout: 'radio',
      },
      initialValue: 'percentage',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'discountValue',
      title: 'Discount Value',
      type: 'number',
      description: 'Enter percentage (1–100) or whole rupee amount (₹).',
      validation: (rule) =>
        rule
          .required()
          .positive()
          .custom((value, context) => {
            if (context.document?.discountType === 'percentage' && value > 100) {
              return 'Percentage discount cannot exceed 100%.';
            }
            return true;
          }),
    }),
    defineField({
      name: 'minOrderValue',
      title: 'Minimum Order Value (INR ₹)',
      type: 'number',
      description: 'Leave as 0 for no minimum cart subtotal.',
      initialValue: 0,
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: 'active',
      title: 'Active',
      type: 'boolean',
      description: 'Uncheck to disable this coupon immediately without deleting it.',
      initialValue: true,
    }),
    defineField({
      name: 'expiresAt',
      title: 'Expiry Date (Optional)',
      type: 'datetime',
      description: 'Coupon stops working automatically after this date and time.',
    }),
  ],
  preview: {
    select: {
      code: 'code',
      discountType: 'discountType',
      discountValue: 'discountValue',
      minOrderValue: 'minOrderValue',
      active: 'active',
    },
    prepare({ code, discountType, discountValue, minOrderValue, active }) {
      const valueText =
        discountType === 'percentage'
          ? `${discountValue || 0}% off`
          : `₹${Number(discountValue || 0).toLocaleString('en-IN')} off`;
      const minText = minOrderValue > 0 ? `Min ₹${Number(minOrderValue).toLocaleString('en-IN')}` : 'No minimum';
      const statusText = active ? 'Active' : 'Inactive';
      return {
        title: (code || 'UNTITLED').toUpperCase(),
        subtitle: `${valueText} · ${minText} · ${statusText}`,
      };
    },
  },
});
