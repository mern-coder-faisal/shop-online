const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, unique: true, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        name: String,
        image: String,
        price: Number,
        qty: Number,
        variation: String,
      },
    ],
    subtotal: { type: Number, required: true },
    shippingCharge: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    total: { type: Number, required: true },
    paymentMethod: { type: String, enum: ['cod', 'bkash', 'nagad'], default: 'cod' },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
      default: 'pending',
    },
    statusHistory: [{ status: String, at: Date, _id: false }],
    note: { type: String, default: '' },
    adminNote: { type: String, default: '' },
    shippingAddress: {
      name: String,
      phone: String,
      address: String,
      city: String,
      area: String,
      zone: String, // 'inside' | 'outside'
    },
    courier: {
      provider: { type: String, default: '' },
      consignmentId: { type: String, default: '' },
      trackingCode: { type: String, default: '' },
      trackingLink: { type: String, default: '' },
      invoice: { type: String, default: '' },
      status: { type: String, default: '' },
      sentAt: { type: Date, default: null },
      fraud: {
        risk: { type: String, default: '' }, // low | medium | high
        deliveryRatio: Number,
        cancellationRatio: Number,
        volumeBand: String,
        checkedAt: { type: Date, default: null },
        raw: mongoose.Schema.Types.Mixed,
      },
    },
  },
  { timestamps: true }
);

orderSchema.index({ 'shippingAddress.phone': 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
