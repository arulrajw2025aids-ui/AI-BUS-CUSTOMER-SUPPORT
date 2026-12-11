const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const mongoose = require('mongoose');

const authRoutes = require('./routes/authRoutes');
const ticketRoutes = require('./routes/ticketRoutes');
const aiRoutes = require('./routes/aiRoutes');
const faqRoutes = require('./routes/faqRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const userRoutes = require('./routes/userRoutes');
const cacheRoutes = require('./routes/cacheRoutes');

const { apiRateLimiter } = require('./middleware/rateLimiter');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');
const { getRedisDiagnostics, isRedisReady } = require('./config/redis');

const app = express();

// Trust proxy headers on Render / reverse proxies
app.set('trust proxy', 1);

// Security HTTP headers (allow cross-origin API consumption from Vercel)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Configured CORS origins (strip trailing slashes so https://app.vercel.app/ matches)
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const isOriginAllowed = (origin) => {
  if (!origin) return true;
  const cleanOrigin = origin.replace(/\/+$/, '');
  if (allowedOrigins.includes(cleanOrigin)) {
    return true;
  }
  // Support wildcard patterns in FRONTEND_URL (e.g., https://ai-bus-*.vercel.app) without RegExp
  return allowedOrigins.some((pattern) => {
    const starIdx = pattern.indexOf('*');
    if (starIdx === -1) return false;
    const prefix = pattern.slice(0, starIdx);
    const suffix = pattern.slice(starIdx + 1);
    return (
      cleanOrigin.length >= prefix.length + suffix.length &&
      cleanOrigin.startsWith(prefix) &&
      cleanOrigin.endsWith(suffix)
    );
  });
};

const corsOptions = {
  origin(origin, callback) {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} not allowed by CORS policy`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());
app.use(mongoSanitize());

// Support API calls even if a client omits the /api prefix (e.g. POST /auth/register)
const API_ROOT_PREFIXES = ['/auth', '/tickets', '/ai', '/faqs', '/bookings', '/users', '/cache', '/health'];
app.use((req, _res, next) => {
  if (
    !req.url.startsWith('/api') &&
    API_ROOT_PREFIXES.some(
      (prefix) =>
        req.url === prefix ||
        req.url.startsWith(`${prefix}/`) ||
        req.url.startsWith(`${prefix}?`)
    )
  ) {
    req.url = `/api${req.url}`;
  }
  next();
});

app.get(['/', '/api'], (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'BusCare AI Backend',
    tagline: 'Smart Support. Safer Journeys.',
    endpoints: {
      health: '/api/health',
      aiHealth: '/api/ai/health',
      cacheStatus: '/api/cache/status',
    },
  });
});

// Health endpoint before general rate limiter
app.get('/api/health', (_req, res) => {
  const dbStates = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const redisDiag = getRedisDiagnostics();
  res.status(200).json({
    success: true,
    service: 'BusCare AI Backend',
    tagline: 'Smart Support. Safer Journeys.',
    environment: process.env.NODE_ENV || 'development',
    database: dbStates[mongoose.connection.readyState] || 'unknown',
    redis: isRedisReady() ? 'connected' : 'fallback',
    redisEndpoint: redisDiag.endpoint,
    redisError: redisDiag.lastError,
    timestamp: new Date().toISOString(),
  });
});

if (process.env.NODE_ENV !== 'test') {
  app.use('/api', apiRateLimiter);
}

// REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/faqs', faqRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/users', userRoutes);
app.use('/api/cache', cacheRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
