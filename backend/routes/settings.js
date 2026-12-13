const express = require('express');
const { protect, admin } = require('../middleware/auth');
const { getSite, saveSite } = require('../lib/site');
const { fromDataUrl } = require('../lib/media');

const router = express.Router();

// Public: the whole storefront configuration
router.get('/public', async (req, res, next) => {
  try {
    const site = await getSite();
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=600');
    // Kept for older frontends that read these flat fields.
    res.json({
      ...site,
      deliveryInside: site.delivery.inside,
      deliveryOutside: site.delivery.outside,
    });
  } catch (err) {
    next(err);
  }
});

// Admin: full settings
router.get('/', protect, admin, async (req, res, next) => {
  try {
    res.json(await getSite());
  } catch (err) {
    next(err);
  }
});

// Admin: update settings (partial updates are merged)
router.put('/', protect, admin, async (req, res, next) => {
  try {
    const body = { ...req.body };
    // Never store images inline again: inline images made every page load slow.
    if (body.logoUrl) body.logoUrl = await fromDataUrl(body.logoUrl);
    if (body.faviconUrl) body.faviconUrl = await fromDataUrl(body.faviconUrl);
    const site = await saveSite(body);
    res.json(site);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
