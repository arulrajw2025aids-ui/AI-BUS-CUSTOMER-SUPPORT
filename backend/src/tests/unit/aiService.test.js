const { connectTestDB, clearTestDB, closeTestDB } = require('../testDbHelper');
const { sampleVector, samplePineconeMatches } = require('../mocks/aiMock');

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
const aiService = require('../../services/aiService');
const User = require('../../models/User');
const Booking = require('../../models/Booking');

describe('Unit: aiService RAG pipeline', () => {
  let customer;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    customer = await User.create({
      name: 'AI Test Passenger',
      email: 'aitest@example.com',
      password: 'Password@123',
      role: 'customer',
    });
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  test('returns grounded RAG answer with FAQ source references', async () => {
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
                    'Approved refunds are initiated upon cancellation and reflect within 5 to 7 business days.',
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

    const result = await aiService.askQuestion(customer, {
      question: 'When will I receive my refund?',
    });

    expect(result.answer).toContain('5 to 7 business days');
    expect(result.sources).toHaveLength(2);
    expect(result.sources[0].question).toBe('When will I receive my refund?');
  });

  test('admits knowledge gap and recommends support ticket when no FAQ matches', async () => {
    getOpenAIClient.mockReturnValue({
      embeddings: {
        create: jest.fn().mockResolvedValue({ data: [{ embedding: sampleVector }] }),
      },
    });

    getPineconeIndex.mockReturnValue({
      query: jest.fn().mockResolvedValue({ matches: [] }),
    });

    const result = await aiService.askQuestion(customer, {
      question: 'Can I bring a pet parrot on an international charter?',
    });

    expect(result.sources).toEqual([]);
    expect(result.recommendTicket).toBe(true);
    expect(result.answer.toLowerCase()).toContain('support ticket');
  });

  test('includes authenticated booking context when valid bookingId is supplied', async () => {
    await Booking.create({
      bookingId: 'BUS-2026-DEMO99',
      customer: customer._id,
      busOperator: 'BlueLine Express',
      source: 'Chennai',
      destination: 'Bengaluru',
      journeyDate: new Date(),
      seatNumbers: ['L4'],
      totalAmount: 900,
      bookingStatus: 'Cancelled',
      paymentStatus: 'Refund Initiated',
      isDemoData: true,
    });

    const createChatMock = jest.fn().mockResolvedValue({
      choices: [{ message: { content: 'Your demo booking BUS-2026-DEMO99 shows Refund Initiated.' } }],
    });

    getOpenAIClient.mockReturnValue({
      embeddings: {
        create: jest.fn().mockResolvedValue({ data: [{ embedding: sampleVector }] }),
      },
      chat: { completions: { create: createChatMock } },
    });

    getPineconeIndex.mockReturnValue({
      query: jest.fn().mockResolvedValue({ matches: samplePineconeMatches }),
    });

    const result = await aiService.askQuestion(customer, {
      question: 'What is the refund policy for my cancelled booking?',
      bookingId: 'BUS-2026-DEMO99',
    });

    expect(result.bookingContext).toMatchObject({
      bookingId: 'BUS-2026-DEMO99',
      paymentStatus: 'Refund Initiated',
      isDemoData: true,
    });
    const sentPrompt = createChatMock.mock.calls[0][0].messages.slice(-1)[0].content;
    expect(sentPrompt).toContain('BUS-2026-DEMO99');
  });

  test('handles embedding API failure, Pinecone unavailability, and LLM unavailability gracefully', async () => {
    // 1. Embedding failure
    getOpenAIClient.mockReturnValue({
      embeddings: { create: jest.fn().mockRejectedValue(new Error('OpenAI 500')) },
    });
    await expect(
      aiService.askQuestion(customer, { question: 'How to cancel?' })
    ).rejects.toMatchObject({ statusCode: 503 });

    // 2. Pinecone unavailable
    getOpenAIClient.mockReturnValue({
      embeddings: { create: jest.fn().mockResolvedValue({ data: [{ embedding: sampleVector }] }) },
    });
    getPineconeIndex.mockReturnValue({
      query: jest.fn().mockRejectedValue(new Error('Pinecone down')),
    });
    await expect(
      aiService.askQuestion(customer, { question: 'How to cancel?' })
    ).rejects.toMatchObject({ statusCode: 503 });

    // 3. LLM unavailable
    getPineconeIndex.mockReturnValue({
      query: jest.fn().mockResolvedValue({ matches: samplePineconeMatches }),
    });
    getOpenAIClient.mockReturnValue({
      embeddings: { create: jest.fn().mockResolvedValue({ data: [{ embedding: sampleVector }] }) },
      chat: { completions: { create: jest.fn().mockRejectedValue(new Error('LLM timeout')) } },
    });
    await expect(
      aiService.askQuestion(customer, { question: 'How to cancel?' })
    ).rejects.toMatchObject({ statusCode: 503 });
  });
});
