require('dotenv').config();

const { getPineconeClient } = require('../config/pinecone');
const vectorService = require('../services/vectorService');
const busSupportFaqs = require('../data');
const logger = require('./logger');

const INDEX_NAME = process.env.PINECONE_INDEX || 'buscare-ai-faqs';
const DIMENSION = 768;

const ensureIndexAndUpload = async () => {
  const pc = getPineconeClient();
  const existing = await pc.listIndexes();
  const found = (existing.indexes || []).find((idx) => idx.name === INDEX_NAME);

  if (!found) {
    logger.info(`Creating new Pinecone serverless index "${INDEX_NAME}" (dimension=${DIMENSION}, metric=cosine)...`);
    await pc.createIndex({
      name: INDEX_NAME,
      dimension: DIMENSION,
      metric: 'cosine',
      spec: {
        serverless: {
          cloud: 'aws',
          region: 'us-east-1',
        },
      },
      waitUntilReady: true,
    });
    logger.info(`Pinecone index "${INDEX_NAME}" is ready.`);
  } else {
    logger.info(`Pinecone index "${INDEX_NAME}" already exists (dimension=${found.dimension}).`);
  }

  logger.info(`Uploading ${busSupportFaqs.length} FAQ records from backend/src/data.js to "${INDEX_NAME}"...`);
  const result = await vectorService.upsertKnowledgeDataset(busSupportFaqs);
  logger.info(`Upsert complete: ${result.upsertedCount}/${result.totalRecords} vectors uploaded.`);

  // Wait briefly for Pinecone stats consistency, then print index stats
  await new Promise((resolve) => setTimeout(resolve, 3000));
  const index = pc.index(INDEX_NAME);
  const stats = await index.describeIndexStats();
  console.log(
    JSON.stringify(
      {
        indexName: INDEX_NAME,
        totalRecordsUploaded: result.upsertedCount,
        pineconeStats: stats,
      },
      null,
      2
    )
  );
};

if (require.main === module) {
  ensureIndexAndUpload().catch((err) => {
    logger.error('Failed to create/populate Pinecone index', err.message);
    process.exit(1);
  });
}

module.exports = { ensureIndexAndUpload };
