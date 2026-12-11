const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer = null;

const setupTestEnv = () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_buscare_ai_2026';
  process.env.JWT_EXPIRES_IN = '1h';
  process.env.OPENAI_API_KEY = process.env.OPENAI_API_KEY || 'sk-test-mock-key';
  process.env.OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  process.env.PINECONE_API_KEY = process.env.PINECONE_API_KEY || 'pcsk-test-mock-key';
  process.env.PINECONE_INDEX = process.env.PINECONE_INDEX || 'buscare-faqs-test';
  process.env.FRONTEND_URL = 'http://localhost:3000';
};

const connectTestDB = async () => {
  setupTestEnv();

  if (process.env.MONGODB_TEST_URI && process.env.USE_EXTERNAL_TEST_DB === 'true') {
    await mongoose.connect(process.env.MONGODB_TEST_URI);
    return;
  }

  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
};

const clearTestDB = async () => {
  if (mongoose.connection.readyState !== 1) return;
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
};

const closeTestDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  }
  if (mongoServer) {
    await mongoServer.stop();
    mongoServer = null;
  }
};

module.exports = {
  setupTestEnv,
  connectTestDB,
  clearTestDB,
  closeTestDB,
};
