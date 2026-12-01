const User = require('./models/User');
const Category = require('./models/Category');
const Product = require('./models/Product');
const { Review } = require('./models/Product');
const Banner = require('./models/Banner');

const img = (seed) => `https://picsum.photos/seed/${seed}/500/500`;
const slugify = (s) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const categories = [
  { name: 'Electronics', icon: '📱' },
  { name: 'Mobile & Accessories', icon: '📲' },
  { name: 'Computer & IT', icon: '💻' },
  { name: 'Home & Kitchen', icon: '🏠' },
  { name: 'Fashion - Men', icon: '👔' },
  { name: 'Fashion - Women', icon: '👗' },
  { name: 'Beauty & Personal Care', icon: '💄' },
  { name: 'Groceries & Food', icon: '🛒' },
  { name: 'Sports & Fitness', icon: '⚽' },
  { name: 'Toys & Baby', icon: '🧸' },
  { name: 'Books & Stationery', icon: '📚' },
  { name: 'Automobile', icon: '🚗' },
  { name: 'Watches', icon: '⌚' },
  { name: 'Jewelry', icon: '💍' },
];

const products = {
  'Electronics': [
    ['Smart TV 43 inch 4K Android', 28900, 24900, 'Sony', 15, 120],
    ['Bluetooth Soundbar 120W', 6500, 5200, 'Samsung', 30, 88],
    ['LED Bulb 9W Pack of 3', 450, 350, 'Philips', 200, 540],
    ['Air Cooler 22 inch', 7800, 6900, 'Gree', 25, 65],
    ['Refrigerator 180L Double Door', 22500, 19900, 'Singer', 12, 74],
    ['Microwave Oven 20L', 6800, 5900, 'Walton', 20, 96],
    ['Ceiling Fan 56 inch', 3200, 2800, 'National', 60, 210],
  ],
  'Mobile & Accessories': [
    ['iPhone 15 128GB', 112000, 108000, 'Apple', 8, 45],
    ['Samsung Galaxy A55 8/256GB', 42000, 38900, 'Samsung', 20, 180],
    ['Xiaomi Redmi Note 13', 18500, 16900, 'Xiaomi', 35, 260],
    ['Infinix Hot 40i', 12500, 11500, 'Infinix', 50, 320],
    ['Wireless Earbuds TWS', 1200, 899, 'Generic', 150, 890],
    ['Power Bank 20000mAh Fast Charge', 2200, 1799, 'Baseus', 80, 640],
    ['Fast Charger 65W Type-C', 950, 699, 'Anker', 120, 1100],
    ['Phone Case Clear Soft', 350, 250, 'Generic', 300, 1500],
    ['Screen Protector Tempered Glass', 200, 150, 'Generic', 400, 2200],
    ['Smart Watch M9 Pro', 3200, 2499, 'Generic', 45, 310],
  ],
  'Computer & IT': [
    ['HP Laptop i5 11th Gen 8GB/512GB', 62000, 58500, 'HP', 10, 55],
    ['Gaming Laptop RTX 4050', 98000, 92000, 'ASUS', 6, 32],
    ['Desktop PC i5 Build', 45000, 42000, 'Custom', 8, 28],
    ['Monitor 24 inch Full HD', 10500, 9200, 'BenQ', 18, 90],
    ['Mechanical Keyboard RGB', 3800, 3200, 'Redragon', 40, 160],
    ['Wireless Mouse Silent', 650, 499, 'Logitech', 90, 420],
    ['USB WiFi Adapter AC1200', 1200, 950, 'TP-Link', 70, 280],
    ['External HDD 1TB', 5500, 4900, 'Seagate', 22, 110],
  ],
  'Home & Kitchen': [
    ['Non-stick Cookware Set 10 pcs', 5200, 4499, 'Walton', 35, 140],
    ['Rice Cooker 1.8L', 2900, 2500, 'Singer', 30, 180],
    ['Electric Kettle 1.7L', 1400, 1150, 'Nyle', 55, 260],
    ['Pressure Cooker 4.5L', 1800, 1500, 'RFL', 40, 200],
    ['Bedding Set Double Bed', 3800, 3200, 'Paradise', 25, 95],
    ['Curtain Set 2 Panels', 1600, 1300, 'Generic', 60, 150],
    ['Stainless Steel Water Filter', 2400, 2000, 'Generic', 45, 120],
    ['Blender 1.5L 500W', 3100, 2700, 'Nyle', 28, 140],
  ],
  'Fashion - Men': [
    ['Men Casual Shirt Slim Fit', 999, 699, 'Generic', 80, 500],
    ['Men Denim Jeans', 1299, 899, 'Generic', 70, 420],
    ['Men Pijama Set Cotton', 850, 599, 'Generic', 100, 380],
    ['Men Leather Belt', 550, 399, 'Generic', 90, 300],
    ['Men Hoodie Sweatshirt', 1100, 799, 'Generic', 65, 260],
    ['Men Formal Pant', 950, 699, 'Generic', 75, 290],
  ],
  'Fashion - Women': [
    ['Women Summer Dress Floral', 1299, 899, 'Generic', 60, 340],
    ['Women Cotton Three-Piece', 1600, 1200, 'Generic', 50, 280],
    ['Women Hijab Abaya', 1500, 1100, 'Generic', 70, 320],
    ['Women Handbag Sling', 1350, 990, 'Generic', 55, 250],
    ['Women Leggings Pack of 3', 900, 650, 'Generic', 90, 410],
    ['Women Kurti Printed', 1050, 749, 'Generic', 80, 360],
  ],
  'Beauty & Personal Care': [
    ['Vitamin C Serum 30ml', 850, 650, 'Generic', 100, 600],
    ['Facial Cleanser Gentle', 550, 420, 'Generic', 120, 480],
    ['Hair Straightener Ceramic', 2200, 1750, 'Generic', 40, 220],
    ['Perfume 100ml Long Lasting', 1450, 1100, 'Generic', 60, 380],
    ['Nail Polish Set 6 Colors', 650, 499, 'Generic', 85, 290],
    ['Sunscreen SPF 50', 750, 590, 'Generic', 95, 350],
  ],
  'Groceries & Food': [
    ['Basmati Rice 5kg Premium', 780, 720, 'Radhuni', 200, 900],
    ['Chinigura Rice 5kg', 950, 890, 'Radhuni', 150, 700],
    ['Pure Ghee 1kg', 620, 580, 'Radhuni', 180, 850],
    ['Spice Mix Curry 200g', 120, 95, 'PRAN', 500, 2400],
    ['Green Tea 100 Bags', 280, 230, 'PRAN', 300, 1100],
    ['Honey 500g Pure', 550, 480, 'Generic', 120, 640],
    ['Snacks Mix Box', 350, 290, 'PRAN', 250, 1300],
  ],
  'Sports & Fitness': [
    ['Cricket Bat English Willow', 8500, 7800, 'Generic', 15, 60],
    ['Football Size 5', 1800, 1450, 'Generic', 40, 180],
    ['Yoga Mat 6mm Anti-slip', 1200, 950, 'Generic', 70, 340],
    ['Dumbbell Set 10kg', 2400, 2000, 'Generic', 35, 150],
    ['Jump Rope Speed', 450, 350, 'Generic', 90, 280],
    ['Badminton Racket Set 2', 1600, 1300, 'Generic', 50, 220],
  ],
  'Toys & Baby': [
    ['RC Car Remote Control', 3800, 3200, 'Generic', 25, 140],
    ['Building Blocks 500 pcs', 2200, 1800, 'Generic', 40, 210],
    ['Baby Stroller Foldable', 6500, 5600, 'Generic', 15, 55],
    ['Doll House with Furniture', 2900, 2400, 'Generic', 20, 90],
    ['Kids Cycle with Basket', 5200, 4600, 'Generic', 18, 75],
    ['Teddy Bear 2ft Giant', 1800, 1450, 'Generic', 60, 260],
  ],
  'Books & Stationery': [
    ['Bengali Novel - Uponnokotha', 350, 280, 'Boighat', 80, 300],
    ['English Grammar Book', 450, 380, 'Generic', 100, 380],
    ['Notebook A5 Pack of 3', 300, 240, 'Generic', 200, 800],
    ['Geometric Instruments Set', 280, 220, 'Generic', 150, 600],
    ['Study Desk Lamp LED', 850, 680, 'Generic', 70, 240],
    ['School Bag for Kids', 950, 780, 'Generic', 90, 350],
  ],
  'Automobile': [
    ['Car Dash Camera 4K', 4200, 3600, 'Generic', 20, 95],
    ['Car Phone Holder Magnetic', 550, 420, 'Generic', 120, 480],
    ['Car Vacuum Cleaner', 1600, 1300, 'Generic', 45, 190],
    ['Bike Helmet ISI Certified', 1400, 1100, 'Generic', 55, 230],
    ['Car Seat Cover Set', 2800, 2300, 'Generic', 30, 120],
  ],
  'Watches': [
    ['Analog Watch Leather Strap', 1500, 1200, 'Generic', 60, 280],
    ['Digital Watch Waterproof', 1100, 880, 'Generic', 75, 340],
    ['Smart Watch Band Extra', 450, 350, 'Generic', 150, 520],
    ['Luxury Watch Automatic', 8500, 7500, 'Generic', 12, 40],
  ],
  'Jewelry': [
    ['Gold Plated Necklace Set', 2800, 2300, 'Generic', 35, 160],
    ['Earrings Stud Classic', 900, 720, 'Generic', 80, 290],
    ['Bangle Set 2pcs', 1200, 950, 'Generic', 65, 240],
    ['Pendant Gold Tone', 1800, 1450, 'Generic', 40, 170],
  ],
};

const VARIATIONS = {
  'Fashion - Men': [
    { name: 'Size', options: ['S', 'M', 'L', 'XL', 'XXL'] },
    { name: 'Color', options: ['Black', 'White', 'Navy', 'Maroon'] },
  ],
  'Fashion - Women': [
    { name: 'Size', options: ['S', 'M', 'L', 'XL', 'Free Size'] },
    { name: 'Color', options: ['Black', 'White', 'Pink', 'Green'] },
  ],
  'Mobile & Accessories': [
    { name: 'Color', options: ['Black', 'Blue', 'White', 'Gold'] },
    { name: 'Storage', options: ['64GB', '128GB', '256GB'] },
  ],
  'Watches': [{ name: 'Color', options: ['Black', 'Silver', 'Gold', 'Brown'] }],
  'Jewelry': [{ name: 'Color', options: ['Gold', 'Silver'] }],
  'Toys & Baby': [{ name: 'Color', options: ['Red', 'Blue', 'Yellow', 'Multicolor'] }],
  'Sports & Fitness': [
    { name: 'Size', options: ['S', 'M', 'L'] },
    { name: 'Color', options: ['Black', 'White', 'Red'] },
  ],
  'Home & Kitchen': [{ name: 'Color', options: ['White', 'Black', 'Steel'] }],
  'Electronics': [{ name: 'Color', options: ['Black', 'White'] }],
  'Computer & IT': [{ name: 'Color', options: ['Black', 'Silver'] }],
  'Automobile': [{ name: 'Color', options: ['Black', 'Gray', 'White'] }],
};

const banners = [
  { title: 'Mega Sale - Up to 50% Off', subtitle: 'সব পুরোনো পণ্যে বিশাল ছাড়! আজই কিনুন', image: 'https://picsum.photos/seed/banner1/1200/400', link: '/products?featured=true', order: 1 },
  { title: 'New Arrivals', subtitle: 'নতুন পণ্য এসেছে - এখনই দেখুন', image: 'https://picsum.photos/seed/banner2/1200/400', link: '/products?isNew=true', order: 2 },
  { title: 'Free Delivery Over ৳2000', subtitle: 'ঢাকায় ফ্রি ডেলিভারি, সারাদেশে হোম ডেলিভারি', image: 'https://picsum.photos/seed/banner3/1200/400', link: '/products', order: 3 },
];

const seedDatabase = async () => {
  await Promise.all([User.deleteMany(), Category.deleteMany(), Product.deleteMany(), Banner.deleteMany()]);

  await User.create({ name: 'Admin', email: 'admin@demo.com', password: 'admin123', role: 'admin' });
  await User.create({ name: 'Demo Customer', email: 'demo@demo.com', password: 'demo123', phone: '01700000000' });

  const catMap = {};
  let i = 0;
  for (const c of categories) {
    const doc = await Category.create({ name: c.name, slug: slugify(c.name), image: img('cat-' + c.name), icon: c.icon, order: i++ });
    catMap[c.name] = doc;
  }

  let count = 0, n = 0;
  for (const [catName, items] of Object.entries(products)) {
    for (const [name, price, disc, brand, stock, sold] of items) {
      n++;
      await Product.create({
        name,
        slug: slugify(name) + '-' + n,
        description: `${name} - high quality product from ${brand}. Fast delivery all over Bangladesh.`,
        price,
        discountPrice: disc || 0,
        category: catMap[catName]._id,
        images: [img('prod' + n), img('prod' + n + 'b')],
        stock, brand, sku: 'SKU' + String(n).padStart(5, '0'),
        rating: +(3.5 + Math.random() * 1.5).toFixed(1),
        numReviews: Math.floor(10 + Math.random() * 200),
        sold,
        featured: count % 6 === 0,
        isNew: count % 4 === 1,
        variations: (VARIATIONS[catName] || []).map((v) => ({
          ...v,
          optionImages: v.name === 'Color'
            ? Object.fromEntries(v.options.map((o) => [o, img(`prod${n}-${slugify(o)}`)]))
            : {},
        })),
      });
      count++;
    }
  }

  await Banner.insertMany(banners);

  // Sample reviews with customer photos
  const demoUser = await User.findOne({ email: 'demo@demo.com' });
  const allProducts = await Product.find().limit(20);
  const reviewData = [
    { rating: 5, comment: 'একদম দারুণ পণ্য! QUALITY superb, delivery ও fast।', imgs: ['rev1a', 'rev1b'] },
    { rating: 4, comment: 'ভালো লেগেছে, দামও justified।Wrapper প্যাকেজিং দারুণ।', imgs: ['rev2a'] },
    { rating: 5, comment: 'Best purchase! recommended to everyone.', imgs: [] },
    { rating: 4, comment: 'ঠিকঠাক কাজ করছে। আরেকটু দামে কম হতো ভালো হতো!', imgs: ['rev4a'] },
    { rating: 5, comment: 'সেলার cooperative, পণ্য ১০০% authentic।', imgs: ['rev5a', 'rev5b', 'rev5c'] },
    { rating: 3, comment: 'ঠিক আছে, expected এরকমই।', imgs: [] },
  ];
  let ri = 0;
  for (const p of allProducts) {
    const rd = reviewData[ri % reviewData.length];
    ri++;
    await Review.create({
      product: p._id,
      user: demoUser._id,
      rating: rd.rating,
      comment: rd.comment,
      images: rd.imgs.map((s) => img(s)),
    });
    p.numReviews = (p.numReviews || 0) + 1;
    await p.save();
  }

  console.log(`Seed complete: ${count} products, ${categories.length} categories, ${banners.length} banners`);
  return count;
};

module.exports = seedDatabase;
