const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const Product = require('../models/Product');
const { Review } = require('../models/Product');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Public image upload (reviews, etc.)
// Vercel e local FS ephemeral — file gulo free image host e upload hoy
const onVercel = !!process.env.VERCEL;
const uploadDir = onVercel ? '/tmp/uploads' : path.join(__dirname, '..', 'uploads');
if (!onVercel && !fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const storage = onVercel
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: uploadDir,
      filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname.replace(/\s/g, '_')),
    });
const upload = multer({
  storage,
  limits: { fileSize: (onVercel ? 3 : 5) * 1024 * 1024 }, // Vercel e base64 fallback er jonno choto limit
  fileFilter: (req, file, cb) =>
    /jpeg|jpg|png|webp|gif/.test(file.mimetype) ? cb(null, true) : cb(new Error('Images only')),
});
async function uploadToCatbox(file) {
  try {
    const form = new FormData();
    form.append('reqtype', 'fileupload');
    form.append('fileToUpload', new Blob([file.buffer], { type: file.mimetype }), file.originalname);
    const r = await fetch('https://catbox.moe/user/api.php', { method: 'POST', body: form });
    const url = (await r.text()).trim();
    if (url.startsWith('http')) return url;
  } catch {}
  // Fallback: base64 data URL — DB te save hoye jay, kokhono haray na
  return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
}
router.post('/upload', upload.array('images', 4), async (req, res) => {
  try {
    const urls = onVercel
      ? await Promise.all((req.files || []).map(uploadToCatbox))
      : (req.files || []).map((f) => `/uploads/${f.filename}`);
    res.json({ images: urls });
  } catch (err) {
    res.status(500).json({ message: err.message });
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
      filter.category = cat ? cat._id : null;
    }
    const searchTerm = q || search;
    if (searchTerm) filter.$text = { $search: searchTerm };
    if (featured === 'true') filter.featured = true;
    if (isNew === 'true') filter.isNew = true;
    if (deals === 'true') filter.discountPrice = { $gt: 0 };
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

    const skip = (Number(page) - 1) * Number(limit);
    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name slug')
        .sort(sortObj)
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Product.countDocuments(filter),
    ]);

    res.json({
      products,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      totalPages: Math.ceil(total / Number(limit)),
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
      Product.find({ ...base, featured: true }).populate('category', 'name slug').sort({ createdAt: -1 }).limit(8).lean(),
      Product.find({ ...base, isNew: true }).populate('category', 'name slug').sort({ createdAt: -1 }).limit(8).lean(),
      Product.find(base).populate('category', 'name slug').sort({ sold: -1 }).limit(8).lean(),
      Product.find({ ...base, discountPrice: { $gt: 0 } }).populate('category', 'name slug').sort({ createdAt: -1 }).limit(8).lean(),
    ]);
    res.json({ featured, isNew, popular, deals });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/slug/:slug', async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug, isActive: true }).populate(
      'category',
      'name slug'
    );
    if (!product) return res.status(404).json({ message: 'Product not found' });
    const related = await Product.find({
      category: product.category._id,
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
    const product = await Product.findById(req.params.id).populate('category', 'name slug');
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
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
