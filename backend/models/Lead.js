const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true, index: true },
    name: { type: String, default: '' },
    items: [
      {
        name: String,
        slug: String,
        link: String,
        image: String,
        price: Number,
        qty: Number,
        variation: String,
      },
    ],
    total: { type: Number, default: 0 },
    documents: [{ type: String }], // uploaded doc image urls
    source: { type: String, enum: ['quick-order', 'checkout'], default: 'checkout' },
    status: { type: String, enum: ['new', 'ordered'], default: 'new', index: true },
    orderId: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Lead', leadSchema);
