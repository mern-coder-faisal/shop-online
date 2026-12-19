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
  // --- Fiction ---
  {
    name: 'Persuasion', sub: 'Fiction', price: 420, disc: 360, stock: 22, sold: 64,
    covers: [cover(12824691)],
    book: {
      author: 'Jane Austen', publisher: 'Penguin Classics', subject: 'Classic Fiction',
      isbn: '978-0141439518', edition: 'Penguin Classics', pages: 224, language: 'English', binding: 'Paperback',
      wantToReadEnabled: true, wantToReadCount: 21,
    },
  },
  {
    name: 'Dracula', sub: 'Fiction', price: 480, disc: 0, stock: 15, sold: 52,
    covers: [cover(12216503)],
    book: {
      author: 'Bram Stoker', publisher: 'Gothic Press', subject: 'Gothic Fiction',
      isbn: '978-0486411095', edition: 'Illustrated', pages: 418, language: 'English', binding: 'Hardcover',
      wantToReadEnabled: true, wantToReadCount: 18,
    },
  },
  {
    name: 'The Secret Garden', sub: 'Fiction', price: 390, disc: 330, stock: 19, sold: 47,
    covers: [cover(12622062)],
    book: {
      author: 'Frances Hodgson Burnett', publisher: 'Children Classics', subject: 'Classic Fiction',
      isbn: '978-0141320272', edition: 'Reprint', pages: 368, language: 'English', binding: 'Paperback',
      wantToReadEnabled: true, wantToReadCount: 15,
    },
  },
  // --- Academic ---
  {
    name: 'Mathematics Textbook Class 12', sub: 'Academic', price: 520, disc: 460, stock: 70, sold: 240,
    covers: [cover(10849411)],
    book: {
      author: 'NCERT', publisher: 'NCERT', subject: 'HSC Mathematics',
      isbn: '978-8174501234', edition: 'Latest', pages: 380, language: 'Bengali', binding: 'Paperback',
      wantToReadEnabled: true, wantToReadCount: 88,
    },
  },
  {
    name: 'Real Analysis', sub: 'Academic', price: 780, disc: 0, stock: 12, sold: 30,
    covers: [cover(15676322)],
    book: {
      author: 'Jay Cummings', publisher: 'WSPC', subject: 'University Mathematics',
      isbn: '978-9813140449', edition: '2nd Edition', pages: 320, language: 'English', binding: 'Hardcover',
      wantToReadEnabled: false, wantToReadCount: 0,
    },
  },
  {
    name: 'Proofs: A Long-Form Mathematics Textbook', sub: 'Academic', price: 850, disc: 720, stock: 9, sold: 22,
    covers: [cover(14855785)],
    book: {
      author: 'Jay Cummings', publisher: 'WSPC', subject: 'University Mathematics',
      isbn: '978-9813140432', edition: 'Latest', pages: 450, language: 'English', binding: 'Hardcover',
      wantToReadEnabled: true, wantToReadCount: 11,
    },
  },
  // --- Reference & Self-Help ---
  {
    name: "What's Our Problem?", sub: 'Reference & Self-Help', price: 560, disc: 490, stock: 25, sold: 61,
    covers: [cover(13323691)],
    book: {
      author: 'Tim Urban', publisher: 'Houghton Mifflin', subject: 'Self Help',
      isbn: '978-1324095375', edition: 'First Edition', pages: 416, language: 'English', binding: 'Paperback',
      wantToReadEnabled: true, wantToReadCount: 34,
    },
  },
  {
    name: 'Life Sucks. Get Used To It.', sub: 'Reference & Self-Help', price: 320, disc: 0, stock: 33, sold: 42,
    covers: [cover(11973169)],
    book: {
      author: 'Mohamed Zubair', publisher: 'Matador', subject: 'Self Help',
      isbn: '978-1250755665', edition: 'Reprint', pages: 224, language: 'English', binding: 'Paperback',
      wantToReadEnabled: true, wantToReadCount: 19,
    },
  },
  {
    name: "You Mean I'm Not Lazy, Stupid or Crazy?!", sub: 'Reference & Self-Help', price: 450, disc: 390, stock: 17, sold: 38,
    covers: [cover(424898)],
    book: {
      author: 'Kate Kelly', publisher: 'Scribner', subject: 'Self Help',
      isbn: '978-1476774522', edition: 'Reprint', pages: 336, language: 'English', binding: 'Paperback',
      wantToReadEnabled: true, wantToReadCount: 26,
    },
  },
  // --- Kids & Teens ---
  {
    name: 'The Book with No Pictures', sub: 'Kids & Teens', price: 280, disc: 230, stock: 55, sold: 190,
    covers: [cover(7306621)],
    book: {
      author: 'B.J. Novak', publisher: 'Penguin Young Readers', subject: 'Children Stories',
      isbn: '978-0525426677', edition: 'Reprint', pages: 64, language: 'English', binding: 'Hardcover',
      wantToReadEnabled: true, wantToReadCount: 57,
    },
  },
  {
    name: 'Five Children and It', sub: 'Kids & Teens', price: 350, disc: 0, stock: 28, sold: 41,
    covers: [cover(28174)],
    book: {
      author: 'Edith Nesbit', publisher: 'Oxford World Classics', subject: 'Children Stories',
      isbn: '978-0192837473', edition: 'Reprint', pages: 272, language: 'English', binding: 'Paperback',
      wantToReadEnabled: true, wantToReadCount: 23,
    },
  },
  {
    name: 'A to Zoo', sub: 'Kids & Teens', price: 240, disc: 200, stock: 62, sold: 130,
    covers: [cover(4747658)],
    book: {
      author: 'Carolyn W. Lima', publisher: 'Walker Books', subject: 'Picture Book',
      isbn: '978-0802793465', edition: 'Board Book', pages: 26, language: 'English', binding: 'Board Book',
      wantToReadEnabled: false, wantToReadCount: 0,
    },
  },
  // --- Islamic ---
  {
    name: 'The Islam Book', sub: 'Islamic', price: 620, disc: 540, stock: 20, sold: 45,
    covers: [cover(10448632)],
    book: {
      author: 'DK Publishing', publisher: 'DK', subject: 'Islamic Studies',
      isbn: '978-1465466581', edition: 'Revised', pages: 256, language: 'English', binding: 'Hardcover',
      wantToReadEnabled: true, wantToReadCount: 27,
    },
  },
  {
    name: 'Islam: A Short History', sub: 'Islamic', price: 500, disc: 0, stock: 16, sold: 33,
    covers: [cover(605910)],
    book: {
      author: 'Karen Armstrong', publisher: 'Modern Library', subject: 'Islamic Studies',
      isbn: '978-0812971675', edition: 'Reprint', pages: 240, language: 'English', binding: 'Paperback',
      wantToReadEnabled: true, wantToReadCount: 14,
    },
  },
  {
    name: 'Islamic Spirituality', sub: 'Islamic', price: 890, disc: 750, stock: 8, sold: 17,
    covers: [cover(14329270)],
    book: {
      author: 'Seyyed Hossein Nasr', publisher: 'Routledge', subject: 'Islamic Studies',
      isbn: '978-0415431989', edition: 'Reprint', pages: 384, language: 'English', binding: 'Hardcover',
      wantToReadEnabled: true, wantToReadCount: 9,
    },
  },
  // --- Programming ---
  {
    name: 'Learning Python', sub: 'Programming', price: 950, disc: 820, stock: 14, sold: 36,
    covers: [cover(1312568)],
    book: {
      author: 'Mark Lutz', publisher: 'O\'Reilly', subject: 'Programming',
      isbn: '978-1449355739', edition: '5th Edition', pages: 1648, language: 'English', binding: 'Paperback',
      wantToReadEnabled: true, wantToReadCount: 41,
    },
  },
  {
    name: 'Core Python Programming', sub: 'Programming', price: 720, disc: 0, stock: 11, sold: 24,
    covers: [cover(13192647)],
    book: {
      author: 'R. Nageswara Rao', publisher: 'Dreamtech', subject: 'Programming',
      isbn: '978-8176567167', edition: '2nd Edition', pages: 512, language: 'English', binding: 'Paperback',
      wantToReadEnabled: true, wantToReadCount: 16,
    },
  },
  {
    name: 'Black Hat Python', sub: 'Programming', price: 1050, disc: 890, stock: 7, sold: 19,
    covers: [cover(8513526)],
    book: {
      author: 'Justin Seitz', publisher: 'No Starch Press', subject: 'Programming',
      isbn: '978-1593275901', edition: '1st Edition', pages: 152, language: 'English', binding: 'Paperback',
      wantToReadEnabled: true, wantToReadCount: 22,
    },
  },
];

const run = async () => {
  await connectDB();

  // Parent: Books
  const BOOKS_IMAGE = 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=1200&q=80';
  let booksCat = await Category.findOne({ slug: 'books' });
  if (!booksCat) {
    booksCat = await Category.create({ name: 'Books', slug: 'books', icon: '📚', image: BOOKS_IMAGE, order: 200 });
    console.log('Created parent category: Books');
  } else {
    if (!booksCat.image) await Category.updateOne({ _id: booksCat._id }, { $set: { image: BOOKS_IMAGE } });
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
