const { getPineconeIndex, isPineconeConfigured } = require('../config/pinecone');
const embeddingService = require('./embeddingService');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

/**
 * Split long text into overlapping chunks for vector indexing.
 * @param {string} text
 * @param {number} [chunkSize=800]
 * @param {number} [overlap=120]
 * @returns {string[]}
 */
const chunkText = (text, chunkSize = 800, overlap = 120) => {
  const normalized = String(text || '').replace(/\s+/g, ' ').trim();
  if (!normalized) return [];
  if (normalized.length <= chunkSize) return [normalized];

  const chunks = [];
  let start = 0;

  while (start < normalized.length) {
    let end = Math.min(start + chunkSize, normalized.length);
    if (end < normalized.length) {
      const lastSpace = normalized.lastIndexOf(' ', end);
      if (lastSpace > start + chunkSize * 0.5) {
        end = lastSpace;
      }
    }
    const piece = normalized.slice(start, end).trim();
    if (piece) chunks.push(piece);
    if (end >= normalized.length) break;
    start = Math.max(0, end - overlap);
  }

  return chunks;
};

/**
 * Build searchable text for an FAQ record.
 */
const formatFaqSearchText = (faq) => {
  const keywordsStr = Array.isArray(faq.keywords) ? faq.keywords.join(', ') : '';
  return [
    `Category: ${faq.category}`,
    `Question: ${faq.question}`,
    `Answer: ${faq.answer}`,
    keywordsStr ? `Keywords: ${keywordsStr}` : '',
  ]
    .filter(Boolean)
    .join('\n');
};

/**
 * Chunk, embed, and upsert a MongoDB FAQ record into Pinecone.
 * @param {object} faqDoc
 * @returns {Promise<{ vectorId: string, chunkIds: string[] }>}
 */
const upsertFAQVectors = async (faqDoc) => {
  if (!isPineconeConfigured()) {
    throw new ApiError(503, 'Pinecone vector database is not configured.');
  }

  const combinedText = formatFaqSearchText(faqDoc);
  const chunks = chunkText(combinedText, 800, 120);
  const embeddings = await embeddingService.generateEmbeddingsBatch(chunks);

  const baseId = `faq-${faqDoc._id.toString()}`;
  const vectors = chunks.map((chunk, idx) => ({
    id: `${baseId}-chunk-${idx}`,
    values: embeddings[idx],
    metadata: {
      faqId: faqDoc._id.toString(),
      question: faqDoc.question.slice(0, 400),
      answer: faqDoc.answer.slice(0, 2000),
      category: faqDoc.category,
      text: chunk,
      active: faqDoc.active !== false,
    },
  }));

  try {
    const index = getPineconeIndex();
    await index.upsert(vectors);
    return {
      vectorId: vectors[0]?.id || baseId,
      chunkIds: vectors.map((v) => v.id),
    };
  } catch (err) {
    logger.error('Pinecone upsert failed', err.message);
    throw new ApiError(503, 'Vector database is temporarily unavailable. Please try again later.');
  }
};

/**
 * Batch-embed and upsert FAQ knowledge base records (e.g. from data.js) into Pinecone.
 * Uses deterministic IDs (faq.id) to prevent duplicate vectors across re-ingestion.
 * @param {Array<{ id: string, category: string, question: string, answer: string, keywords?: string[] }>} records
 * @param {number} [batchSize=15]
 * @returns {Promise<{ totalRecords: number, upsertedCount: number, vectorIds: string[] }>}
 */
const upsertKnowledgeDataset = async (records, batchSize = 15) => {
  if (!isPineconeConfigured()) {
    throw new ApiError(503, 'Pinecone vector database is not configured.');
  }

  if (!Array.isArray(records) || records.length === 0) {
    throw new ApiError(400, 'FAQ dataset is empty');
  }

  // Deduplicate by deterministic record id before embedding
  const uniqueMap = new Map();
  for (const rec of records) {
    if (rec && rec.id && rec.question && rec.answer) {
      uniqueMap.set(rec.id, rec);
    }
  }
  const uniqueRecords = Array.from(uniqueMap.values());
  const vectorIds = [];

  try {
    const index = getPineconeIndex();

    for (let i = 0; i < uniqueRecords.length; i += batchSize) {
      const batch = uniqueRecords.slice(i, i + batchSize);
      const texts = batch.map(formatFaqSearchText);
      const embeddings = await embeddingService.generateEmbeddingsBatch(texts);

      const vectors = batch.map((faq, idx) => ({
        id: faq.id,
        values: embeddings[idx],
        metadata: {
          id: faq.id,
          faqId: faq.id,
          category: faq.category,
          question: faq.question.slice(0, 500),
          answer: faq.answer.slice(0, 2000),
          keywords: Array.isArray(faq.keywords) ? faq.keywords.join(', ') : String(faq.keywords || ''),
          text: texts[idx],
          active: true,
        },
      }));

      await index.upsert(vectors);
      vectorIds.push(...vectors.map((v) => v.id));
    }

    return {
      totalRecords: uniqueRecords.length,
      upsertedCount: vectorIds.length,
      vectorIds,
    };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    logger.error('Pinecone batch dataset upsert failed', err.message);
    throw new ApiError(503, 'Vector database is temporarily unavailable. Please try again later.');
  }
};

/**
 * Search Pinecone for top-K relevant active FAQ chunks.
 * @param {number[]} queryVector
 * @param {number} [topK=3]
 * @returns {Promise<Array<{ id: string, score: number, faqId: string, question: string, answer: string, category: string, keywords: string, text: string }>>}
 */
const querySimilarFAQs = async (queryVector, topK = 3) => {
  if (!isPineconeConfigured()) {
    throw new ApiError(503, 'Pinecone vector database is not configured.');
  }

  try {
    const index = getPineconeIndex();
    const response = await index.query({
      vector: queryVector,
      topK,
      includeMetadata: true,
      filter: { active: { $eq: true } },
    });

    const matches = Array.isArray(response?.matches) ? response.matches : [];
    return matches.map((match) => ({
      id: match.id,
      score: typeof match.score === 'number' ? match.score : 0,
      faqId: match.metadata?.faqId || match.metadata?.id || match.id,
      question: match.metadata?.question || 'BusCare FAQ',
      answer: match.metadata?.answer || '',
      category: match.metadata?.category || 'General',
      keywords: match.metadata?.keywords || '',
      text:
        match.metadata?.text ||
        (match.metadata?.answer
          ? `Category: ${match.metadata?.category || 'General'}\nQuestion: ${match.metadata?.question || ''}\nAnswer: ${match.metadata.answer}`
          : ''),
    }));
  } catch (err) {
    if (err instanceof ApiError) throw err;
    logger.error('Pinecone query failed', err.message);
    throw new ApiError(503, 'Vector knowledge base search is temporarily unavailable.');
  }
};

/**
 * Delete vector IDs from Pinecone.
 * @param {string[]} vectorIds
 */
const deleteFAQVectors = async (vectorIds = []) => {
  if (!isPineconeConfigured() || !Array.isArray(vectorIds) || vectorIds.length === 0) {
    return;
  }

  try {
    const index = getPineconeIndex();
    await index.deleteMany(vectorIds);
  } catch (err) {
    logger.warn('Pinecone deleteMany failed', err.message);
  }
};

module.exports = {
  chunkText,
  formatFaqSearchText,
  upsertFAQVectors,
  upsertKnowledgeDataset,
  querySimilarFAQs,
  deleteFAQVectors,
};
