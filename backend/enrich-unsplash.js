// Replace product + category images with premium Unsplash photos.
// Keyword-matched per product name / category; rotates through results
// to minimize duplicates. Usage: node enrich-unsplash.js [--dry]
require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./models/Product');
const Category = require('./models/Category');

const DRY = process.argv.includes('--dry');
const SLEEP_MS = 450;
const queryCache = new Map();
const usedIds = new Set();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const STOP = new Set(['set', 'pcs', 'pc', 'pack', 'pk', 'for', 'the', 'a', 'an', 'with', 'and', '&', 'of', 'in', 'on', '-', 'new', 'best']);

function keywords(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w) && w.length > 1)
    .join(' ');
}

function cleanUrl(raw) {
  const base = raw.split('?')[0];
  return `${base}?auto=format&fit=crop&w=1200&q=80`;
}

async function searchUnsplash(query, perPage = 12) {
  const key = query.toLowerCase();
  if (queryCache.has(key)) return queryCache.get(key);
  let out = [];
  try {
    const res = await fetch(
      `https://unsplash.com/napi/search/photos?query=${encodeURIComponent(query)}&per_page=${perPage}`
    );
    const data = await res.json();
    out = (data.results || [])
      .filter((r) => {
        const raw = r.urls?.raw || '';
        return raw.startsWith('https://images.unsplash.com/') && !r.premium && (r.width || 0) >= 1200;
      })
      .map((r) => ({ id: r.id, url: cleanUrl(r.urls.raw) }));
  } catch (e) {
    console.log('  ! unsplash failed:', query, e.message);
  }
  queryCache.set(key, out);
  await sleep(SLEEP_MS);
  return out;
}

// Pick `n` images from results, preferring unused photo IDs, rotating start.
function pick(results, n, offset = 0) {
  if (!results.length) return [];
  const fresh = results.filter((r) => !usedIds.has(r.id));
  const pool = fresh.length >= n ? fresh : results;
  const picked = [];
  for (let i = 0; i < pool.length && picked.length < n; i++) {
    const r = pool[(offset + i * 3) % pool.length];
    if (!picked.includes(r)) picked.push(r);
  }
  picked.forEach((r) => usedIds.add(r.id));
  return picked.map((r) => r.url);
}

const CAT_KW = {
  electronics: 'headphones speaker gadget electronics',
  'mobile-accessories': 'smartphone earbuds charger phone accessories',
  'computer-it': 'laptop keyboard monitor desk setup',
  'home-kitchen': 'kitchenware cookware coffee maker home',
  'fashion-men': 'men fashion clothing streetwear',
  'fashion-women': 'women fashion dress handbag clothing',
  'beauty-personal-care': 'skincare serum cosmetics perfume',
  'groceries-food': 'grocery food pantry products',
  'sports-fitness': 'dumbbells yoga mat running shoes fitness',
  'toys-baby': 'wooden toys plush baby products',
  'books-stationery': 'books notebooks stationery desk',
  automobile: 'car interior vehicle accessories',
  watches: 'wristwatch chronograph luxury watch',
  jewelry: 'rings necklace earrings jewelry',
};

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const categories = (await Category.find({ isActive: { $ne: false } }).lean()).filter(
    (c) => !c.image || !c.image.includes('unsplash.com')
  );
  const catMap = new Map(categories.map((c) => [String(c._id), c]));
  const products = (await Product.find({ isActive: true }).lean()).filter(
    (p) => !(p.images || []).some((i) => i && i.includes('unsplash.com'))
  );
  console.log(`Unsplash-enriching ${products.length} products + ${categories.length} categories...`);

  // Categories first
  for (const cat of categories) {
    const q = CAT_KW[cat.slug] || `${cat.name} product`;
    const res = await searchUnsplash(q, 8);
    const imgs = pick(res, 1, 0);
    if (imgs.length && !DRY) {
      await Category.updateOne({ _id: cat._id }, { $set: { image: imgs[0] } });
    }
    console.log(`  cat ${cat.slug}: ${imgs.length ? 'ok' : 'FAILED'}`);
  }

  // Products
  let done = 0, failed = 0;
  for (let idx = 0; idx < products.length; idx++) {
    const p = products[idx];
    const cat = catMap.get(String(p.category));
    const catKw = CAT_KW[cat?.slug] || 'product';
    const kw = keywords(p.name);

    let imgs = [];
    if (kw) {
      const res = await searchUnsplash(`${kw} product`, 12);
      imgs = pick(res, 3, idx);
    }
    if (imgs.length < 2) {
      const res = await searchUnsplash(catKw, 12);
      imgs = [...new Set([...imgs, ...pick(res, 3 - imgs.length, idx)])];
    }
    if (!imgs.length) { failed++; console.log('  ! no image:', p.name); continue; }

    const update = { images: imgs.slice(0, 3) };

    // Color variation images
    if (Array.isArray(p.variations) && p.variations.length) {
      const variations = [];
      for (const v of p.variations) {
        const nv = { name: v.name, options: v.options || [] };
        if (v.name && /color|colour/i.test(v.name) && nv.options.length) {
          const optionImages = {};
          for (const opt of nv.options) {
            const q2 = `${kw || catKw} ${opt}`.trim();
            const res = await searchUnsplash(q2, 6);
            const [u] = pick(res, 1, idx);
            optionImages[opt] = u || imgs[0];
          }
          nv.optionImages = optionImages;
        } else if (v.optionImages && typeof v.optionImages === 'object') {
          nv.optionImages = v.optionImages;
        }
        variations.push(nv);
      }
      update.variations = variations;
    }

    if (!DRY) await Product.updateOne({ _id: p._id }, { $set: update });
    done++;
    if (done % 10 === 0) console.log(`  ${done}/${products.length} products done`);
  }
  console.log(`Done: ${done} products, ${failed} failed. Unique queries: ${queryCache.size}, photos used: ${usedIds.size}`);
  await mongoose.disconnect();
})();
