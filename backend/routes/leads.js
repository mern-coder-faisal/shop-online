const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const Lead = require('../models/Lead');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();

// Normalize BD phone: 880XXXXXXXXXX / +880 / 01XXXXXXXXX -> 01XXXXXXXXX
const normPhone = (p) => {
  let d = String(p || '').replace(/\D/g, '');
  if (d.startsWith('880') && d.length === 13) d = '0' + d.slice(3);
  if (d.startsWith('88') && d.length === 12) d = '0' + d.slice(2);
  if (d.length === 10 && d.startsWith('1')) d = '0' + d;
  return d;
};

// Vercel e local FS read-only — tai okhane file host e upload hoy
const onVercel = !!process.env.VERCEL;
const uploadDir = onVercel ? '/tmp/uploads' : path.join(__dirname, '..', 'uploads');
if (!onVercel && !fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const storage = onVercel
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: uploadDir,
      filename: (req, file, cb) => cb(null, 'doc-' + Date.now() + '-' + file.originalname.replace(/\s/g, '_')),
    });
const upload = multer({
  storage,
  limits: { fileSize: (onVercel ? 3 : 8) * 1024 * 1024 }, // Vercel e base64 fallback er jonno choto limit
  fileFilter: (req, file, cb) =>
    /jpeg|jpg|png|webp|pdf/.test(file.mimetype) ? cb(null, true) : cb(new Error('Images/PDF only')),
});
async function uploadToCatbox(file) {
  try {
    const form = new FormData();
    form.append('reqtype', 'fileupload');
    form.append('fileToUpload', new Blob([file.buffer], { type: file.mimetype }), file.originalname);
    const r = await fetch('https://catbox.moe/user/api.php', { method: 'POST', body: form });
    const url = (await r.text()).trim();
    if (url.startsWith('http')) return url;
  } catch {}
  // Fallback: base64 data URL — DB te save hoye jay, kokhono haray na
  return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
}

// Public: upload document (NID etc.)
router.post('/upload', upload.array('documents', 3), async (req, res) => {
  try {
    const urls = onVercel
      ? await Promise.all((req.files || []).map(uploadToCatbox))
      : (req.files || []).map((f) => `/uploads/${f.filename}`);
    res.json({ documents: urls });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Public: capture/upsert lead by phone — same number = one lead, products merge
router.post('/', async (req, res) => {
  try {
    const { phone, name, items, total, documents, source } = req.body;
    if (!phone) return res.status(400).json({ message: 'Phone required' });
    const digits = normPhone(phone);
    const incoming = (items || []).map((i) => ({
      name: i.name, slug: i.slug || '', link: i.link || '',
      image: i.image || '', price: i.price || 0, qty: i.qty || 1, variation: i.variation || '',
    }));

    const mergeItems = (target, src) => {
      let added = false;
      for (const it of src) {
        const ex = target.items.find((x) => x.name === it.name && x.variation === it.variation);
        if (ex) { ex.qty += it.qty; added = true; }
        else { target.items.push(it); added = true; }
      }
      return added;
    };

    // Find ALL leads with this phone — merge duplicates into the oldest one
    const existing = await Lead.find({ phone: digits }).sort({ createdAt: 1 });
    let lead;
    if (existing.length > 1) {
      lead = existing[0];
      for (const dup of existing.slice(1)) {
        mergeItems(lead, dup.items);
        if (dup.documents?.length) lead.documents.push(...dup.documents);
        if (!lead.name && dup.name) lead.name = dup.name;
        await dup.deleteOne();
      }
    } else {
      lead = existing[0];
    }

    if (lead) {
      const added = mergeItems(lead, incoming);
      if (!lead.name && name) lead.name = name;
      if (source === 'quick-order' && lead.source !== 'checkout') lead.source = 'quick-order';
      if (added && lead.status === 'ordered') lead.status = 'new';
      if (documents?.length) lead.documents.push(...documents);
      lead.total = incoming.reduce((s, i) => s + (i.price || 0) * (i.qty || 1), 0) || lead.total;
      await lead.save();
    } else {
      try {
        lead = await Lead.create({
          phone: digits, name: name || '', items: incoming, total: total || 0,
          documents: documents || [], source: source || 'checkout', status: 'new',
        });
      } catch (e) {
        // Duplicate-key race — refetch and merge
        if (e.code === 11000) {
          lead = await Lead.findOne({ phone: digits });
          if (lead) { mergeItems(lead, incoming); await lead.save(); }
        } else throw e;
      }
    }
    res.status(201).json(lead);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin: all leads (abandoned carts etc.)
router.get('/', protect, admin, async (req, res) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    const leads = await Lead.find(filter).sort({ createdAt: -1 }).limit(200);
    res.json(leads);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin: delete lead
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    await Lead.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
