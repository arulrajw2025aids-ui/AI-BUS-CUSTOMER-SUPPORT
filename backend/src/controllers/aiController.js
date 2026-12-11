const asyncHandler = require('../utils/asyncHandler');
const aiService = require('../services/aiService');
const faqService = require('../services/faqService');
const vectorService = require('../services/vectorService');
const cacheService = require('../services/cacheService');
const busSupportFaqs = require('../data');
const ApiError = require('../utils/ApiError');

const ask = asyncHandler(async (req, res) => {
  const result = await aiService.askQuestion(req.user || null, req.body);
  res.setHeader('X-Cache', result.cacheHit ? 'HIT' : 'MISS');
  res.status(200).json({
    success: true,
    ...result,
  });
});

const suggestReply = asyncHandler(async (req, res) => {
  const result = await aiService.suggestTicketReply(req.user, req.params.ticketId);
  res.status(200).json({
    success: true,
    ...result,
  });
});

const ingestFaq = asyncHandler(async (req, res) => {
  if (req.user && req.user.role !== 'admin') {
    throw new ApiError(403, 'Access denied. Required role: admin.');
  }

  let items = [];
  let sourceDoc = '';

  if (req.file) {
    sourceDoc = req.file.originalname;
    items = faqService.parseUploadedFAQDocument(req.file.buffer, req.file.originalname);
  } else if (Array.isArray(req.body?.faqs)) {
    items = req.body.faqs;
  } else if (req.body?.question && req.body?.answer) {
    items = [
      {
        question: req.body.question,
        answer: req.body.answer,
        category: req.body.category,
        active: req.body.active,
      },
    ];
  }

  if (items.length > 0) {
    const ingested = await faqService.ingestFAQs(items, sourceDoc);
    return res.status(201).json({
      success: true,
      message: `Successfully ingested and indexed ${ingested.length} FAQ item(s)`,
      count: ingested.length,
      totalRecords: ingested.length,
      faqs: ingested,
    });
  }

  // Default: ingest the curated 30-record bus support knowledge dataset from backend/src/data.js
  const result = await vectorService.upsertKnowledgeDataset(busSupportFaqs);
  await cacheService.invalidatePattern('ai:ask:*');
  return res.status(200).json({
    success: true,
    message: 'FAQ data successfully ingested into Pinecone',
    totalRecords: result.totalRecords,
    upsertedCount: result.upsertedCount,
  });
});

const getStatus = asyncHandler(async (_req, res) => {
  const status = aiService.getAIStatus();
  res.status(200).json({
    success: true,
    status,
  });
});

const getHealth = asyncHandler(async (_req, res) => {
  const health = aiService.getAIHealth();
  res.status(200).json({
    success: true,
    ...health,
  });
});

module.exports = {
  ask,
  suggestReply,
  ingestFaq,
  getStatus,
  getHealth,
};
