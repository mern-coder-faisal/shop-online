const mongoose = require('mongoose');

// A dedicated ad landing page built from one or more existing products.
// Product data is never copied — pages reference products and render live data.
const landingPageSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    type: { type: String, enum: ['single', 'bundle'], default: 'single' },
    productIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    status: { type: String, enum: ['active', 'disabled'], default: 'active', index: true },

    // Editable campaign content — product fields always come from Product docs
    headline: { type: String, default: '', trim: true },
    subheadline: { type: String, default: '', trim: true },
    announcement: { type: String, default: '', trim: true },
    ctaText: { type: String, default: 'অর্ডার করুন', trim: true },
    description: { type: String, default: '', trim: true },
    offerText: { type: String, default: '', trim: true },
    productOrder: [{ type: mongoose.Schema.Types.ObjectId }], // display order override
    pixelId: { type: String, default: '', trim: true }, // optional LP-specific Meta pixel

    // LP-only overrides — never touch the product record
    heroImage: { type: String, default: '', trim: true }, // custom hero image URL
    extraImages: [{ type: String }], // extra gallery images appended after product images
    reviews: [
      {
        name: { type: String, default: '', trim: true },
        rating: { type: Number, default: 5, min: 1, max: 5 },
        text: { type: String, default: '', trim: true },
        image: { type: String, default: '', trim: true }, // screenshot or uploaded photo
      },
    ],

    stats: {
      views: { type: Number, default: 0 },
      orders: { type: Number, default: 0 },
      revenue: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('LandingPage', landingPageSchema);
