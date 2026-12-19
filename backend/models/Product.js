const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 1000 },
    images: [{ type: String }],
  },
  { timestamps: true }
);

// Book-only metadata — present only on products sold as books
const bookSchema = new mongoose.Schema(
  {
    author: { type: String, default: '', trim: true },
    publisher: { type: String, default: '', trim: true },
    subject: { type: String, default: '', trim: true },
    previewUrl: { type: String, default: '' }, // "Ektu Pore Dekhun" sample PDF/link
    isbn: { type: String, default: '', trim: true },
    edition: { type: String, default: '', trim: true },
    pages: { type: Number, default: 0 },
    language: { type: String, default: '', trim: true },
    binding: { type: String, default: '', trim: true },
    wantToReadEnabled: { type: Boolean, default: false },
    wantToReadCount: { type: Number, default: 0 },
    badge: { type: String, default: '', trim: true }, // e.g. "Bestseller", "Clearance"
    savedAmount: { type: Number, default: 0 },
    promoCode: { type: String, default: '', trim: true, uppercase: true },
    offerEndsAt: { type: Date, default: null },
    lowStockNote: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    discountPrice: { type: Number, default: 0 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    images: [{ type: String }],
    stock: { type: Number, default: 0 },
    brand: { type: String, default: '', trim: true },
    sku: { type: String, default: '', trim: true },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    numReviews: { type: Number, default: 0 },
    sold: { type: Number, default: 0 },
    variations: [
      {
        name: { type: String }, // e.g. "Color", "Size"
        options: [{ type: String }],
        optionImages: { type: mongoose.Schema.Types.Mixed, default: {} }, // { "Black": "url" }
      },
    ],
    book: { type: bookSchema, default: undefined },
    featured: { type: Boolean, default: false },
    isNew: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text', brand: 'text' });
productSchema.index({ isActive: 1, category: 1 });
productSchema.index({ isActive: 1, featured: 1 });
productSchema.index({ isActive: 1, isNew: 1 });
productSchema.index({ isActive: 1, sold: -1 });
productSchema.index({ isActive: 1, createdAt: -1 });
productSchema.index({ isActive: 1, discountPrice: 1 });

module.exports = mongoose.model('Product', productSchema);
module.exports.Review = mongoose.model('Review', reviewSchema);
