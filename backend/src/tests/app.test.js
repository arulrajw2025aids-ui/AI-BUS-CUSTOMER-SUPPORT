const request = require('supertest');
const busSupportFaqs = require('../data');
const { sampleVector, createMockRedisClient } = require('./mocks/aiMock');
const { setRedisClientForTesting } = require('../config/redis');

jest.mock('../config/ai', () => ({
  isOpenAIConfigured: jest.fn(() => true),
  getChatModel: jest.fn(() => 'gpt-4o-mini'),
  getEmbeddingModel: jest.fn(() => 'text-embedding-3-small'),
  getOpenAIClient: jest.fn(),
}));

jest.mock('../config/pinecone', () => ({
  isPineconeConfigured: jest.fn(() => true),
  getPineconeIndex: jest.fn(),
}));

const { getOpenAIClient } = require('../config/ai');
const { getPineconeIndex } = require('../config/pinecone');
const { _clearMemoryFallback } = require('../middleware/rateLimiter');
const app = require('../app');

const mockPineconeBusMatches = [
  {
    id: 'bus-faq-003',
    score: 0.94,
    metadata: {
      id: 'bus-faq-003',
      faqId: 'bus-faq-003',
      category: 'Ticket refund policies',
      question: 'Can I get a refund if I cancel my bus ticket?',
      answer:
        'Yes, partial or full refunds apply: 90% refund when cancelled 24+ hours ahead, 75% between 12 and 24 hours, and 50% between 2 and 12 hours.',
      keywords: 'refund policy, cancellation charges',
      text: 'Category: Ticket refund policies\nQuestion: Can I get a refund if I cancel my bus ticket?\nAnswer: Yes, partial or full refunds apply: 90% refund when cancelled 24+ hours ahead, 75% between 12 and 24 hours, and 50% between 2 and 12 hours.',
      active: true,
    },
  },
  {
    id: 'bus-faq-002',
    score: 0.87,
    metadata: {
      id: 'bus-faq-002',
      faqId: 'bus-faq-002',
      category: 'Ticket cancellation',
      question: 'How can I cancel my bus ticket?',
      answer:
        'You can cancel your confirmed bus ticket from the Booking History section at least 2 hours before departure.',
      keywords: 'cancel ticket, pnr',
      text: 'Category: Ticket cancellation\nQuestion: How can I cancel my bus ticket?\nAnswer: You can cancel your confirmed bus ticket from the Booking History section at least 2 hours before departure.',
      active: true,
    },
  },
];

describe('Bus AI Customer Support RAG API (app.test.js)', () => {
  beforeAll(() => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_app_suite';
    process.env.PINECONE_INDEX = 'buscare-faqs-test';
  });

  beforeEach(() => {
    jest.clearAllMocks();
    _clearMemoryFallback();
  });

  test('1. GET /api/ai/health returns HTTP 200 with AI configuration status', async () => {
    const res = await request(app).get('/api/ai/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('healthy');
    expect(res.body.knowledgeBaseRecords).toBe(busSupportFaqs.length);
    expect(res.body.configured).toEqual({
      llm: true,
      embeddings: true,
      pinecone: true,
    });
  });

  test('2. POST /api/ai/ask with a valid question returns HTTP 200', async () => {
    getOpenAIClient.mockReturnValue({
      embeddings: {
        create: jest.fn().mockResolvedValue({ data: [{ embedding: sampleVector }] }),
      },
      chat: {
        completions: {
          create: jest.fn().mockResolvedValue({
            choices: [
              {
                message: {
                  content:
                    'You can cancel your bus ticket from the Booking History section at least 2 hours before departure.',
                },
              },
            ],
          }),
        },
      },
    });

    getPineconeIndex.mockReturnValue({
      query: jest.fn().mockResolvedValue({ matches: mockPineconeBusMatches }),
    });

    const res = await request(app).post('/api/ai/ask').send({
      question: 'How can I cancel my bus ticket?',
      userId: 'USER001',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.question).toBe('How can I cancel my bus ticket?');
    expect(res.body.confidence).toBe(0.94);
  });

  test('3. POST /api/ai/ask without a question returns HTTP 400', async () => {
    const res = await request(app).post('/api/ai/ask').send({
      userId: 'USER001',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/question/i);
  });

  test('4. POST /api/ai/ask with an empty question returns HTTP 400', async () => {
    const res = await request(app).post('/api/ai/ask').send({
      question: '   ',
      userId: 'USER001',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/question/i);
  });

  test('5. POST /api/ai/ingest-faq successfully ingests FAQ records from data.js', async () => {
    const upsertMock = jest.fn().mockResolvedValue({});

    getOpenAIClient.mockReturnValue({
      embeddings: {
        create: jest.fn().mockImplementation(({ input }) =>
          Promise.resolve({
            data: input.map(() => ({ embedding: sampleVector })),
          })
        ),
      },
    });

    getPineconeIndex.mockReturnValue({
      upsert: upsertMock,
    });

    const res = await request(app).post('/api/ai/ingest-faq').send({});

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('FAQ data successfully ingested into Pinecone');
    expect(res.body.totalRecords).toBe(busSupportFaqs.length);
    expect(upsertMock).toHaveBeenCalled();
  });

  test('6 & 7. AI response contains a grounded answer and relevant sources', async () => {
    getOpenAIClient.mockReturnValue({
      embeddings: {
        create: jest.fn().mockResolvedValue({ data: [{ embedding: sampleVector }] }),
      },
      chat: {
        completions: {
          create: jest.fn().mockResolvedValue({
            choices: [
              {
                message: {
                  content:
                    'Yes, refunds are 90% when cancelled 24+ hours ahead, 75% for 12–24 hours, and 50% for 2–12 hours prior.',
                },
              },
            ],
          }),
        },
      },
    });

    getPineconeIndex.mockReturnValue({
      query: jest.fn().mockResolvedValue({ matches: mockPineconeBusMatches }),
    });

    const res = await request(app).post('/api/ai/ask').send({
      question: 'Can I get a refund if I cancel my bus ticket?',
      userId: 'USER001',
    });

    expect(res.status).toBe(200);
    expect(typeof res.body.answer).toBe('string');
    expect(res.body.answer).toContain('90%');
    expect(Array.isArray(res.body.sources)).toBe(true);
    expect(res.body.sources.length).toBeGreaterThanOrEqual(2);
    expect(res.body.sources[0]).toMatchObject({
      id: 'bus-faq-003',
      category: 'Ticket refund policies',
      question: 'Can I get a refund if I cancel my bus ticket?',
    });
  });

  test('8. Invalid requests return appropriate validation error messages', async () => {
    const shortRes = await request(app).post('/api/ai/ask').send({
      question: 'hi',
    });
    expect(shortRes.status).toBe(400);
    expect(shortRes.body.success).toBe(false);
    expect(shortRes.body.errors).toBeDefined();

    const badHistoryRes = await request(app).post('/api/ai/ask').send({
      question: 'Where is my boarding point?',
      history: 'invalid-history',
    });
    expect(badHistoryRes.status).toBe(400);
    expect(badHistoryRes.body.success).toBe(false);
  });

  test('9. Pinecone failures are handled gracefully with HTTP 503', async () => {
    getOpenAIClient.mockReturnValue({
      embeddings: {
        create: jest.fn().mockResolvedValue({ data: [{ embedding: sampleVector }] }),
      },
    });

    getPineconeIndex.mockReturnValue({
      query: jest.fn().mockRejectedValue(new Error('Pinecone network error')),
    });

    const res = await request(app).post('/api/ai/ask').send({
      question: 'How do I check seat availability?',
      userId: 'USER001',
    });

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/vector|unavailable/i);
    expect(res.body.stack).toBeUndefined();
  });

  test('10. OpenAI API failures are handled gracefully with HTTP 503', async () => {
    getOpenAIClient.mockReturnValue({
      embeddings: {
        create: jest.fn().mockRejectedValue(new Error('OpenAI 429 upstream failure')),
      },
    });

    const res = await request(app).post('/api/ai/ask').send({
      question: 'My payment was deducted without ticket generation',
      userId: 'USER001',
    });

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/unavailable/i);
    expect(res.body.stack).toBeUndefined();
  });

  test('11. Redis caches AI responses (Redis Cached) and clears via /api/cache/clear (Redis Cleared)', async () => {
    const mockRedis = createMockRedisClient();
    setRedisClientForTesting(mockRedis, true);

    const embedMock = jest.fn().mockResolvedValue({ data: [{ embedding: sampleVector }] });
    const chatMock = jest.fn().mockResolvedValue({
      choices: [{ message: { content: 'Luggage limit is 15 kg cabin and 20 kg check-in.' } }],
    });
    const queryMock = jest.fn().mockResolvedValue({ matches: mockPineconeBusMatches });

    getOpenAIClient.mockReturnValue({
      embeddings: { create: embedMock },
      chat: { completions: { create: chatMock } },
    });
    getPineconeIndex.mockReturnValue({ query: queryMock });

    try {
      // First request: cache miss -> stored in Redis
      const first = await request(app).post('/api/ai/ask').send({
        question: 'How much luggage can I carry?',
        userId: 'USER001',
      });
      expect(first.status).toBe(200);
      expect(first.headers['x-cache']).toBe('MISS');
      expect(first.body.cacheHit).toBe(false);
      expect(first.body.cacheStatus).toBe('Fresh (Cached in Redis)');
      expect(chatMock).toHaveBeenCalledTimes(1);

      // Second request: Redis cache hit -> skips OpenAI/Pinecone
      const second = await request(app).post('/api/ai/ask').send({
        question: 'How much luggage can I carry?',
        userId: 'USER001',
      });
      expect(second.status).toBe(200);
      expect(second.headers['x-cache']).toBe('HIT');
      expect(second.body.cacheHit).toBe(true);
      expect(second.body.cacheStatus).toBe('Redis Cached');
      expect(chatMock).toHaveBeenCalledTimes(1);

      // Check cache status
      const statusRes = await request(app).get('/api/cache/status');
      expect(statusRes.status).toBe(200);
      expect(statusRes.body.connected).toBe(true);
      expect(statusRes.body.status).toBe('Redis Cached');
      expect(statusRes.body.aiCacheKeys).toBe(1);

      // Clear Redis cache
      const clearRes = await request(app).post('/api/cache/clear').send({ scope: 'all' });
      expect(clearRes.status).toBe(200);
      expect(clearRes.body.cleared).toBe(true);
      expect(clearRes.body.status).toBe('Redis Cleared');
      expect(clearRes.body.clearedKeys).toBeGreaterThanOrEqual(1);

      // Next request after clearing cache is a cache miss again
      const third = await request(app).post('/api/ai/ask').send({
        question: 'How much luggage can I carry?',
        userId: 'USER001',
      });
      expect(third.status).toBe(200);
      expect(third.headers['x-cache']).toBe('MISS');
      expect(chatMock).toHaveBeenCalledTimes(2);
    } finally {
      setRedisClientForTesting(null, false);
    }
  });

  test('12. RAG refuses out-of-scope queries not present in uploaded data without calling LLM or citing false sources', async () => {
    const embedMock = jest.fn().mockResolvedValue({ data: [{ embedding: sampleVector }] });
    const chatMock = jest.fn();

    getOpenAIClient.mockReturnValue({
      embeddings: { create: embedMock },
      chat: { completions: { create: chatMock } },
    });

    // Low similarity score (< 0.60) such as general trivia
    getPineconeIndex.mockReturnValue({
      query: jest.fn().mockResolvedValue({
        matches: [
          {
            id: 'bus-faq-011',
            score: 0.45,
            metadata: {
              id: 'bus-faq-011',
              faqId: 'bus-faq-011',
              category: 'AC and Non-AC buses',
              question: 'AC vs Non-AC',
              text: 'AC buses offer climate control.',
              active: true,
            },
          },
        ],
      }),
    });

    const lowScoreRes = await request(app).post('/api/ai/ask').send({
      question: 'What is the capital of France?',
      userId: 'USER001',
    });

    expect(lowScoreRes.status).toBe(200);
    expect(chatMock).not.toHaveBeenCalled();
    expect(lowScoreRes.body.sources).toEqual([]);
    expect(lowScoreRes.body.confidence).toBe(0);
    expect(lowScoreRes.body.recommendTicket).toBe(true);
    expect(lowScoreRes.body.groundedOnly).toBe(true);
    expect(lowScoreRes.body.answer.toLowerCase()).toContain('uploaded');
  });
});
