const express = require('express');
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

const { makeUpload, saveFile } = require('../lib/media');
const upload = makeUpload({ docs: true, maxMb: 4 });

// Public: upload a customer document (NID etc.). Stored privately: only an admin can open it.
router.post('/upload', upload.array('documents', 3), async (req, res, next) => {
  try {
    const urls = await Promise.all((req.files || []).map((f) => saveFile(f, { isPrivate: true })));
    res.json({ documents: urls });
  } catch (err) {
    next(err);
  }
});

// Public: capture/upsert lead by phone — same number = one lead, products merge
router.post('/', async (req, res) => {
  try {
    const { phone, total, source } = req.body;
    const name = typeof req.body.name === 'string' ? req.body.name.slice(0, 80) : '';
    const digits = normPhone(phone);
    if (!/^01[3-9]\d{8}$/.test(digits)) return res.status(400).json({ message: 'Valid phone required' });
    const s = (v, n = 200) => (typeof v === 'string' ? v.slice(0, n) : '');
    const incoming = (Array.isArray(req.body.items) ? req.body.items.slice(0, 30) : []).map((i) => ({
      name: s(i?.name), slug: s(i?.slug), link: s(i?.link),
      image: s(i?.image, 500), price: Math.max(0, Number(i?.price) || 0),
      qty: Math.min(99, Math.max(1, parseInt(i?.qty) || 1)), variation: s(i?.variation, 80),
    }));
    // Only documents stored through our own upload endpoint are accepted.
    const documents = (Array.isArray(req.body.documents) ? req.body.documents : [])
      .filter((d) => typeof d === 'string' && /^\/api\/media\/[a-f0-9]{24}$/.test(d)).slice(0, 3);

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
          phone: digits, name: name || '', items: incoming, total: Math.max(0, Number(total) || 0),
          documents, source: source === 'quick-order' ? 'quick-order' : 'checkout', status: 'new',
        });
      } catch (e) {
        // Duplicate-key race — refetch and merge
        if (e.code === 11000) {
          lead = await Lead.findOne({ phone: digits });
          if (lead) { mergeItems(lead, incoming); await lead.save(); }
        } else throw e;
      }
    }
    res.status(201).json({ ok: true });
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
