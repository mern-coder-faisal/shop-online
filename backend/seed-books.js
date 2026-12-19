// Seeds ONLY the Books category tree + sample book products.
// Safe to run any time — upserts by slug, never deletes existing data.
// Run: node seed-books.js
require('dotenv').config();
const connectDB = require('./config/db');
const Category = require('./models/Category');
const Product = require('./models/Product');

const img = (seed) => `https://picsum.photos/seed/${seed}/600/800`;
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const SUBS = ['Fiction', 'Academic', 'Reference & Self-Help', 'Kids & Teens', 'Islamic', 'Programming'];

// Real book covers from Open Library (cover id -> https://covers.openlibrary.org/b/id/<id>-L.jpg)
const cover = (id, size = 'L') => `https://covers.openlibrary.org/b/id/${id}-${size}.jpg`;

const books = [
  {
    name: 'Titas Ekti Chhobi', sub: 'Fiction', price: 320, disc: 280, stock: 24, sold: 140,
    covers: [cover(5461774), cover(8246100)], // Tagore: Gora + Gitanjali
    book: {
      author: 'Rabindranath Tagore', publisher: 'Boighat', subject: 'Bengali Literature',
      previewUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      isbn: '978-984-465-123-4', edition: 'Revised', pages: 96, language: 'Bengali', binding: 'Paperback',
      wantToReadEnabled: true, wantToReadCount: 37,
      badge: 'Bestseller', savedAmount: 40, promoCode: 'BOOK40',
      offerEndsAt: new Date(Date.now() + 6 * 864e5), lowStockNote: 'Only a few copies left',
    },
  },
  {
    name: 'Higher Math Suggestion 2025', sub: 'Academic', price: 450, disc: 399, stock: 60, sold: 320,
    covers: [cover(6510951), cover(1227663)], // Higher Maths (Nisbet / Clarke)
    book: {
      author: 'DC Nath', publisher: 'Pearson BD', subject: 'HSC Mathematics',
      isbn: '978-984-555-010-2', edition: '2025 Edition', pages: 412, language: 'Bengali', binding: 'Hardcover',
      wantToReadEnabled: true, wantToReadCount: 112,
      badge: 'Exam Special', savedAmount: 51, promoCode: 'HSC25',
      offerEndsAt: new Date(Date.now() + 12 * 864e5),
    },
  },
  {
    name: 'Complete English Grammar', sub: 'Reference & Self-Help', price: 380, disc: 0, stock: 45, sold: 210,
    covers: [cover(10509942), cover(8111144)],
    book: {
      author: 'Md. Jahir Uddin', publisher: 'Boighat', subject: 'English Grammar',
      isbn: '978-984-465-777-1', edition: 'Latest', pages: 288, language: 'Bengali', binding: 'Paperback',
      wantToReadEnabled: true, wantToReadCount: 64,
    },
  },
  {
    name: 'Python Programming for Beginners', sub: 'Programming', price: 550, disc: 499, stock: 18, sold: 95,
    covers: [cover(11978097), cover(13192647)],
    book: {
      author: 'Anika Rahman', publisher: 'Tech Books BD', subject: 'Programming',
      previewUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      isbn: '978-984-999-321-0', edition: '2nd Edition', pages: 356, language: 'English', binding: 'Paperback',
      wantToReadEnabled: true, wantToReadCount: 48,
      badge: 'New', savedAmount: 51, promoCode: 'PYTH25',
      offerEndsAt: new Date(Date.now() + 3 * 864e5), lowStockNote: 'Selling fast — restock soon',
    },
  },
  {
    name: 'Rupali Bangla Children Story', sub: 'Kids & Teens', price: 260, disc: 220, stock: 80, sold: 175,
    covers: [cover(799318), cover(320591)], // children's picture-book covers
    book: {
      author: 'Leela Majumder', publisher: 'Bengal Publishing', subject: 'Children Stories',
      isbn: '978-984-111-222-3', edition: 'Illustrated', pages: 64, language: 'Bengali', binding: 'Hardcover',
      wantToReadEnabled: false, wantToReadCount: 0,
      savedAmount: 40,
    },
  },
  {
    name: 'Quranic Arabic for Beginners', sub: 'Islamic', price: 420, disc: 0, stock: 35, sold: 88,
    covers: [cover(925584), cover(717634)], // Holy Qur'an editions
    book: {
      author: 'Maulana Yusuf Ali', publisher: 'Islamic Foundation', subject: 'Islamic Studies',
      isbn: '978-984-333-444-5', edition: 'Reprint', pages: 240, language: 'Bengali', binding: 'Paperback',
      wantToReadEnabled: true, wantToReadCount: 29,
    },
  },
];

const run = async () => {
  await connectDB();

  // Parent: Books
  let booksCat = await Category.findOne({ slug: 'books' });
  if (!booksCat) {
    booksCat = await Category.create({ name: 'Books', slug: 'books', icon: '📚', order: 200 });
    console.log('Created parent category: Books');
  } else {
    console.log('Books category exists:', booksCat._id);
  }

  // Sub-categories
  const subMap = {};
  for (const [i, name] of SUBS.entries()) {
    const slug = 'books-' + slugify(name);
    let c = await Category.findOne({ slug });
    if (!c) {
      c = await Category.create({ name, slug, parent: booksCat._id, order: i + 1 });
      console.log('Created sub-category:', name);
    }
    subMap[name] = c;
  }

  // Sample book products
  let n = 0;
  for (const b of books) {
    n++;
    const slug = 'book-' + slugify(b.name);
    const doc = {
      name: b.name,
      description: `${b.name} by ${b.book.author} — published by ${b.book.publisher}. Authentic edition with fast delivery all over Bangladesh.`,
      price: b.price,
      discountPrice: b.disc || 0,
      category: subMap[b.sub]._id,
      images: b.covers,
      stock: b.stock,
      brand: b.book.publisher,
      sku: 'BK' + String(n).padStart(4, '0'),
      rating: +(4 + Math.random() * 0.9).toFixed(1),
      numReviews: Math.floor(8 + Math.random() * 60),
      sold: b.sold,
      book: b.book,
    };
    const existing = await Product.findOne({ slug });
    if (existing) {
      await Product.updateOne({ _id: existing._id }, { $set: doc });
      console.log('Updated book:', b.name);
    } else {
      await Product.create({ ...doc, slug });
      console.log('Created book:', b.name);
    }
  }

  console.log(`Done — Books category + ${SUBS.length} sub-categories + ${books.length} book products ready.`);
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
