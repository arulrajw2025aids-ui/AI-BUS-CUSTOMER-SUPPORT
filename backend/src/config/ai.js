const OpenAI = require('openai');

let aiClient = null;
let cachedKeySignature = '';

const isOpenAIConfigured = () =>
  Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY);

const isUsingGemini = () =>
  !process.env.OPENAI_API_KEY && Boolean(process.env.GEMINI_API_KEY);

const getChatModel = () => {
  if (process.env.OPENAI_API_KEY) {
    return process.env.OPENAI_MODEL || 'gpt-4o-mini';
  }
  return process.env.GEMINI_MODEL || process.env.OPENAI_MODEL || 'gemini-flash-lite-latest';
};

const getEmbeddingModel = () => {
  if (process.env.OPENAI_API_KEY) {
    return process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small';
  }
  return process.env.GEMINI_EMBEDDING_MODEL || process.env.OPENAI_EMBEDDING_MODEL || 'gemini-embedding-001';
};

const getEmbeddingDimensions = () => {
  if (process.env.EMBEDDING_DIMENSIONS) {
    return Number(process.env.EMBEDDING_DIMENSIONS);
  }
  if (isUsingGemini()) {
    return 768;
  }
  return undefined;
};

/**
 * Get singleton OpenAI-compatible client (supports OpenAI or Gemini OpenAI-compatible API).
 * @returns {OpenAI}
 */
const getOpenAIClient = () => {
  const openAiKey = process.env.OPENAI_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  if (!openAiKey && !geminiKey) {
    throw new Error('OPENAI_API_KEY or GEMINI_API_KEY is not configured');
  }

  const signature = openAiKey ? `openai:${openAiKey}` : `gemini:${geminiKey}`;
  if (!aiClient || cachedKeySignature !== signature) {
    aiClient = openAiKey
      ? new OpenAI({ apiKey: openAiKey })
      : new OpenAI({
          apiKey: geminiKey,
          baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
        });
    cachedKeySignature = signature;
  }

  return aiClient;
};

module.exports = {
  isOpenAIConfigured,
  isUsingGemini,
  getChatModel,
  getEmbeddingModel,
  getEmbeddingDimensions,
  getOpenAIClient,
};
