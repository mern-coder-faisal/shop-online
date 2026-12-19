const express = require('express');
const router = express.Router();
const { protect, admin } = require('../middleware/auth');
const Product = require('../models/Product');
const Category = require('../models/Category');
const User = require('../models/User');
const Order = require('../models/Order');
const Banner = require('../models/Banner');
const Attribute = require('../models/Attribute');
const ChatSession = require('../models/ChatSession');
const ChatMessage = require('../models/ChatMessage');
const SupportLead = require('../models/SupportLead');

router.use(protect, admin);

const { fromDataUrl } = require('../lib/media');
// Inline (base64) images from older admin screens are moved into media storage.
async function inlineImages(body) {
  for (const k of ['image', 'imageMobile']) if (typeof body[k] === 'string') body[k] = await fromDataUrl(body[k]);
  if (Array.isArray(body.images)) body.images = await Promise.all(body.images.map((i) => (typeof i === 'string' ? fromDataUrl(i) : i)));
  delete body._id;
  return body;
}
router.use(async (req, res, next) => {
  if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body && typeof req.body === 'object') {
    try { await inlineImages(req.body); } catch (e) { return next(e); }
  }
  next();
});

// ---------- Overview (dashboard) ----------
router.get('/overview', async (req, res, next) => {
  try {
    const days = Math.min(365, Math.max(7, parseInt(req.query.days) || 30));
    const now = new Date();
    const start = new Date(now); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - (days - 1));
    const prevStart = new Date(start); prevStart.setDate(prevStart.getDate() - days);
    const live = { status: { $ne: 'cancelled' } };

    const sum = (from, to) => Order.aggregate([
      { $match: { ...live, createdAt: { $gte: from, $lt: to } } },
      { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 }, items: { $sum: { $sum: '$items.qty' } } } },
    ]);
    const [[cur = {}], [prev = {}], daily, statusAgg, newCustomers, prevCustomers, recentOrders, lowStock, topProducts, pendingCount, leadsNew, catAgg] = await Promise.all([
      sum(start, now),
      sum(prevStart, start),
      Order.aggregate([
        { $match: { ...live, createdAt: { $gte: start } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: '+06:00' } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([{ $match: { createdAt: { $gte: start } } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      User.countDocuments({ role: 'user', createdAt: { $gte: start } }),
      User.countDocuments({ role: 'user', createdAt: { $gte: prevStart, $lt: start } }),
      Order.find().sort({ createdAt: -1 }).limit(8).select('orderId total status createdAt shippingAddress.name shippingAddress.phone items.qty paymentMethod').lean(),
      Product.find({ isActive: true, stock: { $lte: 5 } }).sort({ stock: 1 }).limit(8).select('name stock images slug').lean(),
      Order.aggregate([
        { $match: { ...live, createdAt: { $gte: start } } },
        { $unwind: '$items' },
        { $group: { _id: '$items.product', name: { $first: '$items.name' }, image: { $first: '$items.image' }, qty: { $sum: '$items.qty' }, revenue: { $sum: { $multiply: ['$items.qty', '$items.price'] } } } },
        { $sort: { revenue: -1 } },
        { $limit: 6 },
      ]),
      Order.countDocuments({ status: 'pending' }),
      require('../models/Lead').countDocuments({ status: 'new' }),
      Order.aggregate([
        { $match: { ...live, createdAt: { $gte: start } } },
        { $unwind: '$items' },
        { $lookup: { from: 'products', localField: 'items.product', foreignField: '_id', as: 'p' } },
        { $unwind: '$p' },
        { $group: { _id: '$p.category', revenue: { $sum: { $multiply: ['$items.qty', '$items.price'] } } } },
        { $sort: { revenue: -1 } },
        { $limit: 6 },
      ]),
    ]);
    const cats = await Category.find({ _id: { $in: catAgg.map((c) => c._id) } }).select('name image').lean();
    const catName = Object.fromEntries(cats.map((c) => [String(c._id), c.name]));
    const catImg = Object.fromEntries(cats.map((c) => [String(c._id), c.image || '']));
    const chatAgg = await ChatSession.aggregate([{ $group: { _id: null, n: { $sum: '$unreadAdmin' } } }]);

    // Order items can lack an image (older orders) — fall back to the product's current photo
    const missingImg = topProducts.filter((p) => !p.image).map((p) => p._id);
    if (missingImg.length) {
      const prods = await Product.find({ _id: { $in: missingImg } }).select('images').lean();
      const pImg = Object.fromEntries(prods.map((p) => [String(p._id), p.images?.[0] || '']));
      topProducts.forEach((p) => { if (!p.image) p.image = pImg[String(p._id)] || ''; });
    }

    // Fill empty days so the chart has no gaps
    const byDay = Object.fromEntries(daily.map((d) => [d._id, d]));
    const series = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(start.getTime() + i * 86400000 + 6 * 3600000);
      const key = d.toISOString().slice(0, 10);
      series.push({ date: key, revenue: byDay[key]?.revenue || 0, orders: byDay[key]?.orders || 0 });
    }
    const pct = (a = 0, b = 0) => (b ? Math.round(((a - b) / b) * 1000) / 10 : a ? 100 : 0);
    res.json({
      days,
      kpis: {
        revenue: { value: cur.revenue || 0, change: pct(cur.revenue, prev.revenue) },
        orders: { value: cur.orders || 0, change: pct(cur.orders, prev.orders) },
        aov: { value: cur.orders ? Math.round(cur.revenue / cur.orders) : 0, change: pct(cur.orders ? cur.revenue / cur.orders : 0, prev.orders ? prev.revenue / prev.orders : 0) },
        customers: { value: newCustomers, change: pct(newCustomers, prevCustomers) },
      },
      series,
      status: Object.fromEntries(statusAgg.map((s) => [s._id, s.count])),
      recentOrders,
      lowStock,
      topProducts,
      categories: catAgg.map((c) => ({ name: catName[String(c._id)] || 'Other', revenue: c.revenue, image: catImg[String(c._id)] || '' })),
      attention: { pendingOrders: pendingCount, newLeads: leadsNew, lowStock: lowStock.length, chatUnread: chatAgg[0]?.n || 0 },
    });
  } catch (err) {
    next(err);
  }
});

// ---------- Charts data ----------
router.get('/charts', async (req, res) => {
  try {
    // Monthly revenue & orders for last 6 months
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const monthly = await Order.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo }, status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Top products by sold
    const topProducts = await Product.find({ isActive: true })
      .sort({ sold: -1 })
      .limit(5)
      .select('name sold price discountPrice images')
      .lean();

    // Products per category
    const byCategory = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]);
    const cats = await Category.find({ _id: { $in: byCategory.map((c) => c._id) } }).select('name');
    const catMap = Object.fromEntries(cats.map((c) => [c._id.toString(), c.name]));
    const categoryData = byCategory.map((c) => ({
      name: catMap[c._id.toString()] || 'Other',
      value: c.count,
    }));

    res.json({ monthly, topProducts, categoryData });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Stats ----------
router.get('/stats', async (req, res) => {
  try {
    const [products, orders, users, categories, revenueAgg, recentOrders] = await Promise.all([
      Product.countDocuments(),
      Order.countDocuments(),
      User.countDocuments({ role: 'user' }),
      Category.countDocuments(),
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: null, total: { $sum: '$total' } } },
      ]),
      Order.find().sort({ createdAt: -1 }).limit(5).populate('user', 'name'),
    ]);
    const revenue = revenueAgg[0]?.total || 0;
    const orderStatus = await Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
    res.json({ products, orders, users, categories, revenue, recentOrders, orderStatus });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Upload ----------
// Vercel e local FS ephemeral — tai okhane file gulo free image host e upload kore URL nei.
// Local e normally uploads/ folder e save hoy.
const { makeUpload, saveFile } = require('../lib/media');
const upload = makeUpload({ maxMb: 10 });

router.post('/upload', upload.array('images', 10), async (req, res, next) => {
  try {
    const urls = await Promise.all((req.files || []).map((f) => saveFile(f)));
    res.json({ images: urls });
  } catch (err) {
    next(err);
  }
});

// ---------- Products ----------
const escRx = (v) => String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/products', async (req, res, next) => {
  try {
    const { search, category, status, stock, sort } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const filter = {};
    if (typeof search === 'string' && search.trim()) {
      const rx = new RegExp(escRx(search.trim()), 'i');
      filter.$or = [{ name: rx }, { brand: rx }, { sku: rx }];
    }
    if (typeof category === 'string' && /^[a-f0-9]{24}$/i.test(category)) filter.category = category;
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;
    if (stock === 'out') filter.stock = { $lte: 0 };
    if (stock === 'low') filter.stock = { $gt: 0, $lte: 5 };
    const sorts = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, name: { name: 1 }, price_asc: { price: 1 }, price_desc: { price: -1 }, stock: { stock: 1 }, sold: { sold: -1 } };
    const [products, total] = await Promise.all([
      Product.find(filter).populate({ path: 'category', select: 'name slug', populate: { path: 'parent', select: 'name' } }).sort(sorts[sort] || sorts.newest).skip((page - 1) * limit).limit(limit).lean(),
      Product.countDocuments(filter),
    ]);
    res.json({ products, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
});

// Bulk actions on products: { ids: [], action: 'activate' | 'deactivate' | 'delete' | 'feature' | 'unfeature' }
router.post('/products/bulk', async (req, res, next) => {
  try {
    const ids = (Array.isArray(req.body.ids) ? req.body.ids : []).filter((i) => /^[a-f0-9]{24}$/i.test(String(i))).slice(0, 500);
    if (!ids.length) return res.status(400).json({ message: 'No products selected' });
    const q = { _id: { $in: ids } };
    const act = req.body.action;
    let r;
    if (act === 'delete') r = await Product.deleteMany(q);
    else if (act === 'activate') r = await Product.updateMany(q, { isActive: true });
    else if (act === 'deactivate') r = await Product.updateMany(q, { isActive: false });
    else if (act === 'feature') r = await Product.updateMany(q, { featured: true });
    else if (act === 'unfeature') r = await Product.updateMany(q, { featured: false });
    else return res.status(400).json({ message: 'Unknown action' });
    res.json({ count: r.deletedCount ?? r.modifiedCount ?? 0 });
  } catch (err) {
    next(err);
  }
});

router.post('/products', async (req, res) => {
  try {
    const slug =
      req.body.slug ||
      req.body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') +
        '-' +
        Date.now().toString(36);
    const product = await Product.create({ ...req.body, slug });
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/products/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    Object.assign(product, req.body);
    await product.save();
    res.json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/products/:id', async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Categories ----------
router.get('/categories', async (req, res) => {
  try {
    const categories = await Category.find().sort({ order: 1, name: 1 });
    res.json(categories);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/categories', async (req, res) => {
  try {
    const slug =
      req.body.slug ||
      req.body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const category = await Category.create({ ...req.body, slug });
    res.status(201).json(category);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/categories/:id', async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ message: 'Category not found' });
    Object.assign(category, req.body);
    await category.save();
    res.json(category);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/categories/:id', async (req, res) => {
  try {
    await Category.findByIdAndDelete(req.params.id);
    res.json({ message: 'Category deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Attributes (product variation options) ----------
router.get('/attributes', async (req, res) => {
  try {
    const attributes = await Attribute.find().sort({ name: 1 });
    res.json(attributes);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/attributes', async (req, res) => {
  try {
    const attribute = await Attribute.create(req.body);
    res.status(201).json(attribute);
  } catch (err) {
    res.status(400).json({ message: err.code === 11000 ? 'An attribute with this name already exists' : err.message });
  }
});

router.put('/attributes/:id', async (req, res) => {
  try {
    const attribute = await Attribute.findById(req.params.id);
    if (!attribute) return res.status(404).json({ message: 'Attribute not found' });
    Object.assign(attribute, req.body);
    await attribute.save();
    res.json(attribute);
  } catch (err) {
    res.status(400).json({ message: err.code === 11000 ? 'An attribute with this name already exists' : err.message });
  }
});

router.delete('/attributes/:id', async (req, res) => {
  try {
    await Attribute.findByIdAndDelete(req.params.id);
    res.json({ message: 'Attribute deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Users ----------
router.get('/users', async (req, res, next) => {
  try {
    const { search, role } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 25));
    const filter = {};
    if (role === 'admin' || role === 'user') filter.role = role;
    if (typeof search === 'string' && search.trim()) {
      const rx = new RegExp(escRx(search.trim()), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
    }
    const [users, total] = await Promise.all([
      User.find(filter).select('-password -resetCode -resetExpires -resetAttempts').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      User.countDocuments(filter),
    ]);
    const stats = await Order.aggregate([
      { $match: { user: { $in: users.map((u) => u._id) } } },
      { $group: { _id: '$user', orders: { $sum: 1 }, spent: { $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, '$total', 0] } }, last: { $max: '$createdAt' } } },
    ]);
    const map = Object.fromEntries(stats.map((s) => [String(s._id), s]));
    res.set('X-Total-Count', String(total));
    res.json(users.map((u) => ({ ...u, orders: map[String(u._id)]?.orders || 0, spent: map[String(u._id)]?.spent || 0, lastOrder: map[String(u._id)]?.last || null })));
  } catch (err) {
    next(err);
  }
});

router.put('/users/:id', async (req, res) => {
  try {
    const { name, phone, role } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (role === 'admin' || role === 'user') {
      if (String(user._id) === String(req.user._id) && role !== 'admin') {
        return res.status(400).json({ message: 'You can not remove your own admin access' });
      }
      user.role = role;
    }
    await user.save();
    res.json({ id: user._id, name: user.name, role: user.role });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/users/:id', async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot delete yourself' });
    }
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Banners ----------
router.get('/banners', async (req, res) => {
  try {
    const banners = await Banner.find().sort({ order: 1 });
    res.json(banners);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/banners', async (req, res) => {
  try {
    const banner = await Banner.create(req.body);
    res.status(201).json(banner);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/banners/:id', async (req, res) => {
  try {
    const banner = await Banner.findById(req.params.id);
    if (!banner) return res.status(404).json({ message: 'Banner not found' });
    Object.assign(banner, req.body);
    await banner.save();
    res.json(banner);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/banners/:id', async (req, res) => {
  try {
    await Banner.findByIdAndDelete(req.params.id);
    res.json({ message: 'Banner deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Message Web: chat threads & agent leads ----------
router.get('/chat/threads', async (req, res, next) => {
  try {
    const sessions = await ChatSession.find()
      .sort({ lastMessageAt: -1 })
      .limit(100)
      .populate('lead', 'name phone status')
      .lean();
    const ids = sessions.map((s) => s._id);
    const lastMsgs = await ChatMessage.aggregate([
      { $match: { session: { $in: ids } } },
      { $sort: { createdAt: -1 } },
      { $group: { _id: '$session', text: { $first: '$text' }, sender: { $first: '$sender' }, at: { $first: '$createdAt' } } },
    ]);
    const lastBy = Object.fromEntries(lastMsgs.map((m) => [String(m._id), m]));
    res.json(
      sessions.map((s) => ({
        ...s,
        lastMessage: lastBy[String(s._id)] || null,
      }))
    );
  } catch (err) {
    next(err);
  }
});

router.get('/chat/threads/:id', async (req, res, next) => {
  try {
    const session = await ChatSession.findById(req.params.id).populate('lead', 'name phone status').lean();
    if (!session) return res.status(404).json({ message: 'Thread not found' });
    const messages = await ChatMessage.find({ session: session._id }).sort({ createdAt: 1 }).limit(300).lean();
    await ChatSession.updateOne({ _id: session._id }, { $set: { unreadAdmin: 0 } });
    res.json({ session, messages });
  } catch (err) {
    next(err);
  }
});

router.post('/chat/threads/:id/reply', async (req, res, next) => {
  try {
    const session = await ChatSession.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Thread not found' });
    const text = String(req.body.text || '').trim().slice(0, 2000);
    if (!text) return res.status(400).json({ message: 'Message is empty' });
    await ChatMessage.create({ session: session._id, sender: 'admin', text });
    if (session.status === 'waiting_for_agent') session.status = 'live_agent';
    session.lastMessageAt = new Date();
    session.unreadVisitor += 1;
    await session.save();
    if (session.lead) await SupportLead.updateOne({ _id: session.lead }, { $set: { status: 'contacted' } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/chat/threads/:id/close', async (req, res, next) => {
  try {
    const session = await ChatSession.findByIdAndUpdate(req.params.id, { $set: { status: 'closed' } }, { new: true });
    if (!session) return res.status(404).json({ message: 'Thread not found' });
    if (session.lead) await SupportLead.updateOne({ _id: session.lead }, { $set: { status: 'resolved' } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get('/chat/leads', async (req, res, next) => {
  try {
    const status = String(req.query.status || '');
    const q = status && ['new', 'contacted', 'resolved'].includes(status) ? { status } : {};
    const leads = await SupportLead.find(q).sort({ createdAt: -1 }).limit(200).populate('session', 'sessionId status').lean();
    res.json(leads);
  } catch (err) {
    next(err);
  }
});

router.patch('/chat/leads/:id', async (req, res, next) => {
  try {
    const status = String(req.body.status || '');
    if (!['new', 'contacted', 'resolved'].includes(status)) return res.status(400).json({ message: 'Invalid status' });
    const lead = await SupportLead.findByIdAndUpdate(req.params.id, { $set: { status } }, { new: true });
    if (!lead) return res.status(404).json({ message: 'Lead not found' });
    res.json(lead);
  } catch (err) {
    next(err);
  }
});

// ---------- Couriers ----------
const couriers = require('../lib/couriers');

router.get('/courier/config', async (req, res, next) => {
  try {
    const cfg = await couriers.getCourierConfig();
    // Never echo secrets back fully — mask them for the settings form
    const masked = {};
    for (const [k, v] of Object.entries(cfg)) {
      masked[k] = { ...(v || {}) };
      for (const f of couriers.COURIERS[k]?.fields || []) {
        if (f.secret && masked[k][f.key]) masked[k][f.key] = '••••••••';
      }
    }
    res.json({ config: masked, definitions: couriers.COURIERS });
  } catch (err) { next(err); }
});

router.put('/courier/config', async (req, res, next) => {
  try {
    const current = await couriers.getCourierConfig();
    const incoming = req.body?.config || req.body || {};
    const nextCfg = { ...current };
    for (const [provider, fields] of Object.entries(incoming)) {
      if (!couriers.COURIERS[provider]) continue;
      const merged = { ...(current[provider] || {}) };
      for (const f of couriers.COURIERS[provider].fields) {
        const v = fields?.[f.key];
        if (v === undefined) continue;
        // Keep the stored secret when the masked placeholder comes back
        if (f.secret && (v === '••••••••' || v === '')) continue;
        merged[f.key] = String(v).slice(0, 300);
      }
      nextCfg[provider] = merged;
    }
    await couriers.saveCourierConfig(nextCfg);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

router.get('/couriers', async (req, res, next) => {
  try {
    const cfg = await couriers.getCourierConfig();
    res.json(
      Object.entries(couriers.COURIERS).map(([key, def]) => ({
        key,
        name: def.name,
        tagline: def.tagline,
        fraudCheck: def.fraudCheck,
        configured: couriers.isConfigured(key, cfg[key] || {}),
      }))
    );
  } catch (err) { next(err); }
});

router.post('/orders/:id/courier/fraud', async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    const provider = String(req.body.provider || '');
    const result = await couriers.fraudCheck(provider, order);
    order.courier = { ...(order.courier?.toObject?.() || order.courier || {}), fraud: { ...result, checkedAt: new Date() } };
    if (!order.courier.provider) order.courier.provider = provider;
    await order.save();
    res.json(result);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.post('/orders/:id/courier/send', async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('user', 'phone name');
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.courier?.consignmentId) {
      return res.status(400).json({ message: `Already sent via ${order.courier.provider} (consignment ${order.courier.consignmentId})` });
    }
    const provider = String(req.body.provider || '');
    const shipment = await couriers.createShipment(provider, order);
    order.courier = {
      ...(order.courier?.toObject?.() || order.courier || {}),
      ...shipment,
      provider,
      sentAt: new Date(),
    };
    if (order.status === 'pending' || order.status === 'confirmed') {
      order.status = 'processing';
      order.statusHistory = [...(order.statusHistory || []), { status: 'processing', at: new Date() }];
    }
    await order.save();
    res.json({ courier: order.courier });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.get('/orders/:id/courier/slip', async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (!order.courier?.provider) return res.status(400).json({ message: 'Order has not been sent to a courier yet' });
    const slip = await couriers.getSlip(order.courier.provider, order);
    res.json(slip);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ---------- Landing pages ----------
const LandingPage = require('../models/LandingPage');

const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70) || 'offer';

const uniqueSlug = async (base, excludeId = null) => {
  let slug = slugify(base);
  let i = 2;
  // eslint-disable-next-line no-await-in-loop
  while (await LandingPage.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) {
    slug = `${slugify(base)}-${i++}`;
  }
  return slug;
};

const LP_FIELDS = ['title', 'headline', 'subheadline', 'announcement', 'ctaText', 'description', 'offerText', 'pixelId', 'productOrder', 'heroImage'];
const lpPayload = (body = {}) => {
  const out = {};
  for (const k of LP_FIELDS) {
    if (body[k] !== undefined) out[k] = typeof body[k] === 'string' ? body[k].slice(0, k === 'description' ? 5000 : 500) : body[k];
  }
  // LP-only media: extra gallery images + review screenshots (uploaded or linked)
  if (Array.isArray(body.extraImages)) {
    out.extraImages = body.extraImages.filter((u) => typeof u === 'string' && u.trim()).map((u) => u.trim().slice(0, 1000)).slice(0, 12);
  }
  if (Array.isArray(body.reviews)) {
    out.reviews = body.reviews.slice(0, 12).map((r) => ({
      name: String(r?.name || '').slice(0, 80),
      rating: Math.min(5, Math.max(1, Number(r?.rating) || 5)),
      text: String(r?.text || '').slice(0, 1000),
      image: typeof r?.image === 'string' ? r.image.trim().slice(0, 1000) : '',
    }));
  }
  if (Array.isArray(body.productIds)) out.productIds = body.productIds.filter((id) => /^[a-f0-9]{24}$/i.test(String(id)));
  if (body.status && ['active', 'disabled'].includes(body.status)) out.status = body.status;
  return out;
};

router.get('/lp', async (req, res, next) => {
  try {
    const pages = await LandingPage.find().sort({ createdAt: -1 }).populate('productIds', 'name slug images price discountPrice').lean();
    res.json(pages);
  } catch (err) { next(err); }
});

router.post('/lp', async (req, res, next) => {
  try {
    const body = req.body || {};
    const productIds = (body.productIds || []).filter((id) => /^[a-f0-9]{24}$/i.test(String(id)));
    if (!productIds.length) return res.status(400).json({ message: 'Select at least one product' });
    const products = await Product.find({ _id: { $in: productIds } }).lean();
    if (!products.length) return res.status(400).json({ message: 'Products not found' });

    const title = String(body.title || products[0].name).slice(0, 120);
    const slug = body.slug ? await uniqueSlug(body.slug) : await uniqueSlug(products.length > 1 ? `${title} offer` : products[0].name);
    const page = await LandingPage.create({
      ...lpPayload(body),
      slug,
      title,
      type: products.length > 1 ? 'bundle' : 'single',
      productIds: products.map((p) => p._id),
      status: body.status === 'disabled' ? 'disabled' : 'active',
    });
    res.status(201).json(page);
  } catch (err) { next(err); }
});

// One-click enable from the Products table — reuses the product's existing LP.
router.post('/lp/from-product/:productId', async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.productId).lean();
    if (!product) return res.status(404).json({ message: 'Product not found' });
    const existing = await LandingPage.findOne({ productIds: product._id, type: 'single' }).lean();
    if (existing) return res.json({ page: existing, created: false });
    const slug = await uniqueSlug(product.name);
    const page = await LandingPage.create({
      slug,
      title: product.name,
      type: 'single',
      productIds: [product._id],
      status: 'active',
    });
    res.status(201).json({ page, created: true });
  } catch (err) { next(err); }
});

router.get('/lp/:id', async (req, res, next) => {
  try {
    const page = await LandingPage.findById(req.params.id).lean();
    if (!page) return res.status(404).json({ message: 'Not found' });
    res.json(page);
  } catch (err) { next(err); }
});

router.put('/lp/:id', async (req, res, next) => {
  try {
    const body = req.body || {};
    const update = lpPayload(body);
    if (body.slug) update.slug = await uniqueSlug(body.slug, req.params.id);
    if (body.title) update.title = String(body.title).slice(0, 120);
    const page = await LandingPage.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!page) return res.status(404).json({ message: 'Not found' });
    res.json(page);
  } catch (err) { next(err); }
});

router.delete('/lp/:id', async (req, res, next) => {
  try {
    const page = await LandingPage.findByIdAndDelete(req.params.id);
    if (!page) return res.status(404).json({ message: 'Not found' });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

module.exports = router;
