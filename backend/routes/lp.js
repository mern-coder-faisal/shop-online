const express = require('express');
const LandingPage = require('../models/LandingPage');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { getSite } = require('../lib/site');

const router = express.Router();

const publicProduct = (p) => ({
  _id: p._id,
  name: p.name,
  slug: p.slug,
  price: p.price,
  discountPrice: p.discountPrice,
  images: p.images || [],
  stock: p.stock,
  sku: p.sku,
  rating: p.rating,
  numReviews: p.numReviews,
  sold: p.sold,
  description: p.description,
  brand: p.brand,
  category: p.category,
  variations: p.variations || [],
  attributes: p.attributes || [],
  book: p.book || null,
});

// Public landing page data — live product info, never duplicated.
router.get('/:slug', async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{1,80}$/.test(slug)) return res.status(404).json({ message: 'Not found' });
    const page = await LandingPage.findOne({ slug, status: 'active' }).lean();
    if (!page) return res.status(404).json({ message: 'This offer is no longer available' });

    const ids = page.productOrder?.length ? page.productOrder : page.productIds;
    const products = await Product.find({ _id: { $in: ids }, isActive: true })
      .populate('category', 'name slug')
      .lean();
    const byId = new Map(products.map((p) => [String(p._id), p]));
    const ordered = ids.map((id) => byId.get(String(id))).filter(Boolean).map(publicProduct);
    if (!ordered.length) return res.status(404).json({ message: 'This offer is no longer available' });

    // view counter (fire-and-forget)
    LandingPage.updateOne({ _id: page._id }, { $inc: { 'stats.views': 1 } }).catch(() => {});

    const site = await getSite();
    res.json({
      page: {
        slug: page.slug,
        title: page.title,
        type: page.type,
        headline: page.headline,
        subheadline: page.subheadline,
        announcement: page.announcement,
        ctaText: page.ctaText,
        description: page.description,
        offerText: page.offerText,
        pixelId: page.pixelId || '',
        heroImage: page.heroImage || '',
        extraImages: page.extraImages || [],
        reviews: page.reviews || [],
      },
      products: ordered,
      site: {
        name: site.name,
        logoUrl: site.logoUrl,
        phone: site.contact?.phone || '',
        whatsapp: site.contact?.whatsapp || '',
        email: site.contact?.email || '',
        address: site.contact?.address || '',
        delivery: site.delivery,
        payments: site.payments,
        metaPixelId: site.metaPixelId || '',
      },
    });
  } catch (err) { next(err); }
});

// Landing-page order — validates against the page's products only, then
// delegates to the same stock-safe order creation used by /api/orders.
router.post('/:slug/order', async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').toLowerCase();
    const page = await LandingPage.findOne({ slug, status: 'active' }).lean();
    if (!page) return res.status(404).json({ message: 'This offer is no longer available' });

    const allowed = new Set((page.productIds || []).map(String));
    const { items, shippingAddress = {}, paymentMethod } = req.body || {};
    if (!Array.isArray(items) || !items.length) return res.status(400).json({ message: 'Your order is empty' });
    for (const it of items) {
      if (!allowed.has(String(it?.product))) {
        return res.status(400).json({ message: 'A product in your order is not part of this offer' });
      }
    }

    // Reuse the canonical order endpoint logic by forwarding internally.
    const site = await getSite();
    const method = ['cod', 'bkash', 'nagad'].includes(paymentMethod) ? paymentMethod : 'cod';
    if (!site.payments[method]) return res.status(400).json({ message: 'This payment method is not available' });

    // Build a normalized order via the shared route — simplest reliable path is
    // to call the orders router handler through a sub-request.
    const { createOrder } = require('./orders');
    const fakeReq = {
      body: {
        items,
        shippingAddress,
        paymentMethod: method,
        note: `Landing page: ${page.slug}`,
      },
      headers: req.headers,
    };
    const result = await new Promise((resolve, reject) => {
      const fakeRes = {
        status(code) { this._code = code; return this; },
        json(payload) { resolve({ code: this._code || 200, payload }); },
      };
      createOrder(fakeReq, fakeRes, reject);
    });

    if (result.code >= 400) {
      return res.status(result.code).json(result.payload);
    }

    await Order.updateOne({ orderId: result.payload.orderId }, { $set: { 'courier.note': undefined } }).catch(() => {});
    await LandingPage.updateOne(
      { _id: page._id },
      { $inc: { 'stats.orders': 1, 'stats.revenue': result.payload.total || 0 } }
    ).catch(() => {});

    res.status(result.code).json(result.payload);
  } catch (err) { next(err); }
});

module.exports = router;
