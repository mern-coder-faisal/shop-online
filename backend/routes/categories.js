const express = require('express');
const Category = require('../models/Category');
const Product = require('../models/Product');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ order: 1, name: 1 });
    res.json(categories);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:slug', async (req, res) => {
  try {
    const category = await Category.findOne({ slug: req.params.slug, isActive: true });
    if (!category) return res.status(404).json({ message: 'Category not found' });
    // Parent categories also list products filed under their sub-categories
    const kids = await Category.find({ parent: category._id, isActive: true }).select('_id').lean();
    const products = await Product.find({
      category: { $in: [category._id, ...kids.map((k) => k._id)] },
      isActive: true,
    })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 });
    res.json({ category, products });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
