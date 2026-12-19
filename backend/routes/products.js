const express = require('express');
const Product = require('../models/Product');
const { Review } = require('../models/Product');
const { protect } = require('../middleware/auth');

const router = express.Router();

const { makeUpload, saveFile } = require('../lib/media');
const upload = makeUpload({ maxMb: 4 });

router.post('/upload', protect, upload.array('images', 4), async (req, res, next) => {
  try {
    const urls = await Promise.all((req.files || []).map((f) => saveFile(f)));
    res.json({ images: urls });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res) => {
  try {
    const {
      category,
      q,
      search,
      sort,
      min,
      max,
      minPrice,
      maxPrice,
      featured,
      isNew,
      deals,
      minRating,
      page = 1,
      limit = 12,
    } = req.query;

    const filter = { isActive: true };
    if (category) {
      const Category = require('../models/Category');
      let cat = await Category.findOne({ slug: category }).select('_id');
      if (!cat && /^[a-f0-9]{24}$/i.test(category)) {
        cat = await Category.findById(category).select('_id');
      }
      if (cat) {
        // Parent categories also match products filed under their sub-categories
        const kids = await Category.find({ parent: cat._id, isActive: true }).select('_id').lean();
        filter.category = { $in: [cat._id, ...kids.map((k) => k._id)] };
      } else {
        filter.category = null;
      }
    }
    const searchTerm = q || search;
    if (searchTerm) filter.$text = { $search: searchTerm };
    if (featured === 'true') filter.featured = true;
    if (isNew === 'true') filter.isNew = true;
    if (deals === 'true') filter.discountPrice = { $gt: 0 };
    if (minRating) filter.rating = { $gte: Number(minRating) };
    const minP = min || minPrice;
    const maxP = max || maxPrice;
    if (minP || maxP) {
      filter.price = {};
      if (minP) filter.price.$gte = Number(minP);
      if (maxP) filter.price.$lte = Number(maxP);
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { price: 1 };
    else if (sort === 'price_desc') sortObj = { price: -1 };
    else if (sort === 'rating') sortObj = { rating: -1, sold: -1 };
    else if (sort === 'popular') sortObj = { sold: -1 };

    const lim = Math.min(60, Math.max(1, parseInt(limit) || 12));
    const pg = Math.max(1, parseInt(page) || 1);
    const skip = (pg - 1) * lim;
    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name slug')
        .sort(sortObj)
        .skip(skip)
        .limit(lim)
        .lean(),
      Product.countDocuments(filter),
    ]);

    res.json({
      products,
      total,
      page: pg,
      pages: Math.ceil(total / lim),
      totalPages: Math.ceil(total / lim),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Home page — all product sections in ONE request
router.get('/home', async (req, res) => {
  try {
    const base = { isActive: true };
    const [featured, isNew, popular, deals] = await Promise.all([
      Product.find({ ...base, featured: true }).populate('category', 'name slug').sort({ createdAt: -1 }).limit(10).lean(),
      Product.find({ ...base, isNew: true }).populate('category', 'name slug').sort({ createdAt: -1 }).limit(10).lean(),
      Product.find(base).populate('category', 'name slug').sort({ sold: -1 }).limit(10).lean(),
      Product.find({ ...base, discountPrice: { $gt: 0 } }).populate('category', 'name slug').sort({ createdAt: -1 }).limit(10).lean(),
    ]);
    // Up to 4 categories with their best sellers, for the "shop by department" rows
    const Category = require('../models/Category');
    const cats = await Category.find({ isActive: { $ne: false }, parent: null }).sort({ order: 1, createdAt: 1 }).limit(12).lean();
    const byCategory = (
      await Promise.all(
        cats.map(async (c) => ({
          category: { _id: c._id, name: c.name, slug: c.slug, image: c.image },
          products: await Product.find({ ...base, category: c._id }).sort({ sold: -1 }).limit(10).lean(),
        }))
      )
    )
      .filter((g) => g.products.length >= 4)
      .slice(0, 4);
    // Books showcase: sub-categories under "Books" with up to 4 products each
    // (powers the homepage Books carousel — only populated sub-categories are sent)
    let books = [];
    const booksCat = await Category.findOne({ slug: 'books', isActive: true }).select('_id').lean();
    if (booksCat) {
      const subs = await Category.find({ parent: booksCat._id, isActive: true }).sort({ order: 1, name: 1 }).lean();
      books = (
        await Promise.all(
          subs.map(async (s) => ({
            category: { _id: s._id, name: s.name, slug: s.slug, image: s.image },
            products: await Product.find({ ...base, category: s._id }).sort({ sold: -1 }).limit(4).lean(),
          }))
        )
      )
        .filter((g) => g.products.length > 0)
        .slice(0, 8);
    }
    res.set('Cache-Control', 'public, max-age=60');
    res.json({ featured, isNew, popular, deals, byCategory, books });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/slug/:slug', async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug, isActive: true }).populate({
      path: 'category',
      select: 'name slug',
      populate: { path: 'parent', select: 'name slug' },
    });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    // Sub-category products (e.g. Books > Fiction) get suggestions from all sibling sub-categories too
    const Category = require('../models/Category');
    const parentId = product.category?.parent?._id || product.category?.parent;
    let catIds = product.category ? [product.category._id] : [];
    if (parentId) {
      const sibs = await Category.find({ parent: parentId, isActive: true }).select('_id').lean();
      catIds = [...new Set([parentId, ...catIds, ...sibs.map((s) => s._id)])];
    }
    const related = await Product.find({
      category: { $in: catIds },
      _id: { $ne: product._id },
      isActive: true,
    })
      .limit(8)
      .sort({ sold: -1 });
    res.json({ product, related });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate({
      path: 'category',
      select: 'name slug',
      populate: { path: 'parent', select: 'name slug' },
    });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// "I want to read this" — bumps the book's interest counter
router.post('/:id/want-to-read', async (req, res) => {
  try {
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, isActive: true },
      { $inc: { 'book.wantToReadCount': 1 } },
      { new: true }
    ).select('book');
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json({ count: product.book?.wantToReadCount || 0 });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Reviews for a product
router.get('/:id/reviews', async (req, res) => {
  try {
    const reviews = await Review.find({ product: req.params.id })
      .populate('user', 'name')
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Submit a review (logged in users)
router.post('/:id/reviews', protect, async (req, res) => {
  try {
    const { rating, comment, images } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be 1-5' });
    }
    const existing = await Review.findOne({ product: product._id, user: req.user._id });
    if (existing) {
      existing.rating = rating;
      existing.comment = comment || '';
      existing.images = Array.isArray(images) ? images.slice(0, 4) : [];
      await existing.save();
    } else {
      await Review.create({
        product: product._id, user: req.user._id, rating,
        comment, images: Array.isArray(images) ? images.slice(0, 4) : [],
      });
    }
    // Recalculate rating
    const agg = await Review.aggregate([
      { $match: { product: product._id } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    product.rating = +(agg[0]?.avg || 0).toFixed(1);
    product.numReviews = agg[0]?.count || 0;
    await product.save();
    res.status(201).json({ message: 'Review submitted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
