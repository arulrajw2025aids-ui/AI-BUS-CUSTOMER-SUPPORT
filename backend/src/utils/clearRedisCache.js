require('dotenv').config();

const { connectRedis, disconnectRedis } = require('../config/redis');
const cacheService = require('../services/cacheService');
const logger = require('./logger');

const run = async () => {
  await connectRedis();
  const result = await cacheService.clearCache('all');
  console.log(JSON.stringify(result, null, 2));
  await disconnectRedis();
};

run().catch((err) => {
  logger.error('Failed to clear Redis cache', err.message);
  process.exit(1);
});
