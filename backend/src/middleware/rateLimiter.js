const { getRedisClient, isRedisReady } = require('../config/redis');
const logger = require('../utils/logger');

const memoryFallbackStore = new Map();

const cleanupMemoryStore = () => {
  const now = Date.now();
  for (const [key, entry] of memoryFallbackStore.entries()) {
    if (entry.expiresAt <= now) {
      memoryFallbackStore.delete(key);
    }
  }
};

/**
 * Create an atomic Redis-backed fixed-window rate limiter with safe memory fallback.
 * @param {object} options
 * @param {string} options.prefix - Redis key prefix
 * @param {number} options.limit - Max requests per window
 * @param {number} options.windowSeconds - Window duration in seconds
 * @param {(req: import('express').Request) => string} options.keyGenerator - Identifier function
 * @param {string} [options.message] - Error message when rate limit is exceeded
 */
const createRateLimiter = ({
  prefix = 'ratelimit',
  limit = 10,
  windowSeconds = 60,
  keyGenerator = (req) => req.user?._id?.toString() || req.ip,
  message = 'Too many requests. Please try again shortly.',
}) => async (req, res, next) => {
  const identifier = keyGenerator(req);
  const currentWindow = Math.floor(Date.now() / (windowSeconds * 1000));
  const key = `${prefix}:${identifier}:${currentWindow}`;

  let currentCount = 0;

  try {
    const client = getRedisClient();
    if (client && isRedisReady()) {
      const results = await client
        .multi()
        .incr(key)
        .expire(key, windowSeconds, 'NX')
        .exec();

      // node-redis v4 returns array of command replies
      const incrResult = Array.isArray(results) ? results[0] : 0;
      currentCount = typeof incrResult === 'number' ? incrResult : Number(incrResult) || 1;
    } else {
      cleanupMemoryStore();
      const existing = memoryFallbackStore.get(key);
      if (!existing || existing.expiresAt <= Date.now()) {
        currentCount = 1;
        memoryFallbackStore.set(key, {
          count: 1,
          expiresAt: Date.now() + windowSeconds * 1000,
        });
      } else {
        existing.count += 1;
        currentCount = existing.count;
      }
    }
  } catch (err) {
    logger.warn('Rate limiter Redis error, falling back safely', err.message);
    return next();
  }

  res.setHeader('X-RateLimit-Limit', String(limit));
  res.setHeader('X-RateLimit-Remaining', String(Math.max(0, limit - currentCount)));

  if (currentCount > limit) {
    res.setHeader('Retry-After', String(windowSeconds));
    return res.status(429).json({
      success: false,
      message,
    });
  }

  return next();
};

const aiRateLimiter = createRateLimiter({
  prefix: 'ratelimit:ai',
  limit: 10,
  windowSeconds: 60,
  keyGenerator: (req) => req.user?._id?.toString() || req.body?.userId || req.ip,
  message: 'AI request limit exceeded (maximum 10 requests per minute). Please wait before asking again.',
});

const apiRateLimiter = createRateLimiter({
  prefix: 'ratelimit:api',
  limit: 180,
  windowSeconds: 60,
  keyGenerator: (req) => req.ip,
  message: 'Too many API requests from this IP. Please slow down.',
});

module.exports = {
  createRateLimiter,
  aiRateLimiter,
  apiRateLimiter,
  _clearMemoryFallback: () => memoryFallbackStore.clear(),
};
