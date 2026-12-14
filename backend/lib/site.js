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
    {
      slug: 'about',
      title: 'About us',
      body: `ShopBD is an online store for genuine everyday products, delivered across Bangladesh.\n\n## What we do\n\nWe bring together quality products from trusted brands — electronics, fashion, home & kitchen, groceries and more — so you can shop everything you need from one place.\n\n- Genuine products sourced from official distributors\n- Cash on delivery, so you pay only when your order arrives\n- Fast delivery inside Dhaka and reliable nationwide shipping\n\n## Our promise\n\nEvery product is checked before dispatch. If something isn't right, our support team is here to help — message us through the contact details in the footer and we'll sort it out quickly.`,
    },
    {
      slug: 'privacy',
      title: 'Privacy policy',
      body: `This policy explains what information we collect when you use ShopBD and how we use it.\n\n## Information we collect\n\n- Account details: your name, email address and mobile number when you register\n- Order details: products you buy, delivery address and phone number\n- Payment: we do not store card numbers — payments are handled on delivery or by the payment provider\n\n## How we use it\n\n- To process and deliver your orders\n- To contact you about your order, delivery updates and offers you opted into\n- To improve our store and prevent fraud\n\n## Who we share it with\n\nWe share only what's needed with delivery partners and payment providers to fulfil your order. We never sell your personal data.\n\n## Your choices\n\nYou can view and update your account details anytime from My Account, or contact us to delete your account and data.`,
    },
    {
      slug: 'terms',
      title: 'Terms & conditions',
      body: `Please read these terms before shopping on ShopBD.\n\n## Orders\n\n- Placing an order is an offer to buy — it is confirmed once we dispatch it\n- Prices and availability may change; the price shown at checkout applies\n- We may cancel an order if an item is out of stock or pricing was wrong\n\n## Payment\n\n- Cash on delivery is available nationwide\n- Online payments are processed securely by our payment partners\n\n## Delivery\n\n- Inside Dhaka: typically 1–2 working days\n- Outside Dhaka: 2–5 working days depending on location\n\n## Returns & refunds\n\nUnused products in original condition can be returned within 7 days of delivery. See our Returns & refunds page for details.\n\n## Liability\n\nWe work hard to show accurate product information, but images and descriptions may occasionally vary slightly from the delivered item.`,
    },
    {
      slug: 'returns',
      title: 'Returns & refunds',
      body: `Changed your mind or received a wrong item? Here's how returns work.\n\n## Eligibility\n\n- Request a return within 7 days of delivery\n- Product must be unused, in original packaging with tags attached\n- Damaged or defective items are always eligible — we'll replace or refund them\n\n## How to return\n\n1. Contact us with your order ID and reason\n2. Our team will confirm and arrange pickup or a drop-off point\n3. Once we receive and check the item, we process your refund\n\n## Refunds\n\n- Refunds go back to the original payment method, or as store credit if you prefer\n- Cash on delivery orders are refunded to your bKash/Nagad/bank account\n- Refunds are usually processed within 3–5 working days\n\n## Not returnable\n\n- Personal care and beauty products once opened\n- Customised or made-to-order items\n- Gift cards and digital products`,
    },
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
