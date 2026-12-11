const { getRedisClient, getRedisDiagnostics, isRedisReady } = require('../config/redis');
const logger = require('../utils/logger');

const DEFAULT_TTL_SECONDS = 300; // 5 minutes

const listMatchingKeys = async (client, pattern) => {
  const keys = [];
  if (typeof client.scanIterator === 'function') {
    for await (const key of client.scanIterator({ MATCH: pattern, COUNT: 100 })) {
      keys.push(key);
    }
  } else if (typeof client.keys === 'function') {
    const matched = await client.keys(pattern);
    keys.push(...matched);
  }
  return keys;
};

const cacheService = {
  /**
   * Read and JSON-parse a cached key from Redis.
   * Returns null on miss or Redis failure.
   * @param {string} key
   * @returns {Promise<any | null>}
   */
  async get(key) {
    try {
      const client = getRedisClient();
      if (!client || !isRedisReady()) {
        return null;
      }
      const raw = await client.get(key);
      if (!raw) {
        return null;
      }
      return JSON.parse(raw);
    } catch (err) {
      logger.warn(`Redis GET failed for key "${key}"`, err.message);
      return null;
    }
  },

  /**
   * Store JSON-serialized value in Redis with TTL.
   * @param {string} key
   * @param {any} value
   * @param {number} [ttlSeconds=300]
   * @returns {Promise<boolean>}
   */
  async set(key, value, ttlSeconds = DEFAULT_TTL_SECONDS) {
    try {
      const client = getRedisClient();
      if (!client || !isRedisReady()) {
        return false;
      }
      await client.set(key, JSON.stringify(value), { EX: ttlSeconds });
      return true;
    } catch (err) {
      logger.warn(`Redis SET failed for key "${key}"`, err.message);
      return false;
    }
  },

  /**
   * Delete a single key from Redis.
   * @param {string} key
   * @returns {Promise<boolean>}
   */
  async del(key) {
    try {
      const client = getRedisClient();
      if (!client || !isRedisReady()) {
        return false;
      }
      await client.del(key);
      return true;
    } catch (err) {
      logger.warn(`Redis DEL failed for key "${key}"`, err.message);
      return false;
    }
  },

  /**
   * Invalidate all keys matching a glob pattern safely.
   * @param {string} pattern
   * @returns {Promise<number>} Number of deleted keys
   */
  async invalidatePattern(pattern) {
    try {
      const client = getRedisClient();
      if (!client || !isRedisReady()) {
        return 0;
      }

      const keysToDelete = await listMatchingKeys(client, pattern);
      if (keysToDelete.length > 0) {
        await client.del(keysToDelete);
      }
      return keysToDelete.length;
    } catch (err) {
      logger.warn(`Redis pattern invalidation failed for "${pattern}"`, err.message);
      return 0;
    }
  },

  /**
   * Cache-aside helper: check Redis -> fallback to fetcher -> populate Redis.
   * @param {string} key
   * @param {Function} fetcher
   * @param {number} [ttlSeconds=300]
   * @returns {Promise<{ data: any, cacheHit: boolean, cacheStatus: string }>}
   */
  async getOrSet(key, fetcher, ttlSeconds = DEFAULT_TTL_SECONDS) {
    const cached = await this.get(key);
    if (cached !== null) {
      return { data: cached, cacheHit: true, cacheStatus: 'Redis Cached' };
    }

    const fresh = await fetcher();
    const stored = await this.set(key, fresh, ttlSeconds);
    return {
      data: fresh,
      cacheHit: false,
      cacheStatus: stored ? 'Fresh (Cached in Redis)' : 'Fresh (Redis Unavailable)',
    };
  },

  /**
   * Inspect live Redis connection status and cached key counts.
   */
  async getCacheStatus() {
    const diagnostics = getRedisDiagnostics();
    const client = getRedisClient();

    if (!client || !isRedisReady()) {
      return {
        connected: false,
        status: 'Redis Unavailable (Fallback)',
        endpoint: diagnostics.endpoint,
        lastError: diagnostics.lastError,
        totalCachedKeys: 0,
        ticketCacheKeys: 0,
        aiCacheKeys: 0,
      };
    }

    try {
      const [ticketKeys, aiKeys] = await Promise.all([
        listMatchingKeys(client, 'tickets:*'),
        listMatchingKeys(client, 'ai:*'),
      ]);

      return {
        connected: true,
        status: ticketKeys.length + aiKeys.length > 0 ? 'Redis Cached' : 'Redis Connected (Empty)',
        endpoint: diagnostics.endpoint,
        lastError: null,
        totalCachedKeys: ticketKeys.length + aiKeys.length,
        ticketCacheKeys: ticketKeys.length,
        aiCacheKeys: aiKeys.length,
      };
    } catch (err) {
      logger.warn('Redis status check failed', err.message);
      return {
        connected: false,
        status: 'Redis Unavailable (Fallback)',
        endpoint: diagnostics.endpoint,
        lastError: err.message,
        totalCachedKeys: 0,
        ticketCacheKeys: 0,
        aiCacheKeys: 0,
      };
    }
  },

  /**
   * Clear Redis cache entries by scope ('all' | 'tickets' | 'ai').
   */
  async clearCache(scope = 'all') {
    const client = getRedisClient();
    if (!client || !isRedisReady()) {
      const diagnostics = getRedisDiagnostics();
      return {
        connected: false,
        cleared: false,
        status: 'Redis Unavailable (Fallback)',
        clearedKeys: 0,
        scope,
        message: diagnostics.lastError
          ? `Redis is currently unreachable (${diagnostics.lastError}).`
          : 'Redis is not connected.',
      };
    }

    let clearedKeys = 0;
    if (scope === 'tickets') {
      clearedKeys = await this.invalidatePattern('tickets:*');
    } else if (scope === 'ai') {
      clearedKeys = await this.invalidatePattern('ai:*');
    } else {
      const ticketCount = await this.invalidatePattern('tickets:*');
      const aiCount = await this.invalidatePattern('ai:*');
      clearedKeys = ticketCount + aiCount;
    }

    return {
      connected: true,
      cleared: true,
      status: 'Redis Cleared',
      clearedKeys,
      scope,
      message: `Redis cache cleared (${clearedKeys} key(s) removed).`,
    };
  },
};

module.exports = cacheService;
module.exports.DEFAULT_TTL_SECONDS = DEFAULT_TTL_SECONDS;
