const Setting = require('../models/Setting');

// Everything an admin can change about the storefront lives in one JSON
// document (Setting key "site"). Defaults fill any field the admin never set.
const DEFAULT_SITE = {
  siteName: 'ShopBD',
  tagline: 'Everyday shopping, delivered across Bangladesh',
  logoUrl: '',
  faviconUrl: '',
  seo: {
    title: 'ShopBD — Online Shopping in Bangladesh',
    description: 'Genuine products, fair prices and cash on delivery across Bangladesh.',
  },
  announcement: { enabled: true, text: 'Free delivery on orders over ৳2,000', link: '/products' },
  contact: {
    phone: '',
    email: '',
    whatsapp: '',
    address: '',
    hours: 'Sat–Thu, 9am–9pm',
  },
  social: { facebook: '', instagram: '', youtube: '', tiktok: '' },
  delivery: {
    inside: 60,
    outside: 100,
    freeThreshold: 2000,
    insideLabel: 'Inside Dhaka',
    outsideLabel: 'Outside Dhaka',
    insideEta: '1–2 days',
    outsideEta: '3–5 days',
  },
  payments: { cod: true, bkash: false, nagad: false },
  home: {
    sections: [
      { id: 'hero', enabled: true },
      { id: 'promise', enabled: true },
      { id: 'deals', enabled: true },
      { id: 'categories', enabled: true },
      { id: 'featured', enabled: true },
      { id: 'new', enabled: true },
      { id: 'departments', enabled: true },
      { id: 'popular', enabled: true },
    ],
    heroTitle: 'Everything you need, delivered to your door.',
    heroText: 'Genuine products from brands you trust. Pay cash when it arrives.',
    heroCta: 'Start shopping',
  },
  promises: [
    { title: 'Cash on delivery', text: 'Pay when your order arrives' },
    { title: '7-day returns', text: 'Changed your mind? Send it back' },
    { title: '100% genuine', text: 'Sourced from official distributors' },
    { title: 'Fast delivery', text: '1–2 days inside Dhaka' },
  ],
  footer: {
    about: 'ShopBD is an online store for genuine everyday products, delivered across Bangladesh with cash on delivery.',
  },
  pages: [
    { slug: 'about', title: 'About us', body: 'Tell your customers who you are. Edit this page from Admin → Site settings → Pages.' },
    { slug: 'privacy', title: 'Privacy policy', body: 'Describe how you collect and use customer data. Edit this page from Admin → Site settings → Pages.' },
    { slug: 'terms', title: 'Terms & conditions', body: 'Your terms of sale. Edit this page from Admin → Site settings → Pages.' },
    { slug: 'returns', title: 'Returns & refunds', body: 'Explain your return policy. Edit this page from Admin → Site settings → Pages.' },
  ],
  metaPixelId: '',
};

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
function merge(base, over) {
  if (!isObj(over)) return base;
  const out = { ...base };
  for (const [k, v] of Object.entries(over)) {
    if (!(k in base)) continue; // ignore unknown keys
    if (isObj(base[k])) out[k] = merge(base[k], v);
    else if (Array.isArray(base[k])) out[k] = Array.isArray(v) ? v : base[k];
    else if (typeof base[k] === 'number') out[k] = Number.isFinite(Number(v)) ? Number(v) : base[k];
    else if (typeof base[k] === 'boolean') out[k] = Boolean(v);
    else out[k] = v == null ? '' : String(v).slice(0, 20000);
  }
  return out;
}

let cache = null;
let cacheAt = 0;

async function getSite() {
  if (cache && Date.now() - cacheAt < 30_000) return cache;
  const docs = await Setting.find({
    key: { $in: ['site', 'deliveryInside', 'deliveryOutside', 'logoUrl', 'faviconUrl', 'siteName', 'metaPixelId'] },
  }).lean();
  const m = Object.fromEntries(docs.map((d) => [d.key, d.value]));
  let stored = {};
  try { stored = m.site ? JSON.parse(m.site) : {}; } catch {}
  // Older single-key settings, used until the admin saves the new settings once.
  const legacy = {
    siteName: m.siteName || undefined,
    logoUrl: m.logoUrl || undefined,
    faviconUrl: m.faviconUrl || undefined,
    metaPixelId: m.metaPixelId || undefined,
    delivery: { inside: m.deliveryInside, outside: m.deliveryOutside },
  };
  const clean = (o) => JSON.parse(JSON.stringify(o));
  cache = merge(merge(DEFAULT_SITE, clean(legacy)), stored);
  cacheAt = Date.now();
  return cache;
}

async function saveSite(input) {
  const current = await getSite();
  const next = merge(current, input);
  next.pages = (next.pages || [])
    .filter((p) => p && p.slug)
    .map((p) => ({
      slug: String(p.slug).toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 60),
      title: String(p.title || '').slice(0, 120),
      body: String(p.body || '').slice(0, 20000),
    }));
  await Setting.findOneAndUpdate({ key: 'site' }, { value: JSON.stringify(next) }, { upsert: true });
  cache = next;
  cacheAt = Date.now();
  return next;
}

module.exports = { DEFAULT_SITE, getSite, saveSite };
