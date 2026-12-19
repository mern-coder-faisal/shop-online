const crypto = require('crypto');
const express = require('express');
const User = require('../models/User');
const { signToken, protect } = require('../middleware/auth');
const { sendMail } = require('../lib/mailer');

const router = express.Router();

const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  role: u.role,
  avatar: u.avatar || (u.email && !u.email.endsWith('@guest.shopbd') ? gravatar(u.email) : ''),
  needsPassword: !!u.needsPassword,
  createdAt: u.createdAt,
  addresses: (u.addresses || []).map((a) => ({
    id: a._id,
    label: a.label,
    name: a.name,
    phone: a.phone,
    address: a.address,
    city: a.city,
    area: a.area,
    isDefault: !!a.isDefault,
  })),
});

const str = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const gravatar = (email) =>
  `https://www.gravatar.com/avatar/${crypto.createHash('md5').update(String(email).trim().toLowerCase()).digest('hex')}?s=200&d=mp`;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const hashCode = (code) => crypto.createHash('sha256').update(String(code)).digest('hex');

router.post('/register', async (req, res, next) => {
  try {
    const name = str(req.body.name, 80);
    const email = str(req.body.email, 120).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const phone = str(req.body.phone, 20).replace(/\D/g, '');
    if (!name || !EMAIL_RE.test(email) || password.length < 6) {
      return res.status(400).json({ message: 'Name, a valid email and a password of at least 6 characters are required' });
    }
    if (await User.findOne({ email })) {
      return res.status(400).json({ message: 'This email is already registered. Try logging in.' });
    }
    const user = await User.create({ name, email, password, phone });
    res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const id = str(req.body.email, 120);
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!id || !password) return res.status(400).json({ message: 'Email or phone and password are required' });
    const isPhone = /^01\d{9}$/.test(id);
    const user = await User.findOne(isPhone ? { phone: id } : { email: id.toLowerCase() });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Wrong email/phone or password' });
    }
    res.json({ token: signToken(user._id), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

router.get('/me', protect, async (req, res) => {
  res.json(publicUser(req.user));
});

// Update own profile
router.put('/me', protect, async (req, res, next) => {
  try {
    const name = str(req.body.name, 80);
    const phone = str(req.body.phone, 20).replace(/\D/g, '');
    if (name) req.user.name = name;
    if (phone) req.user.phone = phone;
    if (typeof req.body.avatar === 'string') req.user.avatar = str(req.body.avatar, 500);
    await req.user.save();
    res.json(publicUser(req.user));
  } catch (err) {
    next(err);
  }
});

// Forgot password: a 6-digit code is emailed. The code is never returned in
// the response, and the reply is the same whether the account exists or not.
router.post('/forgot', async (req, res, next) => {
  const generic = {
    message: 'If an account exists for this email, a reset code has been sent. If you signed up with a phone number, contact support to reset your password.',
  };
  try {
    const id = str(req.body.email || req.body.phone, 120).toLowerCase();
    if (!id) return res.status(400).json({ message: 'Email is required' });
    const user = EMAIL_RE.test(id) ? await User.findOne({ email: id }) : null;
    if (user && !user.email.endsWith('@guest.shopbd')) {
      const code = String(crypto.randomInt(100000, 1000000));
      user.resetCode = hashCode(code);
      user.resetExpires = new Date(Date.now() + 15 * 60 * 1000);
      user.resetAttempts = 0;
      await user.save();
      await sendMail({
        to: user.email,
        subject: 'Your password reset code',
        text: `Your reset code is ${code}. It expires in 15 minutes. If you did not ask for this, ignore this email.`,
      }).catch((e) => console.error('mail failed', e.message));
    }
    res.json(generic);
  } catch (err) {
    next(err);
  }
});

router.post('/reset', async (req, res, next) => {
  try {
    const id = str(req.body.email || req.body.phone, 120).toLowerCase();
    const code = str(String(req.body.code ?? ''), 10);
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!id || !code || password.length < 6) {
      return res.status(400).json({ message: 'Code and a password of at least 6 characters are required' });
    }
    const user = await User.findOne({ email: id });
    const bad = () => res.status(400).json({ message: 'Invalid or expired code' });
    if (!user || !user.resetCode || !user.resetExpires || user.resetExpires < new Date()) return bad();
    if ((user.resetAttempts || 0) >= 5) {
      user.resetCode = '';
      await user.save();
      return bad();
    }
    if (user.resetCode !== hashCode(code)) {
      user.resetAttempts = (user.resetAttempts || 0) + 1;
      await user.save();
      return bad();
    }
    user.password = password;
    user.resetCode = '';
    user.resetExpires = null;
    user.resetAttempts = 0;
    user.needsPassword = false;
    await user.save();
    res.json({ token: signToken(user._id), user: publicUser(user), message: 'Password reset successful' });
  } catch (err) {
    next(err);
  }
});

// Change password. The current password is required, except for an account
// created at checkout that has never had a password set.
router.put('/password', protect, async (req, res, next) => {
  try {
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const currentPassword = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    if (!req.user.needsPassword) {
      const full = await User.findById(req.user._id);
      if (!currentPassword || !(await full.matchPassword(currentPassword))) {
        return res.status(400).json({ message: 'Current password is incorrect' });
      }
    }
    const user = await User.findById(req.user._id);
    user.password = password;
    user.needsPassword = false;
    await user.save();
    res.json({ message: 'Password updated', user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

// ---- Saved delivery addresses (max 5 per user) ----
const MAX_ADDRESSES = 5;
const cleanAddress = (b = {}) => ({
  label: str(b.label, 30) || 'Home',
  name: str(b.name, 80),
  phone: str(b.phone, 20).replace(/\D/g, ''),
  address: str(b.address, 250),
  city: str(b.city, 60),
  area: str(b.area, 60),
});
const addressValid = (a) => a.name && /^01\d{9}$/.test(a.phone) && a.address;
const BAD_ADDRESS = { message: 'Name, a valid 11-digit mobile number and address are required' };

router.post('/addresses', protect, async (req, res, next) => {
  try {
    const a = cleanAddress(req.body);
    if (!addressValid(a)) return res.status(400).json(BAD_ADDRESS);
    if (req.user.addresses.length >= MAX_ADDRESSES) {
      return res.status(400).json({ message: `You can save up to ${MAX_ADDRESSES} addresses` });
    }
    req.user.addresses.push({ ...a, isDefault: req.user.addresses.length === 0 });
    await req.user.save();
    res.status(201).json(publicUser(req.user));
  } catch (err) {
    next(err);
  }
});

router.put('/addresses/:id/default', protect, async (req, res, next) => {
  try {
    const target = req.user.addresses.id(req.params.id);
    if (!target) return res.status(404).json({ message: 'Address not found' });
    req.user.addresses.forEach((x) => {
      x.isDefault = x._id.equals(target._id);
    });
    await req.user.save();
    res.json(publicUser(req.user));
  } catch (err) {
    next(err);
  }
});

router.put('/addresses/:id', protect, async (req, res, next) => {
  try {
    const target = req.user.addresses.id(req.params.id);
    if (!target) return res.status(404).json({ message: 'Address not found' });
    const a = cleanAddress(req.body);
    if (!addressValid(a)) return res.status(400).json(BAD_ADDRESS);
    target.set(a);
    await req.user.save();
    res.json(publicUser(req.user));
  } catch (err) {
    next(err);
  }
});

router.delete('/addresses/:id', protect, async (req, res, next) => {
  try {
    const target = req.user.addresses.id(req.params.id);
    if (!target) return res.status(404).json({ message: 'Address not found' });
    const wasDefault = target.isDefault;
    req.user.addresses.pull(target._id);
    if (wasDefault && req.user.addresses.length) req.user.addresses[0].isDefault = true;
    await req.user.save();
    res.json(publicUser(req.user));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
