const FAQ = require('../models/FAQ');
const vectorService = require('./vectorService');
const cacheService = require('./cacheService');
const ApiError = require('../utils/ApiError');
const { isPineconeConfigured } = require('../config/pinecone');
const { isOpenAIConfigured } = require('../config/ai');

/**
 * Create a single FAQ in MongoDB and optionally index in Pinecone when requested/configured.
 */
const createFAQ = async ({ question, answer, category, active = true, sourceDocument = '' }, { requireVectorSync = false } = {}) => {
  const faq = await FAQ.create({
    question,
    answer,
    category: category || 'Booking Issues',
    active,
    sourceDocument,
  });

  if (requireVectorSync || (isPineconeConfigured() && isOpenAIConfigured())) {
    try {
      const { vectorId, chunkIds } = await vectorService.upsertFAQVectors(faq);
      faq.vectorId = vectorId;
      faq.chunkIds = chunkIds;
      await faq.save();
    } catch (err) {
      if (requireVectorSync) {
        await FAQ.findByIdAndDelete(faq._id);
        throw err;
      }
    }
  }

  return faq;
};

/**
 * Ingest and index one or many FAQs into Pinecone and MongoDB.
 */
const ingestFAQs = async (items, sourceDocument = '') => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'At least one FAQ item is required for ingestion');
  }

  const results = [];
  for (const item of items) {
    if (!item.question || !item.answer) {
      throw new ApiError(400, 'Each FAQ item must contain both question and answer');
    }
    const created = await createFAQ(
      {
        question: item.question,
        answer: item.answer,
        category: item.category || 'Booking Issues',
        active: item.active !== undefined ? Boolean(item.active) : true,
        sourceDocument: sourceDocument || item.sourceDocument || '',
      },
      { requireVectorSync: true }
    );
    results.push(created);
  }

  return results;
};

/**
 * Parse an uploaded FAQ document (.json, .txt, .md) into structured FAQ entries.
 */
const parseUploadedFAQDocument = (fileBuffer, originalName = '') => {
  const raw = fileBuffer.toString('utf8').trim();
  if (!raw) {
    throw new ApiError(400, 'Uploaded FAQ document is empty');
  }

  const lower = originalName.toLowerCase();
  if (lower.endsWith('.json')) {
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new ApiError(400, 'Invalid JSON format in uploaded FAQ file');
    }
    const list = Array.isArray(parsed) ? parsed : parsed.faqs;
    if (!Array.isArray(list) || list.length === 0) {
      throw new ApiError(400, 'JSON file must contain an array of { question, answer, category } objects');
    }
    return list;
  }

  // Parse Q: ... / A: ... blocks from .txt or .md
  const blocks = raw.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const items = [];

  for (const block of blocks) {
    const qMatch = block.match(/^(?:Q:|Question:|#+)\s*(.+)/im);
    const aMatch = block.match(/(?:A:|Answer:)\s*([\s\S]+)/im);
    const cMatch = block.match(/^Category:\s*(.+)/im);

    if (qMatch && aMatch) {
      items.push({
        question: qMatch[1].trim(),
        answer: aMatch[1].replace(/^Category:\s*.+/im, '').trim(),
        category: cMatch ? cMatch[1].trim() : 'Booking Issues',
      });
    }
  }

  if (items.length === 0) {
    items.push({
      question: `BusCare Knowledge Document: ${originalName || 'Uploaded Guide'}`,
      answer: raw,
      category: 'Other Issues',
    });
  }

  return items;
};

/**
 * List FAQs with optional category, search, and active filter.
 */
const listFAQs = async ({ category, search, active } = {}) => {
  const filter = {};
  if (category) filter.category = category;
  if (active !== undefined && active !== '') {
    filter.active = active === true || active === 'true';
  }
  if (search) {
    const safe = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { question: { $regex: safe, $options: 'i' } },
      { answer: { $regex: safe, $options: 'i' } },
    ];
  }

  return FAQ.find(filter).sort({ createdAt: -1 });
};

/**
 * Update an FAQ and re-index vectors in Pinecone if configured.
 */
const updateFAQ = async (faqId, updates) => {
  const faq = await FAQ.findById(faqId);
  if (!faq) {
    throw new ApiError(404, 'FAQ not found');
  }

  const oldChunkIds = [...(faq.chunkIds || [])];
  if (faq.vectorId && !oldChunkIds.includes(faq.vectorId)) {
    oldChunkIds.push(faq.vectorId);
  }

  const allowed = ['question', 'answer', 'category', 'active'];
  for (const field of allowed) {
    if (updates[field] !== undefined) {
      faq[field] = updates[field];
    }
  }

  if (isPineconeConfigured() && isOpenAIConfigured()) {
    try {
      await vectorService.deleteFAQVectors(oldChunkIds);
      const { vectorId, chunkIds } = await vectorService.upsertFAQVectors(faq);
      faq.vectorId = vectorId;
      faq.chunkIds = chunkIds;
    } catch {
      // Keep DB updated even if vector sync fails temporarily
    }
  }

  await faq.save();
  await cacheService.invalidatePattern('ai:ask:*');
  return faq;
};

/**
 * Delete an FAQ and clean up vectors from Pinecone.
 */
const deleteFAQ = async (faqId) => {
  const faq = await FAQ.findById(faqId);
  if (!faq) {
    throw new ApiError(404, 'FAQ not found');
  }

  const idsToDelete = [...(faq.chunkIds || [])];
  if (faq.vectorId && !idsToDelete.includes(faq.vectorId)) {
    idsToDelete.push(faq.vectorId);
  }

  await vectorService.deleteFAQVectors(idsToDelete);
  await FAQ.findByIdAndDelete(faqId);
  await cacheService.invalidatePattern('ai:ask:*');
};

module.exports = {
  createFAQ,
  ingestFAQs,
  parseUploadedFAQDocument,
  listFAQs,
  updateFAQ,
  deleteFAQ,
};
