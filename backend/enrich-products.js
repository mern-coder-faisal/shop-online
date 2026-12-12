// Enrich all products: real keyword-matched images (Openverse),
// proper descriptions per category, and color variation images.
// Usage: node enrich-products.js [--dry]
require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./models/Product');
const Category = require('./models/Category');

const DRY = process.argv.includes('--dry');
const SLEEP_MS = 120;
const imgCache = new Map();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const STOP = new Set(['set', 'pcs', 'pc', 'pack', 'pk', 'for', 'the', 'a', 'an', 'with', 'and', '&', 'of', 'in', 'on', '-']);

function keywords(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w) && w.length > 1)
    .join(' ');
}

async function searchImages(query, count = 3) {
  if (imgCache.has(query)) return imgCache.get(query);
  let out = [];
  try {
    const res = await fetch(
      `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=${count * 3}&license_type=all`
    );
    const data = await res.json();
    out = (data.results || [])
      .filter((r) => r.url && /^https?:/.test(r.url) && (r.width || 0) >= 400)
      .slice(0, count)
      .map((r) => r.url);
  } catch (e) {
    console.log('  ! search failed:', query, e.message);
  }
  imgCache.set(query, out);
  await sleep(SLEEP_MS);
  return out;
}

// Category → search keyword, brand pool, description template
const CAT = {
  electronics: {
    kw: 'electronics gadget',
    brands: ['TechZone', 'Generic', 'Apex'],
    desc: (n) => `${n} — premium quality electronics item with reliable performance and durable build. Designed for everyday use, it combines functionality with modern style. Backed by brand warranty and fast nationwide delivery.`,
  },
  'mobile-accessories': {
    kw: 'mobile phone accessory',
    brands: ['Generic', 'TechZone'],
    desc: (n) => `${n} — essential mobile accessory crafted for protection and convenience. Compatible with all major smartphone brands, made from durable materials for long-lasting use. Easy to install and backed by warranty.`,
  },
  'computer-it': {
    kw: 'computer laptop',
    brands: ['TechZone', 'Generic'],
    desc: (n) => `${n} — high-performance computer and IT accessory for work, study and gaming. Built with quality components for smooth and reliable operation. Includes manufacturer warranty and nationwide delivery support.`,
  },
  'home-kitchen': {
    kw: 'home kitchen',
    brands: ['Nestora', 'Generic'],
    desc: (n) => `${n} — stylish and practical home & kitchen essential that makes daily life easier. Food-safe, durable materials with easy maintenance. Perfect gift for your home.`,
  },
  'fashion-men': {
    kw: 'men fashion clothing',
    brands: ['Vanish', 'Generic'],
    desc: (n) => `${n} — premium men's fashion wear with modern fit and comfortable fabric. Suitable for casual and semi-formal occasions. Available in multiple sizes with easy exchange.`,
  },
  'fashion-women': {
    kw: 'women fashion clothing',
    brands: ['NOVA', 'Generic'],
    desc: (n) => `${n} — elegant women's fashion piece crafted with attention to detail. Soft, comfortable fabric with a flattering fit for every occasion. Easy returns and size exchange available.`,
  },
  'beauty-personal-care': {
    kw: 'beauty cosmetics',
    brands: ['GlowUp', 'Generic'],
    desc: (n) => `${n} — carefully formulated beauty & personal care product for healthy, radiant skin. Dermatologically tested, free from harmful chemicals. Suitable for all skin types.`,
  },
  'groceries-food': {
    kw: 'grocery food',
    brands: ['PRAN', 'Radhuni', 'Generic'],
    desc: (n) => `${n} — authentic, hygienically packed food product from a trusted Bangladeshi brand. Fresh quality guaranteed with long shelf life. Fast delivery across Bangladesh.`,
  },
  'sports-fitness': {
    kw: 'sports fitness equipment',
    brands: ['FitPro', 'Generic'],
    desc: (n) => `${n} — professional sports & fitness equipment built for durability and performance. Perfect for home workouts and gym training. Ergonomic design ensures comfort and safety.`,
  },
  'toys-baby': {
    kw: 'toy baby',
    brands: ['LittleJoy', 'Generic'],
    desc: (n) => `${n} — fun and safe toy for children, made from non-toxic, child-safe materials. Bright colors and engaging design keep kids entertained for hours. Ideal gift for birthdays and occasions.`,
  },
  'books-stationery': {
    kw: 'book stationery',
    brands: ['Generic'],
    desc: (n) => `${n} — quality books & stationery for students and professionals. Durable pages, premium print quality and comfortable writing experience. Fast delivery all over Bangladesh.`,
  },
  automobile: {
    kw: 'car automobile accessory',
    brands: ['AutoCare', 'Generic'],
    desc: (n) => `${n} — reliable automobile accessory designed for vehicle safety and convenience. Made from sturdy materials that withstand daily driving conditions. Easy to install with long service life.`,
  },
  watches: {
    kw: 'watch wristwatch',
    brands: ['Chrono', 'Generic'],
    desc: (n) => `${n} — elegant wristwatch combining style and precision. Stainless steel build with clear dial and comfortable strap. Water-resistant and backed by warranty. Ideal for daily and formal wear.`,
  },
  jewelry: {
    kw: 'jewelry necklace',
    brands: ['Glamour', 'Generic'],
    desc: (n) => `${n} — exquisite jewelry piece crafted with fine finish and premium materials. Elegant design suitable for parties, weddings and everyday elegance. Comes with gift box and warranty.`,
  },
};

const FALLBACK_KW = 'product';

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const categories = await Category.find().lean();
  const catMap = new Map(categories.map((c) => [String(c._id), c]));
  const products = await Product.find({ isActive: true }).lean();
  console.log(`Enriching ${products.length} products...`);

  let done = 0, failed = 0;
  for (const p of products) {
    const cat = catMap.get(String(p.category));
    const conf = CAT[cat?.slug] || { kw: FALLBACK_KW, brands: ['Generic'], desc: (n) => `${n} — quality product with fast nationwide delivery and brand warranty.` };
    const kw = keywords(p.name);
    const q = kw || conf.kw;

    // Main images — try product-name keywords first, fallback to category keyword
    let imgs = await searchImages(q, 3);
    if (imgs.length < 2) {
      const more = await searchImages(conf.kw, 3);
      imgs = [...new Set([...imgs, ...more])].slice(0, 3);
    }
    if (!imgs.length) { failed++; console.log('  ! no images:', p.name); continue; }

    const brand = conf.brands[Math.abs(hash(p.name)) % conf.brands.length];
    const update = {
      images: imgs,
      description: conf.desc(p.name),
      brand: p.brand && p.brand !== 'Generic' ? p.brand : brand,
    };

    // Variation option images (color etc.)
    if (Array.isArray(p.variations) && p.variations.length) {
      const variations = [];
      for (const v of p.variations) {
        const nv = { name: v.name, options: v.options || [] };
        if (v.name && /color|colour/i.test(v.name) && nv.options.length) {
          const optionImages = {};
          for (const opt of nv.options) {
            const q2 = `${q} ${opt}`.trim();
            const res = await searchImages(q2, 1);
            optionImages[opt] = res[0] || imgs[0];
          }
          nv.optionImages = optionImages;
        } else if (v.optionImages && typeof v.optionImages === 'object') {
          nv.optionImages = v.optionImages; // keep non-color variation images as-is
        }
        variations.push(nv);
      }
      update.variations = variations;
    }

    if (!DRY) await Product.updateOne({ _id: p._id }, { $set: update });
    done++;
    if (done % 10 === 0) console.log(`  ${done}/${products.length} done (${imgCache.size} unique queries)`);
  }
  console.log(`Done: ${done} enriched, ${failed} failed. Cache: ${imgCache.size} queries.`);
  await mongoose.disconnect();
})();

function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }
