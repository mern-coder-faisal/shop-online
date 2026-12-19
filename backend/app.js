require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const { rateLimit } = require('express-rate-limit');
const connectDB = require('./config/db');
const media = require('./lib/media');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error('JWT_SECRET is missing or too short. Set a long random value.');
}

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const categoryRoutes = require('./routes/categories');
const orderRoutes = require('./routes/orders');
const bannerRoutes = require('./routes/banners');
const adminRoutes = require('./routes/admin');
const leadRoutes = require('./routes/leads');
const settingRoutes = require('./routes/settings');
const contentRoutes = require('./routes/content');
const chatRoutes = require('./routes/chat');
const lpRoutes = require('./routes/lp');

connectDB();

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// The API uses bearer tokens, never cookies, so cross-origin reads carry no
// user credentials by themselves; any origin may call it.
app.use(cors({ origin: true, exposedHeaders: ['X-Total-Count'] }));
app.use(express.json({ limit: '2mb' }));
if (process.env.NODE_ENV !== 'production') app.use(morgan('dev'));

// Brute-force and spam protection
const limiter = (max, windowMin = 15) =>
  rateLimit({ windowMs: windowMin * 60 * 1000, max, standardHeaders: 'draft-7', legacyHeaders: false, message: { message: 'Too many attempts. Please wait a few minutes and try again.' } });
app.use('/api/auth/login', limiter(20));
app.use('/api/auth/register', limiter(10));
app.use(['/api/auth/forgot', '/api/auth/reset'], limiter(8));
app.use('/api/orders/track', limiter(40));
app.post('/api/orders', limiter(20));
app.post('/api/leads', limiter(30));
// Only mutating chat calls are limited — the widget polls GET /session every
// few seconds, so a blanket limit would lock customers out while chatting.
app.post(['/api/chat/message', '/api/chat/handoff'], limiter(60));
app.use('/api/leads/upload', limiter(10));
app.use('/api/products/upload', limiter(20));

// Short shared caching for public catalogue reads
app.use((req, res, next) => {
  if (req.method === 'GET' && /^\/api\/(products|categories|banners|content)(\/|$|\?)/.test(req.originalUrl) && !req.headers.authorization) {
    res.set('Cache-Control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=300');
  }
  next();
});

app.get('/api/media/:id', (req, res, next) => media.serve(req, res).catch(next));

// Local development only: files uploaded before media storage existed
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/lp', lpRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/settings', settingRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/chat', chatRoutes);

app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));

app.use((err, req, res, next) => {
  const status = err.status || (err.name === 'MulterError' ? 400 : err.name === 'CastError' ? 400 : 500);
  if (status >= 500) console.error(err);
  res.status(status).json({
    message: status >= 500 ? 'Something went wrong on our side. Please try again.' : err.message,
  });
});

module.exports = app;
