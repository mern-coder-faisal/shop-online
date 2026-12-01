const express = require('express');
const Setting = require('../models/Setting');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();

// Public: get public settings (pixel id, delivery charges, branding)
router.get('/public', async (req, res) => {
  try {
    const keys = ['metaPixelId', 'deliveryInside', 'deliveryOutside', 'logoUrl', 'faviconUrl', 'siteName'];
    const docs = await Setting.find({ key: { $in: keys } });
    const map = Object.fromEntries(docs.map((d) => [d.key, d.value]));
    res.json({
      metaPixelId: map.metaPixelId || '',
      deliveryInside: Number(map.deliveryInside) || 60,
      deliveryOutside: Number(map.deliveryOutside) || 100,
      logoUrl: map.logoUrl || '',
      faviconUrl: map.faviconUrl || '',
      siteName: map.siteName || '',
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin: update settings
router.put('/', protect, admin, async (req, res) => {
  try {
    const { metaPixelId, deliveryInside, deliveryOutside, logoUrl, faviconUrl, siteName } = req.body;
    const upserts = [
      ['metaPixelId', metaPixelId || ''],
      ['deliveryInside', String(deliveryInside ?? 60)],
      ['deliveryOutside', String(deliveryOutside ?? 100)],
      ['logoUrl', logoUrl || ''],
      ['faviconUrl', faviconUrl || ''],
      ['siteName', siteName || ''],
    ];
    await Promise.all(
      upserts.map(([key, value]) =>
        Setting.findOneAndUpdate({ key }, { value }, { upsert: true })
      )
    );
    res.json({ message: 'Settings saved' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
