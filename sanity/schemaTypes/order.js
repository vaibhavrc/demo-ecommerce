import { defineArrayMember, defineField, defineType } from 'sanity';

export const orderType = defineType({
  name: 'order',
  title: 'Order',
  type: 'document',
  fields: [
    defineField({
      name: 'orderNumber',
      title: 'Order Number / Receipt',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      options: {
        list: [
          { title: 'Pending Payment', value: 'pending' },
          { title: 'Paid', value: 'paid' },
          { title: 'Paid — Needs Review (Stock Conflict)', value: 'paid_needs_review' },
          { title: 'Failed', value: 'failed' },
          { title: 'Refunded', value: 'refunded' },
        ],
        layout: 'radio',
      },
      initialValue: 'pending',
    }),
    defineField({
      name: 'razorpayOrderId',
      title: 'Razorpay Order ID',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'razorpayPaymentId',
      title: 'Razorpay Payment ID',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'confirmedVia',
      title: 'Confirmed Via',
      type: 'string',
      options: {
        list: [
          { title: 'Checkout Verify API', value: 'verify_endpoint' },
          { title: 'Razorpay Webhook', value: 'webhook' },
        ],
      },
      readOnly: true,
    }),
    defineField({
      name: 'stockAdjusted',
      title: 'Stock Decremented',
      type: 'boolean',
      initialValue: false,
      readOnly: true,
    }),
    defineField({
      name: 'customer',
      title: 'Customer',
      type: 'object',
      fields: [
        defineField({ name: 'name', title: 'Name', type: 'string' }),
        defineField({ name: 'phone', title: 'Phone', type: 'string' }),
        defineField({ name: 'address', title: 'Delivery Address', type: 'text', rows: 3 }),
      ],
    }),
    defineField({
      name: 'items',
      title: 'Items',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({ name: 'productId', title: 'Product Document ID', type: 'string' }),
            defineField({ name: 'title', title: 'Title', type: 'string' }),
            defineField({ name: 'variant', title: 'Variant', type: 'string' }),
            defineField({ name: 'quantity', title: 'Quantity', type: 'number' }),
            defineField({ name: 'unitPrice', title: 'Unit Price (INR ₹)', type: 'number' }),
          ],
          preview: {
            select: {
              title: 'title',
              variant: 'variant',
              quantity: 'quantity',
              unitPrice: 'unitPrice',
            },
            prepare({ title, variant, quantity, unitPrice }) {
              return {
                title: `${title || 'Item'} (${variant || 'Default'})`,
                subtitle: `${quantity || 0} × ₹${Number(unitPrice || 0).toLocaleString('en-IN')}`,
              };
            },
          },
        }),
      ],
    }),
    defineField({ name: 'subtotal', title: 'Subtotal (INR ₹)', type: 'number', readOnly: true }),
    defineField({ name: 'couponCode', title: 'Coupon Code', type: 'string', readOnly: true }),
    defineField({
      name: 'discountAmount',
      title: 'Discount (INR ₹)',
      type: 'number',
      readOnly: true,
    }),
    defineField({
      name: 'shippingFee',
      title: 'Shipping Fee (INR ₹)',
      type: 'number',
      readOnly: true,
    }),
    defineField({
      name: 'estimatedDeliveryTime',
      title: 'Estimated Delivery Time',
      type: 'string',
      readOnly: true,
    }),
    defineField({ name: 'total', title: 'Grand Total (INR ₹)', type: 'number', readOnly: true }),
    defineField({ name: 'notes', title: 'Notes / Audit Log', type: 'text', rows: 3 }),
    defineField({ name: 'createdAt', title: 'Created At', type: 'datetime', readOnly: true }),
    defineField({ name: 'paidAt', title: 'Paid At', type: 'datetime', readOnly: true }),
  ],
  preview: {
    select: {
      customerName: 'customer.name',
      total: 'total',
      status: 'status',
      razorpayOrderId: 'razorpayOrderId',
      orderNumber: 'orderNumber',
    },
    prepare({ customerName, total, status, razorpayOrderId, orderNumber }) {
      const formattedTotal = Number.isFinite(total)
        ? `₹${total.toLocaleString('en-IN')}`
        : '₹0';
      const label = (status || 'pending').toUpperCase().replace(/_/g, ' ');
      return {
        title: `${customerName || 'Customer'} · ${formattedTotal}`,
        subtitle: `${label} · ${razorpayOrderId || orderNumber || 'No ID'}`,
      };
    },
  },
});
