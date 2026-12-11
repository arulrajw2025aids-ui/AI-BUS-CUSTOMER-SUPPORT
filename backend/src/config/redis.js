const { createClient } = require('redis');
const logger = require('../utils/logger');

let redisClient = null;
let redisReady = false;
let lastRedisError = null;

const getConfiguredEndpoint = () => {
  if (process.env.REDIS_URL) {
    return process.env.REDIS_URL.split('@').pop();
  }
  if (process.env.REDIS_HOST && process.env.REDIS_PORT) {
    return `${process.env.REDIS_HOST}:${process.env.REDIS_PORT}`;
  }
  return null;
};

const buildRedisOptions = () => {
  const forceTls = process.env.REDIS_TLS === 'true';
  const redisUrl = process.env.REDIS_URL;

  if (redisUrl) {
    const useTls = forceTls || redisUrl.startsWith('rediss://');
    const socket = {
      family: 4,
      connectTimeout: 10000,
      reconnectStrategy: (retries) => {
        if (retries >= 3) return false;
        return Math.min((retries + 1) * 500, 2000);
      },
    };
    if (useTls) {
      socket.tls = true;
    }
    return {
      url: redisUrl,
      socket,
    };
  }

  if (process.env.REDIS_HOST && process.env.REDIS_PORT) {
    const socket = {
      host: process.env.REDIS_HOST,
      port: Number(process.env.REDIS_PORT),
      family: 4,
      connectTimeout: 10000,
      reconnectStrategy: (retries) => {
        if (retries >= 3) return false;
        return Math.min((retries + 1) * 500, 2000);
      },
    };
    if (forceTls) {
      socket.tls = true;
    }
    return {
      username: process.env.REDIS_USERNAME || 'default',
      password: process.env.REDIS_PASSWORD || undefined,
      socket,
    };
  }

  return null;
};

/**
 * Initialize and connect the Node Redis client safely.
 * Fails gracefully if Redis is unconfigured or unreachable.
 * @returns {Promise<import('redis').RedisClientType | null>}
 */
const connectRedis = async () => {
  const options = buildRedisOptions();
  if (!options) {
    lastRedisError = 'REDIS_URL or REDIS_HOST/REDIS_PORT is not configured';
    logger.warn('Redis not configured; caching and Redis rate limiting will use safe fallback');
    return null;
  }

  if (redisClient && redisReady) {
    return redisClient;
  }

  try {
    redisClient = createClient(options);

    redisClient.on('ready', () => {
      redisReady = true;
      lastRedisError = null;
      logger.info('Redis client connected and ready');
    });

    redisClient.on('error', (err) => {
      redisReady = false;
      lastRedisError = err.message;
      logger.warn('Redis client error', err.message);
    });

    redisClient.on('end', () => {
      redisReady = false;
    });

    await redisClient.connect();
    redisReady = true;
    lastRedisError = null;
    return redisClient;
  } catch (err) {
    redisReady = false;
    lastRedisError = err.message;
    logger.warn('Redis unavailable, continuing with fallback mode', err.message);
    return null;
  }
};

const getRedisClient = () => (redisClient && redisReady ? redisClient : null);

const isRedisReady = () => Boolean(redisClient && redisReady);

const getRedisDiagnostics = () => ({
  connected: isRedisReady(),
  endpoint: getConfiguredEndpoint(),
  lastError: isRedisReady() ? null : lastRedisError,
});

const setRedisClientForTesting = (client, ready = true) => {
  redisClient = client;
  redisReady = ready;
  lastRedisError = ready ? null : 'Disconnected in test';
};

const disconnectRedis = async () => {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch {
      // Ignore disconnect errors during shutdown
    }
    redisClient = null;
    redisReady = false;
  }
};

module.exports = {
  connectRedis,
  getRedisClient,
  isRedisReady,
  getRedisDiagnostics,
  setRedisClientForTesting,
  disconnectRedis,
};
