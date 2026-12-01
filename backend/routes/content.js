const express = require('express');
const Setting = require('../models/Setting');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();
const PREFIX = 'content.';

// Public: all editable site content as { key: value }
router.get('/', async (req, res) => {
  try {
    const docs = await Setting.find({ key: { $regex: `^${PREFIX}` } });
    const map = {};
    docs.forEach((d) => { map[d.key.slice(PREFIX.length)] = d.value; });
    res.json(map);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin: update one content key
router.put('/:key', protect, admin, async (req, res) => {
  try {
    const { value } = req.body;
    await Setting.findOneAndUpdate(
      { key: PREFIX + req.params.key },
      { value: String(value ?? '') },
      { upsert: true }
    );
    res.json({ message: 'Saved' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
