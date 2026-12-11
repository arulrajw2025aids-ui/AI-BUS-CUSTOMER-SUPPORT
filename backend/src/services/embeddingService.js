const aiConfig = require('../config/ai');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

const buildEmbeddingParams = (input) => {
  const params = {
    model: aiConfig.getEmbeddingModel(),
    input,
  };
  if (typeof aiConfig.getEmbeddingDimensions === 'function') {
    const dims = aiConfig.getEmbeddingDimensions();
    if (dims) {
      params.dimensions = dims;
    }
  }
  return params;
};

/**
 * Generate an embedding vector for a single text string via OpenAI Embeddings API.
 * @param {string} text
 * @returns {Promise<number[]>}
 */
const generateEmbedding = async (text) => {
  if (!aiConfig.isOpenAIConfigured()) {
    throw new ApiError(503, 'AI embedding service is not configured.');
  }

  const cleaned = String(text || '').trim();
  if (!cleaned) {
    throw new ApiError(400, 'Cannot generate embedding for empty text');
  }

  try {
    const client = aiConfig.getOpenAIClient();
    const response = await client.embeddings.create(
      buildEmbeddingParams(cleaned.slice(0, 8000))
    );

    const vector = response?.data?.[0]?.embedding;
    if (!Array.isArray(vector) || vector.length === 0) {
      throw new Error('Empty embedding vector returned');
    }
    return vector;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    logger.error('OpenAI embedding error', err.message);
    throw new ApiError(503, 'AI embedding service is temporarily unavailable. Please try again later.');
  }
};

/**
 * Generate embeddings for multiple texts in a single OpenAI request.
 * @param {string[]} texts
 * @returns {Promise<number[][]>}
 */
const generateEmbeddingsBatch = async (texts) => {
  if (!aiConfig.isOpenAIConfigured()) {
    throw new ApiError(503, 'AI embedding service is not configured.');
  }

  const cleanedList = texts.map((t) => String(t || '').trim().slice(0, 8000)).filter(Boolean);
  if (cleanedList.length === 0) {
    return [];
  }

  try {
    const client = aiConfig.getOpenAIClient();
    const response = await client.embeddings.create(buildEmbeddingParams(cleanedList));

    if (!Array.isArray(response?.data) || response.data.length !== cleanedList.length) {
      throw new Error('Mismatched embedding batch length');
    }

    return response.data.map((item) => item.embedding);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    logger.error('OpenAI batch embedding error', err.message);
    throw new ApiError(503, 'AI embedding service is temporarily unavailable. Please try again later.');
  }
};

module.exports = {
  generateEmbedding,
  generateEmbeddingsBatch,
};
