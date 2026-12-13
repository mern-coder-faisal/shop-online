const mongoose = require('mongoose');
const multer = require('multer');
const jwt = require('jsonwebtoken');

// Files live in MongoDB so they survive serverless deploys (Vercel has no
// persistent disk). Public images are served with long cache headers; private
// files (customer documents) need an admin token.
const mediaSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },
    mime: { type: String, required: true },
    size: { type: Number, default: 0 },
    name: { type: String, default: '' },
    private: { type: Boolean, default: false },
  },
  { timestamps: true }
);
const Media = mongoose.models.Media || mongoose.model('Media', mediaSchema);

const IMAGE_TYPES = /^image\/(jpeg|png|webp|gif|avif|svg\+xml|x-icon|vnd\.microsoft\.icon)$/;
const DOC_TYPES = /^(image\/(jpeg|png|webp)|application\/pdf)$/;

const makeUpload = ({ docs = false, maxMb = 4 } = {}) =>
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxMb * 1024 * 1024 },
    fileFilter: (req, file, cb) =>
      (docs ? DOC_TYPES : IMAGE_TYPES).test(file.mimetype)
        ? cb(null, true)
        : cb(Object.assign(new Error(docs ? 'Only images or PDF allowed' : 'Only images allowed'), { status: 400 })),
  });

const urlFor = (doc) => `/api/media/${doc._id}`;

async function saveFile(file, { isPrivate = false } = {}) {
  const doc = await Media.create({
    data: file.buffer,
    mime: file.mimetype,
    size: file.size,
    name: String(file.originalname || '').slice(0, 120),
    private: isPrivate,
  });
  return urlFor(doc);
}

// Turn a data: URL into a stored media file. Anything else is returned as is.
async function fromDataUrl(value) {
  const m = /^data:([\w/+.-]+);base64,(.+)$/s.exec(value || '');
  if (!m) return value;
  const buffer = Buffer.from(m[2], 'base64');
  const doc = await Media.create({ data: buffer, mime: m[1], size: buffer.length });
  return urlFor(doc);
}

async function serve(req, res) {
  if (!/^[a-f0-9]{24}$/i.test(req.params.id)) return res.status(404).end();
  const doc = await Media.findById(req.params.id).lean();
  if (!doc) return res.status(404).end();
  if (doc.private) {
    try {
      const token = req.query.token || (req.headers.authorization || '').replace(/^Bearer /, '');
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const User = require('../models/User');
      const user = await User.findById(decoded.id).select('role').lean();
      if (!user || user.role !== 'admin') throw new Error('forbidden');
    } catch {
      return res.status(403).json({ message: 'Admin access only' });
    }
    res.set('Cache-Control', 'private, no-store');
  } else {
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
  }
  res.set('Content-Type', doc.mime);
  res.set('X-Content-Type-Options', 'nosniff');
  // SVG can carry script; never let it run when opened directly.
  if (doc.mime === 'image/svg+xml') res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
  res.send(doc.data.buffer ? Buffer.from(doc.data.buffer) : doc.data);
}

module.exports = { Media, makeUpload, saveFile, fromDataUrl, serve };
