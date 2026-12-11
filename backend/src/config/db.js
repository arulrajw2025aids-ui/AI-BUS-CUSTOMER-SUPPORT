const mongoose = require('mongoose');
const logger = require('../utils/logger');

let isConnected = false;

/**
 * Connect to MongoDB using Mongoose.
 * @param {string} [uri] - Optional MongoDB URI override
 * @returns {Promise<typeof mongoose>}
 */
const connectDB = async (uri) => {
  const mongoUri = uri || process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable is not configured');
  }

  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose;
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
  });

  isConnected = true;
  logger.info(`MongoDB connected: ${conn.connection.host}`);
  return conn;
};

/**
 * Disconnect Mongoose cleanly.
 */
const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    isConnected = false;
    logger.info('MongoDB disconnected');
  }
};

module.exports = {
  connectDB,
  disconnectDB,
};
