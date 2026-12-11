const request = require('supertest');
const { sampleVector, samplePineconeMatches, createMockRedisClient } = require('../mocks/aiMock');

jest.mock('../../config/ai', () => ({
  isOpenAIConfigured: jest.fn(() => true),
  getChatModel: jest.fn(() => 'gpt-4o-mini'),
  getEmbeddingModel: jest.fn(() => 'text-embedding-3-small'),
  getOpenAIClient: jest.fn(),
}));

jest.mock('../../config/pinecone', () => ({
  isPineconeConfigured: jest.fn(() => true),
  getPineconeIndex: jest.fn(),
}));

const { getOpenAIClient } = require('../../config/ai');
const { getPineconeIndex } = require('../../config/pinecone');
const { setRedisClientForTesting } = require('../../config/redis');
const { _clearMemoryFallback } = require('../../middleware/rateLimiter');
const app = require('../../app');
const User = require('../../models/User');
const Ticket = require('../../models/Ticket');
const { generateToken } = require('../../services/authService');
const { connectTestDB, clearTestDB, closeTestDB } = require('../testDbHelper');

describe('Integration: /api/ai (RAG, Suggest Reply, FAQ Ingest, Rate Limit)', () => {
  let customer;
  let agent;
  let admin;
  let tokenCustomer;
  let tokenAgent;
  let tokenAdmin;
  let mockRedis;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    _clearMemoryFallback();
    mockRedis = createMockRedisClient();
    setRedisClientForTesting(mockRedis, true);

    [customer, agent, admin] = await User.create([
      { name: 'AI Customer', email: 'aicust@test.com', password: 'Password@123', role: 'customer' },
      { name: 'AI Agent', email: 'aiagent@test.com', password: 'Password@123', role: 'agent' },
      { name: 'AI Admin', email: 'aiadmin@test.com', password: 'Password@123', role: 'admin' },
    ]);

    tokenCustomer = generateToken(customer);
    tokenAgent = generateToken(agent);
    tokenAdmin = generateToken(admin);
  });

  afterEach(async () => {
    setRedisClientForTesting(null, false);
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  test('POST /api/ai/ask returns grounded RAG answer and sources', async () => {
    getOpenAIClient.mockReturnValue({
      embeddings: {
        create: jest.fn().mockResolvedValue({ data: [{ embedding: sampleVector }] }),
      },
      chat: {
        completions: {
          create: jest.fn().mockResolvedValue({
            choices: [{ message: { content: 'Refunds take 5 to 7 business days after cancellation.' } }],
          }),
        },
      },
    });
    getPineconeIndex.mockReturnValue({
      query: jest.fn().mockResolvedValue({ matches: samplePineconeMatches }),
    });

    const res = await request(app)
      .post('/api/ai/ask')
      .set('Authorization', `Bearer ${tokenCustomer}`)
      .send({ question: 'When will I receive my refund?' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.answer).toContain('5 to 7 business days');
    expect(res.body.sources.length).toBeGreaterThan(0);
  });

  test('POST /api/ai/ask handles no matching FAQ gracefully', async () => {
    getOpenAIClient.mockReturnValue({
      embeddings: {
        create: jest.fn().mockResolvedValue({ data: [{ embedding: sampleVector }] }),
      },
    });
    getPineconeIndex.mockReturnValue({
      query: jest.fn().mockResolvedValue({ matches: [] }),
    });

    const res = await request(app)
      .post('/api/ai/ask')
      .set('Authorization', `Bearer ${tokenCustomer}`)
      .send({ question: 'Do you operate submarine buses?' });

    expect(res.status).toBe(200);
    expect(res.body.recommendTicket).toBe(true);
    expect(res.body.sources).toEqual([]);
  });

  test('POST /api/ai/ask handles embedding, Pinecone, and LLM failures with 503', async () => {
    // Embedding failure
    getOpenAIClient.mockReturnValue({
      embeddings: { create: jest.fn().mockRejectedValue(new Error('Embedding down')) },
    });
    const r1 = await request(app)
      .post('/api/ai/ask')
      .set('Authorization', `Bearer ${tokenCustomer}`)
      .send({ question: 'How do I cancel?' });
    expect(r1.status).toBe(503);

    // Pinecone failure
    getOpenAIClient.mockReturnValue({
      embeddings: { create: jest.fn().mockResolvedValue({ data: [{ embedding: sampleVector }] }) },
    });
    getPineconeIndex.mockReturnValue({
      query: jest.fn().mockRejectedValue(new Error('Pinecone unavailable')),
    });
    const r2 = await request(app)
      .post('/api/ai/ask')
      .set('Authorization', `Bearer ${tokenCustomer}`)
      .send({ question: 'How do I cancel?' });
    expect(r2.status).toBe(503);

    // LLM failure
    getPineconeIndex.mockReturnValue({
      query: jest.fn().mockResolvedValue({ matches: samplePineconeMatches }),
    });
    getOpenAIClient.mockReturnValue({
      embeddings: { create: jest.fn().mockResolvedValue({ data: [{ embedding: sampleVector }] }) },
      chat: { completions: { create: jest.fn().mockRejectedValue(new Error('LLM down')) } },
    });
    const r3 = await request(app)
      .post('/api/ai/ask')
      .set('Authorization', `Bearer ${tokenCustomer}`)
      .send({ question: 'How do I cancel?' });
    expect(r3.status).toBe(503);
  });

  test('POST /api/ai/ask enforces Redis rate limit of 10 requests per minute (429)', async () => {
    getOpenAIClient.mockReturnValue({
      embeddings: {
        create: jest.fn().mockResolvedValue({ data: [{ embedding: sampleVector }] }),
      },
      chat: {
        completions: {
          create: jest.fn().mockResolvedValue({
            choices: [{ message: { content: 'Cancel under My Bookings.' } }],
          }),
        },
      },
    });
    getPineconeIndex.mockReturnValue({
      query: jest.fn().mockResolvedValue({ matches: samplePineconeMatches }),
    });

    for (let i = 0; i < 10; i += 1) {
      const okRes = await request(app)
        .post('/api/ai/ask')
        .set('Authorization', `Bearer ${tokenCustomer}`)
        .send({ question: 'How can I cancel my bus ticket?' });
      expect(okRes.status).toBe(200);
    }

    const blockedRes = await request(app)
      .post('/api/ai/ask')
      .set('Authorization', `Bearer ${tokenCustomer}`)
      .send({ question: 'How can I cancel my bus ticket?' });
    expect(blockedRes.status).toBe(429);
    expect(blockedRes.body.message.toLowerCase()).toContain('limit');
  });

  test('POST /api/ai/suggest-reply/:ticketId returns AI draft for agents and blocks customers', async () => {
    const ticket = await Ticket.create({
      title: 'Refund timeline inquiry',
      description: 'Cancelled ticket yesterday, when will refund arrive?',
      category: 'Refund Status',
      customer: customer._id,
    });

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
                    'Hello, approved refunds reflect within 5 to 7 business days in your original payment method.',
                },
              },
            ],
          }),
        },
      },
    });
    getPineconeIndex.mockReturnValue({
      query: jest.fn().mockResolvedValue({ matches: samplePineconeMatches }),
    });

    const custForbidden = await request(app)
      .post(`/api/ai/suggest-reply/${ticket._id}`)
      .set('Authorization', `Bearer ${tokenCustomer}`);
    expect(custForbidden.status).toBe(403);

    const agentRes = await request(app)
      .post(`/api/ai/suggest-reply/${ticket._id}`)
      .set('Authorization', `Bearer ${tokenAgent}`);
    expect(agentRes.status).toBe(200);
    expect(agentRes.body.suggestedReply).toContain('5 to 7 business days');
  });

  test('POST /api/ai/ingest-faq allows admin to ingest and index FAQs into Pinecone & MongoDB', async () => {
    const upsertMock = jest.fn().mockResolvedValue({});
    getOpenAIClient.mockReturnValue({
      embeddings: {
        create: jest.fn().mockResolvedValue({ data: [{ embedding: sampleVector }] }),
      },
    });
    getPineconeIndex.mockReturnValue({
      upsert: upsertMock,
    });

    const res = await request(app)
      .post('/api/ai/ingest-faq')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({
        question: 'Can I carry extra luggage on AC Volvo buses?',
        answer: 'Each passenger may carry up to 15 kg cabin luggage and 20 kg check-in luggage free of charge.',
        category: 'Luggage Issues',
      });

    expect(res.status).toBe(201);
    expect(res.body.count).toBe(1);
    expect(upsertMock).toHaveBeenCalledTimes(1);
  });
});
