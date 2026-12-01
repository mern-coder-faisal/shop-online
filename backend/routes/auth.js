const express = require('express');
const User = require('../models/User');
const { signToken, protect } = require('../middleware/auth');

const router = express.Router();

const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  role: u.role,
  avatar: u.avatar,
});

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (await User.findOne({ email })) {
      return res.status(400).json({ message: 'Email already registered' });
    }
    const user = await User.create({ name, email, password, phone });
    res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    // Accept email OR phone number as identifier
    const id = String(email || '').trim();
    const isPhone = /^01\d{9}$/.test(id);
    const user = await User.findOne(isPhone ? { phone: id } : { email: id.toLowerCase() });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    res.json({ token: signToken(user._id), user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/me', protect, async (req, res) => {
  res.json(publicUser(req.user));
});

// Forgot password — sends a 6-digit reset code (demo: returned in response)
router.post('/forgot', async (req, res) => {
  try {
    const id = String(req.body.email || req.body.phone || '').trim();
    if (!id) return res.status(400).json({ message: 'Email or phone required' });
    const isPhone = /^01\d{9}$/.test(id);
    const user = await User.findOne(isPhone ? { phone: id } : { email: id.toLowerCase() });
    if (!user) return res.status(404).json({ message: 'Account not found' });
    const code = String(Math.floor(100000 + Math.random() * 900000));
    user.resetCode = code;
    user.resetExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await user.save();
    // TODO: production e ei code ta email/SMS e pathate hobe
    res.json({ message: 'Reset code generated', resetCode: code });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Reset password with code
router.post('/reset', async (req, res) => {
  try {
    const { email, phone, code, password } = req.body;
    const id = String(email || phone || '').trim();
    if (!id || !code || !password || password.length < 6) {
      return res.status(400).json({ message: 'Code and password (min 6 chars) required' });
    }
    const isPhone = /^01\d{9}$/.test(id);
    const user = await User.findOne(isPhone ? { phone: id } : { email: id.toLowerCase() });
    if (!user || user.resetCode !== String(code) || !user.resetExpires || user.resetExpires < new Date()) {
      return res.status(400).json({ message: 'Invalid or expired code' });
    }
    user.password = password;
    user.resetCode = '';
    user.resetExpires = null;
    await user.save();
    res.json({ token: signToken(user._id), user: publicUser(user), message: 'Password reset successful' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Set/change password (logged-in user — incl. guest auto-created accounts)
router.put('/password', protect, async (req, res) => {
  try {
    const { password, currentPassword } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    if (currentPassword && !(await req.user.matchPassword(currentPassword))) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    req.user.password = password;
    await req.user.save();
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
