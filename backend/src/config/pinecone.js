const { Pinecone } = require('@pinecone-database/pinecone');

let pineconeClient = null;

const isPineconeConfigured = () =>
  Boolean(process.env.PINECONE_API_KEY && process.env.PINECONE_INDEX);

/**
 * Get singleton Pinecone client.
 * @returns {Pinecone}
 */
const getPineconeClient = () => {
  if (!process.env.PINECONE_API_KEY) {
    throw new Error('PINECONE_API_KEY is not configured');
  }
  if (!pineconeClient) {
    pineconeClient = new Pinecone({
      apiKey: process.env.PINECONE_API_KEY,
    });
  }
  return pineconeClient;
};

/**
 * Get the configured Pinecone index instance.
 * @returns {ReturnType<Pinecone['index']>}
 */
const getPineconeIndex = () => {
  const indexName = process.env.PINECONE_INDEX;
  if (!indexName) {
    throw new Error('PINECONE_INDEX is not configured');
  }
  const client = getPineconeClient();
  return client.index(indexName);
};

module.exports = {
  isPineconeConfigured,
  getPineconeClient,
  getPineconeIndex,
};
