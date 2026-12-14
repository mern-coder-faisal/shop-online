// Seed realistic, product-specific customer reviews for every product.
// Creates reviewer user accounts, generates varied Banglish/English reviews,
// then recalculates product.rating / product.numReviews from real data.
require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./models/Product');
const Review = require('./models/Product').Review;
const User = require('./models/User');

const NAMES = [
  'Rahim Uddin', 'Fatema Khatun', 'Arif Hossain', 'Nusrat Jahan', 'Tanvir Ahmed',
  'Sharmin Akter', 'Imran Khan', 'Ruma Akter', 'Sajid Hasan', 'Mim Akter',
  'Kamal Hossain', 'Rina Parvin', 'Farhan Islam', 'Shila Akter', 'Jahangir Alam',
  'Tania Sultana', 'Rafiq Uddin', 'Bristy Rani', 'Mehedi Hasan', 'Shakila Khatun',
  'Anwar Hossain', 'Rupa Rani', 'Sajjad Karim', 'Mou Sarkar', 'Zobeda Khatun',
  'Rakibul Islam', 'Sumaiya Akter', 'Kawsar Ahmed', 'Rimi Akter', 'Abu Sayeed',
  'Nasrin Sultana', 'Toufik Rahman', 'Jannat Ara', 'Sazzad Hossain', 'Mst. Rina',
  'Habibullah', 'Farzana Yeasmin', 'Mahbub Rahman', 'Runa Khatoon', 'Saifullah',
  'Tania Akter', 'Salman F Rahman', 'Riad Hossain', 'Sabrina Yeasmin', 'Nahid Mahmud',
  'Fahim Ahmed', 'Kamal Uddin', 'Shariful Islam', 'Dilruba Khatun', 'Arif Billah',
  'Tania Parvin', 'Sadia Afrin', 'Rashed Khan', 'Mousumi Akter', 'Shakil Hossain',
  'Rumana Sultana', 'Jobayer Alam', 'Mithila Akter', 'Shuvo Debnath', 'Lamia Akter',
  'Sajid Khan', 'Ruksana Jahan', 'Tariq Aziz', 'Rana Pramanik', 'Nabila Khatun',
  'Rizwan Hasan', 'Shumi Akter', 'Sajid Parvez', 'Fahad Hasan', 'Sharmin Sultana',
];

// Rating-appropriate comment pools — Banglish mix like real BD customers write.
const C5 = [
  'Ekdom bhalo {n}, quality check kore niyechi. Highly recommended!',
  '{n} ta nite giye khub khushi, dam-o fair. Delivery 2 din e eseche.',
  'Ekdom satisfied! {n} ta highly recommend korbo shobai ke.',
  'Product ta valo, apnar kache best price e peyechi. Dhonnobad!',
  'Real naki fake bhabchilam — check korlam 100% original. Ek word e: worth it!',
  'Customer service help koreche jehnye 5 star. Product-o khub bhalo.',
  'Hridoy theke highly recommended — packaging solid, quality premium.',
  'Use korche 2 saptaho, performance onek bhalo. Ar kichu nibo ei site theke.',
  'Delivery fast chilo, product exactly photo er moto. Aro ekta niyechhi porer jonno.',
  'Ekdom premium feel. Family-r jonno bhalo choice chilo.',
  'Dam-er sathe ekdom thik ache, overrate o na. 5 star deserved.',
  'Product ta valo chilo, ekhon aro ekta niye ashi — boro satisfied.',
  '{n} er battery life impressive — full charge e onek din chole.',
  'Screen quality ekdom clear, viewing angle-o bhalo. Khub valo purchase.',
  'Fast response kaj kore properly. Price reasonable — highly recommended.',
  'Kuch expected er theke bhalo. Aro din use kore update debo, ekhon 5 star.',
  'Seller bhalo, support responsive. Product 100% authentic — bhalo!',
  'Color ta image er sathe match kore, build quality solid. Dhonnobad team.',
  'Quality, fit, delivery — shob thik ache. 5 star!',
];

const C4 = [
  'Bhalo lagse {n}, dam-o justified. Wrapper packaging darun.',
  'Thik moto kaj korchhe, packaging-o solid chilo. Price er theke aro bhalo lage.',
  'Khub khushi niyechi — delivery-o fast chilo. One jinish missing chilo but overall ok.',
  'Quality bhalo, kintu ekta choto scratch chilo box e. Product nije thik ache.',
  'Dam-er theke valo product. Aro kichu din use kore details add korbo.',
  'Delivery boy kichu din late koreche kintu product ekdom thik. Thanks team.',
  'Product ta valo, ekta minor issue ache kintu kaj e kono problem nei.',
  'Overall khub bhalo — ekta 5 star chara 4 dicchi karon shipping e 1 din late.',
  'Size accurate, fit perfect. Ekdom satisfied with the purchase.',
  'Nice product, reasonable price. Recommend korbo.',
  '{n} ta valo chilo, color image er sathe almost match kore. Dhonnobad!',
  'Bhalo product, kintu stock e aro thakle valo hoto — ekhon wait korte hobe.',
  'Works fine, feels premium. 4 star because ekta accessory missing chilo.',
  'Good value for money. Family-r jonno aro ekta niye ashi.',
  'Product ok ache, delivery normal. Expected er motoi.',
  'Bhalo, kintu dam aro ektu kom hole perfect hoto.',
  'Thik ache, recommended. Ekta choto complaint ache comment e.',
  'Quality check kore niyechi — product genuine, delivery fast.',
  'Overall 4 star — product bhalo, shipping-e slight delay chilo.',
  'Dekhun photo te ja ache sheta-i peyechi, kono fake na. Bhalo!',
];

const C3 = [
  'Thik ache {n}, expected ercom-i. Kintu aro bhalo hoto jodi...',
  'Average product. Kaj kore kintu quality premium mone hoyni.',
  'Delivery late hoise 3 din, product-o ekdom average. Middle ground.',
  'Product ok, kintu image er sathe kichu difference ache — check kore nen.',
  'Kaaj kore, kintu durability niye ei site e ar kichu review nei — wait korbo.',
  'So-so. Dam onujayi thik ache, aro bhalo expect kori ni.',
  'Product ta cholche, kintu packaging weak chilo — product e kichu scratch.',
  'Thik motoi ache. 3 star dicchi karon ekta feature description e wrong chilo.',
  'Average experience. Product niye jhamela chilo but resolve hoye geche.',
  'Bhalo mone korchilam, actually average. Return korbo na — kaj e thik ache.',
];

const C2 = [
  'Product ta expected er theke kharap — quality issue ache. Return korbo.',
  'Dam er theke onek kom. Ekdom bhalo na, upgrade korbo next time.',
  'Ekta feature kaj kore na ja description e bola chilo. Disappointed.',
  'Packaging kharap chilo, product-e scratch chilo. Seller support e complaint diyechi.',
  'Image er sathe product e onek difference — fake feel hoy. Not recommended.',
];

const C1 = [
  'Ekdom kharap product — defective eseche. Refund er jonno contact korechi.',
  'Product kaj e na, 1 star chara ar kichu kothai na. Avoid korben.',
  'Very bad experience — product fake chilo, original na. Warning to everyone!',
  'Dam er botay kichu paini. Return process o jhamela. Highly disappointed.',
];

const pick = (arr, rnd, used) => {
  const pool = arr.filter((c) => !used.has(c));
  const src = pool.length ? pool : arr;
  const c = src[Math.floor(rnd() * src.length)];
  used.add(c);
  return c;
};

const mulberry = (seed) => {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  // Remove old broken reviews (orphaned users / repeated template comments).
  const del = await Review.deleteMany({});
  console.log(`Deleted ${del.deletedCount} old reviews`);

  // Create reviewer accounts once.
  const users = [];
  for (let i = 0; i < NAMES.length; i++) {
    let u = await User.findOne({ email: `reviewer${i}@example.com` });
    if (!u) {
      u = await User.create({
        name: NAMES[i],
        email: `reviewer${i}@example.com`,
        password: 'password123',
      });
    }
    users.push(u);
  }
  console.log(`Reviewers ready: ${users.length}`);

  const products = await Product.find({ isActive: true }).lean();
  const docs = [];
  const now = Date.now();
  const DAY = 86400000;

  products.forEach((p, pi) => {
    const rnd = mulberry(pi * 7919 + 13);
    const count = 3 + Math.floor(rnd() * 5); // 3–7 reviews per product
    const usedNames = new Set();
    const usedComments = new Set();

    for (let i = 0; i < count; i++) {
      // Weighted rating: 5★ 50%, 4★ 28%, 3★ 12%, 2★ 6%, 1★ 4%
      const r = rnd();
      const rating = r < 0.5 ? 5 : r < 0.78 ? 4 : r < 0.9 ? 3 : r < 0.96 ? 2 : 1;
      const pool = rating === 5 ? C5 : rating === 4 ? C4 : rating === 3 ? C3 : rating === 2 ? C2 : C1;
      let comment = pick(pool, rnd, usedComments);
      // Replace {n} with product name (trimmed, natural feel)
      const short = p.name.length > 38 ? p.name.slice(0, 38) + '…' : p.name;
      comment = comment.replace(/\{n\}/g, short);

      // Pick a user not yet used on this product.
      let user;
      let guard = 0;
      do {
        user = users[Math.floor(rnd() * users.length)];
        guard++;
      } while (usedNames.has(String(user._id)) && guard < 50);
      usedNames.add(String(user._id));

      // Random date within last 90 days, avoid future.
      const createdAt = new Date(now - Math.floor(rnd() * 90 * DAY));

      // ~14% of reviews carry a photo of the product.
      const images = rnd() < 0.14 && p.images?.length ? [p.images[0]] : [];

      docs.push({
        user: user._id,
        product: p._id,
        rating,
        comment,
        images,
        createdAt,
        updatedAt: createdAt,
      });
    }
  });

  if (docs.length) {
    await Review.collection.insertMany(docs);
    console.log(`Inserted ${docs.length} reviews`);
  }

  // Recalculate rating + numReviews per product from real review data.
  const agg = await Review.aggregate([
    { $group: { _id: '$product', avg: { $avg: '$rating' }, n: { $sum: 1 } } },
  ]);
  for (const a of agg) {
    await Product.updateOne(
      { _id: a._id },
      { rating: Math.round(a.avg * 10) / 10, numReviews: a.n }
    );
  }
  // Products with zero reviews reset to 0.
  await Product.updateMany(
    { numReviews: { $gt: 0 }, _id: { $nin: agg.map((a) => a._id) } },
    { rating: 0, numReviews: 0 }
  );

  console.log(`Recalculated ${agg.length} products`);
  await mongoose.disconnect();
  console.log('Done');
})().catch((e) => { console.error(e); process.exit(1); });
