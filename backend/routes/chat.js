const express = require('express');
const router = express.Router();
const ChatSession = require('../models/ChatSession');
const ChatMessage = require('../models/ChatMessage');
const SupportLead = require('../models/SupportLead');
const Product = require('../models/Product');
const Category = require('../models/Category');
const { notifyAgent } = require('../lib/notify');

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const MAX_HISTORY = 12;

const price = (p) => (p.discountPrice > 0 && p.discountPrice < p.price ? p.discountPrice : p.price);

const card = (p) => ({
  _id: p._id,
  name: p.name,
  slug: p.slug,
  price: price(p),
  mrp: p.price,
  image: p.images?.[0] || '',
  url: `/product/${p.slug}`,
  stock: p.stock,
  author: p.book?.author || '',
  publisher: p.book?.publisher || '',
});

// Find products relevant to the visitor's message (name, book fields, category)
async function findProducts(text) {
  const words = text.toLowerCase().split(/[^a-z0-9\u0980-\u09FF]+/i).filter((w) => w.length > 2);
  if (!words.length) return [];
  const rx = new RegExp(words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'i');
  const products = await Product.find({ isActive: true, $or: [{ name: rx }, { 'book.author': rx }, { 'book.publisher': rx }, { 'book.subject': rx }] })
    .sort({ sold: -1 })
    .limit(6)
    .populate('category', 'name slug parent')
    .lean();

  // Category-intent queries ("boi", "book", "phone"...) also pull that shelf
  const catRx = /(boi|book|boighor|grammer|grammar|phone|mobile|necklace|jewelry|grocery)/i.test(text)
    ? await Category.find({ isActive: true, name: rx }).select('_id').lean()
    : [];
  if (catRx.length && products.length < 6) {
    const extra = await Product.find({ isActive: true, category: { $in: catRx.map((c) => c._id) } })
      .sort({ sold: -1 })
      .limit(6 - products.length)
      .lean();
    const seen = new Set(products.map((p) => String(p._id)));
    for (const p of extra) if (!seen.has(String(p._id))) products.push(p);
  }
  return products;
}

function productContext(products) {
  if (!products.length) return '';
  return products
    .map((p) => {
      const bits = [`- ${p.name} | price ৳${price(p)}${p.discountPrice ? ` (was ৳${p.price})` : ''} | stock ${p.stock > 0 ? 'available' : 'out of stock'}`];
      if (p.book?.author) bits.push(`author ${p.book.author}`);
      if (p.book?.publisher) bits.push(`publisher ${p.book.publisher}`);
      if (p.book?.subject) bits.push(`subject ${p.book.subject}`);
      if (p.category?.name) bits.push(`category ${p.category.parent?.name ? p.category.parent.name + ' > ' : ''}${p.category.name}`);
      return bits.join('; ');
    })
    .join('\n');
}

async function askGemini(history, userText, products) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const system = `You are the friendly shopping assistant of "ShopBD", an e-commerce store in Bangladesh.
Rules:
- ALWAYS reply in Bangla (বাংলা ভাষায়) using the polite "আপনি" form, with a warm, sweet and courteous tone (মধুর ও ভদ্র ভাষায়). Keep it to 2-3 short sentences — never use English or Banglish, and never use markdown symbols like * or #.
- You can quote ONLY the prices/stock listed below for matching products. Never invent prices, discounts or stock.
- Prices are in Bangladeshi Taka (৳). Mention discounts and out-of-stock honestly and gently.
- If the customer wants to talk to a human agent, gently tell them to tap "Talk to agent" and share name + phone.
- Do not discuss anything unrelated to shopping at this store.

Matching products from our catalogue:
${productContext(products) || '(none matched this message)'}`;

  const contents = [
    ...history.slice(-MAX_HISTORY).map((m) => ({ role: m.sender === 'user' ? 'user' : 'model', parts: [{ text: m.text }] })),
    { role: 'user', parts: [{ text: userText }] },
  ];

  let res;
  try {
    res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents,
        generationConfig: { temperature: 0.4, maxOutputTokens: 400 },
      }),
      signal: AbortSignal.timeout(60000),
    }
    );
  } catch (err) {
    console.error('Gemini request failed:', err.message);
    return null;
  }
  if (!res.ok) {
    console.error('Gemini error', res.status, (await res.text()).slice(0, 300));
    return null;
  }
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('').trim() || null;
}

function fallbackReply(products) {
  if (products.length) {
    const top = products[0];
    const save = top.discountPrice && top.discountPrice < top.price ? `, আগের দামের তুলনায় সাশ্রয় হচ্ছে ৳${top.price - top.discountPrice}` : '';
    const stock = top.stock > 0 ? 'এই মুহূর্তে স্টকেও আছে' : 'দুঃখিত, এটি এখন স্টক নেই';
    return `আপনাকে জানাতে দেরি করলাম না — “${top.name}” পেয়েছেন মাত্র ৳${price(top)}-এ${top.discountPrice ? ` (mrp ৳${top.price}${save})` : ''}, আর ${stock}। আরও বিস্তারিত জানতে নিচের কার্ডে ক্লিক করুন। অন্য কোনো পণ্য দেখতে চাইলে বলুন, আমি খুঁজে দিচ্ছি।`;
  }
  return 'মাফ করবেন, এই বিষয়ে আমি এখন সঠিক উত্তর দিতে পারছি না। তবে চিন্তা নেই — “Talk to agent”-এ ট্যাপ করে আপনার নাম ও ফোন নম্বর দিলেই আমাদের টিম সরাসরি আপনার সাথে কথা বলবে।';
}

async function getOrCreateSession(sessionId) {
  let s = await ChatSession.findOne({ sessionId });
  if (!s) s = await ChatSession.create({ sessionId });
  return s;
}

// ---------- Public chat ----------
router.post('/message', async (req, res, next) => {
  try {
    const sessionId = String(req.body.sessionId || '').slice(0, 64);
    const text = String(req.body.text || '').trim().slice(0, 1000);
    if (!sessionId || !text) return res.status(400).json({ message: 'sessionId and text are required' });

    const session = await getOrCreateSession(sessionId);
    await ChatMessage.create({ session: session._id, sender: 'user', text });

    // Once handed to a human, the AI stays silent — messages queue for the agent.
    // A closed thread reopens into normal bot mode on the next message.
    const withAgent = session.status === 'waiting_for_agent' || session.status === 'live_agent';
    if (session.status === 'closed') session.status = 'bot';

    let reply = null;
    let products = [];
    if (!withAgent) {
      products = await findProducts(text);
      const history = await ChatMessage.find({ session: session._id }).sort({ createdAt: -1 }).limit(MAX_HISTORY).lean();
      history.reverse();
      reply = await askGemini(history, text, products);
      if (!reply) reply = fallbackReply(products);
      reply = reply.replace(/[*#_`]/g, '').replace(/\n{3,}/g, '\n\n').trim();
      await ChatMessage.create({
        session: session._id,
        sender: 'bot',
        text: reply,
        products: products.map(card),
      });
    }

    session.lastMessageAt = new Date();
    session.unreadAdmin += 1;
    await session.save();

    res.json({
      reply,
      products: products.map(card),
      status: session.status,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/handoff', async (req, res, next) => {
  try {
    const sessionId = String(req.body.sessionId || '').slice(0, 64);
    const name = String(req.body.name || '').trim().slice(0, 80);
    const phone = String(req.body.phone || '').trim().slice(0, 20);
    if (!sessionId || !name || !phone) return res.status(400).json({ message: 'Name and phone are required' });
    if (!/^[+\d][\d\s-]{7,17}$/.test(phone)) return res.status(400).json({ message: 'Please enter a valid phone number' });

    const session = await getOrCreateSession(sessionId);
    const lastUser = await ChatMessage.findOne({ session: session._id, sender: 'user' }).sort({ createdAt: -1 }).lean();

    const lead = await SupportLead.create({
      name,
      phone,
      query: lastUser?.text || '',
      session: session._id,
      status: 'new',
    });
    session.status = 'waiting_for_agent';
    session.visitorName = name;
    session.visitorPhone = phone;
    session.lead = lead._id;
    session.lastMessageAt = new Date();
    session.unreadAdmin += 1;
    await session.save();
    await ChatMessage.create({
      session: session._id,
      sender: 'system',
      text: `${name} requested to talk to an agent (${phone}).`,
    });
    notifyAgent({ name, phone, query: lastUser?.text || '' });

    res.json({ ok: true, status: session.status });
  } catch (err) {
    next(err);
  }
});

// Widget polls this for history + any agent replies
router.get('/session/:sessionId', async (req, res, next) => {
  try {
    const session = await ChatSession.findOne({ sessionId: String(req.params.sessionId).slice(0, 64) }).lean();
    if (!session) return res.json({ status: 'bot', messages: [] });
    const messages = await ChatMessage.find({ session: session._id }).sort({ createdAt: 1 }).limit(200).lean();
    // Visiting customer clears their own unread flag
    if (session.unreadVisitor) await ChatSession.updateOne({ _id: session._id }, { $set: { unreadVisitor: 0 } });
    res.json({ status: session.status, messages });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
