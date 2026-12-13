// One-off data migration:
//  - moves inline base64 images (settings, banners, categories, products) into media storage
//  - guest accounts whose password was their phone number get a random password
// Writes a backup of every changed value to ./migrate-backup-<time>.json first.
// Usage: node scripts/migrate.js [--dry]
require('dotenv').config();
const fs = require('fs');
const mongoose = require('mongoose');
const { fromDataUrl } = require('../lib/media');
const Setting = require('../models/Setting');
const Banner = require('../models/Banner');
const Category = require('../models/Category');
const Product = require('../models/Product');
const User = require('../models/User');

const dry = process.argv.includes('--dry');
const isData = (v) => typeof v === 'string' && v.startsWith('data:');
// An upload that was cut off mid-way: PNG without its IEND chunk, JPEG without FFD9.
const truncated = (v) => {
  const m = /^data:([\w/+.-]+);base64,(.+)$/s.exec(v || '');
  if (!m) return false;
  const b = Buffer.from(m[2], 'base64');
  if (m[1] === 'image/png') return !b.subarray(-12).includes(Buffer.from('IEND'));
  if (m[1] === 'image/jpeg') return !(b[b.length - 2] === 0xff && b[b.length - 1] === 0xd9);
  return false;
};

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const backup = { settings: [], banners: [], categories: [], products: [], guests: [] };
  const conv = async (v) => (truncated(v) ? (console.log('broken image cleared'), '') : dry ? '[would convert]' : fromDataUrl(v));

  for (const s of await Setting.find({ key: { $in: ['logoUrl', 'faviconUrl', 'site'] } })) {
    if (s.key === 'site') {
      const site = JSON.parse(s.value || '{}');
      let changed = false;
      for (const k of ['logoUrl', 'faviconUrl']) if (isData(site[k])) { backup.settings.push({ key: 'site.' + k, value: site[k] }); site[k] = await conv(site[k]); changed = true; }
      if (changed && !dry) { s.value = JSON.stringify(site); await s.save(); }
    } else if (s.key === 'logoUrl' && isData(s.value) && process.argv.includes('--reset-logo')) {
      // The stored logo is almost fully transparent (only the bag handle is visible);
      // clearing it falls back to the official logo shipped with the site.
      backup.settings.push({ key: s.key, value: s.value });
      if (!dry) { s.value = ''; await s.save(); }
    } else if (isData(s.value)) {
      backup.settings.push({ key: s.key, value: s.value });
      if (!dry) { s.value = await conv(s.value); await s.save(); }
    }
  }
  for (const b of await Banner.find()) {
    let changed = false;
    for (const k of ['image', 'imageMobile']) if (isData(b[k])) { backup.banners.push({ id: b._id, k, value: b[k] }); b[k] = await conv(b[k]); changed = true; }
    if (changed && !dry) await b.save();
  }
  for (const c of await Category.find()) {
    if (isData(c.image)) { backup.categories.push({ id: c._id, value: c.image }); if (!dry) { c.image = await conv(c.image); await c.save(); } }
  }
  for (const p of await Product.find({ images: { $regex: '^data:' } })) {
    backup.products.push({ id: p._id, images: p.images });
    if (!dry) { p.images = await Promise.all(p.images.map((i) => (isData(i) ? conv(i) : i))); await p.save(); }
  }
  for (const u of await User.find({ email: /@guest\.shopbd$/ })) {
    if (u.phone && (await u.matchPassword(u.phone))) {
      backup.guests.push({ id: u._id });
      if (!dry) { u.password = require('crypto').randomBytes(24).toString('hex'); u.needsPassword = true; await u.save(); }
    }
  }

  const file = `migrate-backup-${Date.now()}.json`;
  fs.writeFileSync(file, JSON.stringify(backup));
  console.log(dry ? 'DRY RUN' : 'DONE', {
    settings: backup.settings.length, banners: backup.banners.length, categories: backup.categories.length,
    products: backup.products.length, guestPasswordsReset: backup.guests.length, backup: file,
  });
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
