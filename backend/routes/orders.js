const express = require('express');
const jwt = require('jsonwebtoken');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const { protect, admin, signToken } = require('../middleware/auth');

const router = express.Router();

const genOrderId = () =>
  'ORD' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();

// Create order — guests allowed; auto-creates account from name+phone
router.post('/', async (req, res) => {
  try {
    const { items, shippingAddress, paymentMethod } = req.body;
    if (!items?.length || !shippingAddress?.phone || !shippingAddress?.address) {
      return res.status(400).json({ message: 'Items and shipping address are required' });
    }

    // Optional auth — use logged-in user if token present
    let user = null;
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      try {
        const decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
        user = await User.findById(decoded.id);
      } catch (_) {}
    }

    // Guest → find or auto-create account by phone number
    const digits = String(shippingAddress.phone || '').replace(/\D/g, '');
    const normPhone = digits.startsWith('880') && digits.length === 13 ? '0' + digits.slice(3)
      : digits.startsWith('88') && digits.length === 12 ? '0' + digits.slice(2)
      : digits.length === 10 && digits.startsWith('1') ? '0' + digits : digits;
    if (!user && normPhone) {
      const email = `${normPhone}@guest.shopbd`;
      user = await User.findOne({ phone: new RegExp(normPhone.slice(-11) + '$') })
        || await User.findOne({ email });
      if (!user) {
        user = await User.create({
          name: (shippingAddress.name || 'Customer').trim() || 'Customer',
          email,
          password: normPhone, // guest login: phone number as password
          phone: normPhone,
        });
      } else if (!user.phone) {
        user.phone = normPhone;
        await user.save();
      }
    }
    if (!user) {
      return res.status(400).json({ message: 'Valid phone number required' });
    }

    let subtotal = 0;
    const orderItems = [];
    for (const item of items) {
      const product = await Product.findById(item.product);
      if (!product || !product.isActive) {
        return res.status(400).json({ message: `Product unavailable: ${item.product}` });
      }
      if (product.stock < item.qty) {
        return res.status(400).json({
          message: `Insufficient stock for ${product.name} (available: ${product.stock})`,
        });
      }
      const price = product.discountPrice || product.price;
      subtotal += price * item.qty;
      const itemVariation = item.variation ? ` (${item.variation})` : '';
      orderItems.push({
        product: product._id,
        name: product.name + itemVariation,
        image: product.images[0] || '',
        price,
        qty: item.qty,
        variation: item.variation || '',
      });
      product.stock -= item.qty;
      product.sold += item.qty;
      await product.save();
    }

    // Delivery charge from admin settings — Dhaka inside / outside
    const Setting = require('../models/Setting');
    const sDocs = await Setting.find({ key: { $in: ['deliveryInside', 'deliveryOutside'] } });
    const sMap = Object.fromEntries(sDocs.map((d) => [d.key, Number(d.value) || 0]));
    const inside = sMap.deliveryInside || 60;
    const outside = sMap.deliveryOutside || 100;
    const zone = shippingAddress.zone === 'outside' ? 'outside' : 'inside';
    shippingAddress.zone = zone;
    const shippingCharge = subtotal >= 2000 ? 0 : (zone === 'outside' ? outside : inside);
    const total = subtotal + shippingCharge;

    const order = await Order.create({
      orderId: genOrderId(),
      user: user._id,
      items: orderItems,
      subtotal,
      shippingCharge,
      total,
      paymentMethod: paymentMethod || 'cod',
      status: 'pending',
      shippingAddress,
    });

    // Return order + fresh token so guest is auto-logged-in
    res.status(201).json({
      ...order.toObject(),
      token: signToken(user._id),
      user: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role },
    });
    // Mark matching lead as ordered (same phone)
    try {
      const digits = String(shippingAddress.phone || '').replace(/\D/g, '');
      const norm = digits.startsWith('880') && digits.length === 13 ? '0' + digits.slice(3) : digits;
      if (norm) {
        const Lead = require('../models/Lead');
        const leads = await Lead.find({ phone: new RegExp(norm.slice(-11)) });
        for (const ld of leads) {
          ld.status = 'ordered';
          ld.orderId = order.orderId;
          await ld.save();
        }
      }
    } catch (_) {}
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// My orders
router.get('/my', protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Track order by id (public-ish, requires orderId + phone)
router.get('/track/:orderId', async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId }).populate(
      'items.product',
      'name images'
    );
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Track order by phone number — returns latest order(s)
router.get('/track/phone/:phone', async (req, res) => {
  try {
    let phone = req.params.phone.replace(/\D/g, '');
    if (phone.startsWith('880') && phone.length === 13) phone = '0' + phone.slice(3);
    if (phone.startsWith('88') && phone.length === 12) phone = '0' + phone.slice(2);
    if (phone.length === 10 && phone.startsWith('1')) phone = '0' + phone;
    const orders = await Order.find({ 'shippingAddress.phone': new RegExp(phone.slice(-11)) })
      .sort({ createdAt: -1 })
      .limit(5);
    if (!orders.length) return res.status(404).json({ message: 'No order found for this phone number' });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin: all orders
router.get('/', protect, admin, async (req, res) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    const orders = await Order.find(filter)
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin: update order status
router.patch('/:id/status', protect, admin, async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    order.status = status;
    await order.save();
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin: delete order
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    // Restore stock
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.qty, sold: -item.qty } });
    }
    res.json({ message: 'Order deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
