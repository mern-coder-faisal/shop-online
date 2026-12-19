const crypto = require('crypto');
const express = require('express');
const jwt = require('jsonwebtoken');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const { protect, admin, signToken } = require('../middleware/auth');
const { getSite } = require('../lib/site');

const router = express.Router();

const genOrderId = () =>
  'SB' + Date.now().toString(36).toUpperCase().slice(-6) + crypto.randomBytes(2).toString('hex').toUpperCase();

// 01XXXXXXXXX from +880 / 880 / 1XXXXXXXXX forms. Returns '' when not a valid BD mobile.
const normPhone = (p) => {
  let d = String(p || '').replace(/\D/g, '');
  if (d.startsWith('880') && d.length === 13) d = '0' + d.slice(3);
  else if (d.startsWith('88') && d.length === 13) d = d.slice(2);
  if (d.length === 10 && d.startsWith('1')) d = '0' + d;
  return /^01[3-9]\d{8}$/.test(d) ? d : '';
};
const str = (v, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

// Create order. Guests may order without an account: a new account is made for
// a new phone number. An existing account is never logged in from here, so a
// phone number alone can not be used to take over someone's account.
const createOrder = async (req, res, next) => {
  const taken = []; // stock already reserved, rolled back on failure
  try {
    const { items, shippingAddress = {}, paymentMethod } = req.body;
    const phone = normPhone(shippingAddress.phone);
    const address = {
      name: str(shippingAddress.name, 80),
      phone,
      address: str(shippingAddress.address, 300),
      city: str(shippingAddress.city, 80),
      area: str(shippingAddress.area, 80),
      zone: shippingAddress.zone === 'outside' ? 'outside' : 'inside',
    };
    if (!Array.isArray(items) || !items.length || items.length > 50) {
      return res.status(400).json({ message: 'Your cart is empty' });
    }
    if (!address.name) return res.status(400).json({ message: 'Please enter your name' });
    if (!phone) return res.status(400).json({ message: 'Please enter a valid mobile number (01XXXXXXXXX)' });
    if (address.address.length < 5) return res.status(400).json({ message: 'Please enter your full address' });

    const site = await getSite();
    const method = ['cod', 'bkash', 'nagad'].includes(paymentMethod) ? paymentMethod : 'cod';
    if (!site.payments[method]) return res.status(400).json({ message: 'This payment method is not available' });

    // Logged-in customer?
    let user = null;
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      try {
        const decoded = jwt.verify(authHeader.slice(7), process.env.JWT_SECRET);
        user = await User.findById(decoded.id);
      } catch (_) {}
    }

    // Validate every line before touching stock.
    const lines = [];
    for (const item of items) {
      const qty = Number(item?.qty);
      if (!Number.isInteger(qty) || qty < 1 || qty > 99) {
        return res.status(400).json({ message: 'Invalid quantity in cart' });
      }
      if (!/^[a-f0-9]{24}$/i.test(String(item.product))) {
        return res.status(400).json({ message: 'A product in your cart is no longer available' });
      }
      const product = await Product.findById(item.product);
      if (!product || !product.isActive) {
        return res.status(400).json({ message: 'A product in your cart is no longer available' });
      }
      lines.push({ product, qty, variation: str(item.variation, 80) });
    }

    // Reserve stock atomically, so two buyers can not both take the last item.
    let subtotal = 0;
    const orderItems = [];
    for (const { product, qty, variation } of lines) {
      const updated = await Product.findOneAndUpdate(
        { _id: product._id, stock: { $gte: qty } },
        { $inc: { stock: -qty, sold: qty } }
      );
      if (!updated) {
        throw Object.assign(new Error(`Only ${product.stock} left of ${product.name}`), { status: 400 });
      }
      taken.push({ id: product._id, qty });
      const price = product.discountPrice > 0 ? product.discountPrice : product.price;
      subtotal += price * qty;
      orderItems.push({
        product: product._id,
        name: product.name + (variation ? ` (${variation})` : ''),
        image: product.images[0] || '',
        price,
        qty,
        variation,
      });
    }

    const d = site.delivery;
    const shippingCharge = d.freeThreshold > 0 && subtotal >= d.freeThreshold ? 0 : address.zone === 'outside' ? d.outside : d.inside;

    // Guest checkout: attach to an account, creating one for a new number.
    let token = null;
    let createdAccount = false;
    if (!user) {
      user = await User.findOne({ phone });
      if (!user) {
        user = await User.create({
          name: address.name || 'Customer',
          email: `${phone}@guest.shopbd`,
          password: crypto.randomBytes(24).toString('hex'),
          phone,
          needsPassword: true,
        });
        createdAccount = true;
        token = signToken(user._id);
      }
    }

    const order = await Order.create({
      orderId: genOrderId(),
      user: user._id,
      items: orderItems,
      subtotal,
      shippingCharge,
      total: subtotal + shippingCharge,
      paymentMethod: method,
      status: 'pending',
      statusHistory: [{ status: 'pending', at: new Date() }],
      shippingAddress: address,
      note: str(req.body.note, 500),
    });

    res.status(201).json({
      orderId: order.orderId,
      total: order.total,
      subtotal: order.subtotal,
      shippingCharge: order.shippingCharge,
      paymentMethod: order.paymentMethod,
      items: order.items,
      createdAccount,
      ...(token
        ? { token, user: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role, needsPassword: true } }
        : {}),
    });

    // Mark matching lead as ordered
    try {
      const Lead = require('../models/Lead');
      await Lead.updateMany({ phone }, { status: 'ordered', orderId: order.orderId });
    } catch (_) {}
  } catch (err) {
    for (const t of taken) {
      await Product.updateOne({ _id: t.id }, { $inc: { stock: t.qty, sold: -t.qty } }).catch(() => {});
    }
    next(err);
  }
};
router.post('/', createOrder);

// My orders
router.get('/my', protect, async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

// What a stranger may see about an order: no address, masked name.
const publicOrder = (o) => ({
  orderId: o.orderId,
  status: o.status,
  statusHistory: o.statusHistory || [],
  createdAt: o.createdAt,
  total: o.total,
  subtotal: o.subtotal,
  shippingCharge: o.shippingCharge,
  paymentMethod: o.paymentMethod,
  items: (o.items || []).map((i) => ({ name: i.name, image: i.image, qty: i.qty, price: i.price })),
  customer: (o.shippingAddress?.name || '').split(' ')[0],
  zone: o.shippingAddress?.zone,
});

// Track order: needs the order id AND the phone number used for it.
router.get('/track/:orderId', async (req, res, next) => {
  try {
    const phone = normPhone(req.query.phone);
    const orderId = str(req.params.orderId, 40).toUpperCase();
    if (!phone) return res.status(400).json({ message: 'Enter the phone number used for this order' });
    const order = await Order.findOne({ orderId, 'shippingAddress.phone': phone }).lean();
    if (!order) return res.status(404).json({ message: 'No order found with this ID and phone number' });
    res.json(publicOrder(order));
  } catch (err) {
    next(err);
  }
});

// Track by phone: recent orders for an exact, valid phone number, without addresses.
router.get('/track/phone/:phone', async (req, res, next) => {
  try {
    const phone = normPhone(req.params.phone);
    if (!phone) return res.status(400).json({ message: 'Enter a valid mobile number (01XXXXXXXXX)' });
    const orders = await Order.find({ 'shippingAddress.phone': phone }).sort({ createdAt: -1 }).limit(5).lean();
    if (!orders.length) return res.status(404).json({ message: 'No order found for this phone number' });
    res.json(orders.map(publicOrder));
  } catch (err) {
    next(err);
  }
});

// Admin: all orders, with search and paging
router.get('/', protect, admin, async (req, res, next) => {
  try {
    const { status, q } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit) || 100));
    const filter = {};
    if (STATUSES.includes(status)) filter.status = status;
    if (typeof q === 'string' && q.trim()) {
      const rx = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ orderId: rx }, { 'shippingAddress.name': rx }, { 'shippingAddress.phone': rx }];
    }
    const [orders, total] = await Promise.all([
      Order.find(filter).populate('user', 'name email phone').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Order.countDocuments(filter),
    ]);
    res.set('X-Total-Count', String(total));
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

// Admin: one order
router.get('/:id', protect, admin, async (req, res, next) => {
  try {
    if (!/^[a-f0-9]{24}$/i.test(req.params.id)) return res.status(404).json({ message: 'Order not found' });
    const order = await Order.findById(req.params.id).populate('user', 'name email phone').lean();
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json(order);
  } catch (err) {
    next(err);
  }
});

// Admin: update order status (cancelling returns stock, un-cancelling takes it again)
router.patch('/:id/status', protect, admin, async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status' });
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.status !== status) {
      const sign = status === 'cancelled' ? 1 : order.status === 'cancelled' ? -1 : 0;
      if (sign) {
        for (const item of order.items) {
          await Product.updateOne({ _id: item.product }, { $inc: { stock: sign * item.qty, sold: -sign * item.qty } });
        }
      }
      order.status = status;
      order.statusHistory.push({ status, at: new Date() });
    }
    if (typeof req.body.adminNote === 'string') order.adminNote = req.body.adminNote.slice(0, 1000);
    await order.save();
    res.json(order);
  } catch (err) {
    next(err);
  }
});

// Admin: delete order
router.delete('/:id', protect, admin, async (req, res, next) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.status !== 'cancelled') {
      for (const item of order.items) {
        await Product.updateOne({ _id: item.product }, { $inc: { stock: item.qty, sold: -item.qty } });
      }
    }
    res.json({ message: 'Order deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
module.exports.createOrder = createOrder;
