const { connectTestDB, clearTestDB, closeTestDB } = require('../testDbHelper');
const { createMockRedisClient } = require('../mocks/aiMock');
const { setRedisClientForTesting } = require('../../config/redis');
const ticketService = require('../../services/ticketService');
const User = require('../../models/User');

describe('Unit: ticketService & Redis cache-aside', () => {
  let customerA;
  let customerB;
  let mockRedis;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    mockRedis = createMockRedisClient();
    setRedisClientForTesting(mockRedis, true);

    customerA = await User.create({
      name: 'Customer A',
      email: 'custA@example.com',
      password: 'Password@123',
      role: 'customer',
    });

    customerB = await User.create({
      name: 'Customer B',
      email: 'custB@example.com',
      password: 'Password@123',
      role: 'customer',
    });
  });

  afterEach(async () => {
    setRedisClientForTesting(null, false);
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  test('creates a ticket and caches/invalidates via Redis cache-aside', async () => {
    const created = await ticketService.createTicket(customerA, {
      title: 'Bus delayed by 2 hours at Salem',
      description: 'My overnight sleeper bus has not arrived at the boarding point.',
      category: 'Bus Delays',
      priority: 'High',
      bookingId: 'BUS-2026-101',
    });

    expect(created.ticketNumber).toMatch(/^BC-/);

    // First read -> cache miss, populates Redis
    const firstFetch = await ticketService.getTickets(customerA, {});
    expect(firstFetch.cacheHit).toBe(false);
    expect(firstFetch.tickets).toHaveLength(1);

    // Second read -> cache hit
    const secondFetch = await ticketService.getTickets(customerA, {});
    expect(secondFetch.cacheHit).toBe(true);
    expect(secondFetch.tickets).toHaveLength(1);

    // Updating ticket invalidates cache
    await ticketService.updateTicket(customerA, created._id.toString(), {
      title: 'Bus delayed by 3 hours at Salem',
    });

    const thirdFetch = await ticketService.getTickets(customerA, {});
    expect(thirdFetch.cacheHit).toBe(false);
    expect(thirdFetch.tickets[0].title).toBe('Bus delayed by 3 hours at Salem');
  });

  test('prevents one customer from reading another customer ticket', async () => {
    const created = await ticketService.createTicket(customerA, {
      title: 'Missing refund for cancelled seat',
      description: 'Ticket cancelled 48 hours ago, awaiting refund status update.',
      category: 'Refund Status',
    });

    await expect(
      ticketService.getTicketById(customerB, created._id.toString())
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  test('falls back safely to MongoDB when Redis fails', async () => {
    const failingRedis = createMockRedisClient({ failOnGet: true, failOnSet: true });
    setRedisClientForTesting(failingRedis, true);

    await ticketService.createTicket(customerA, {
      title: 'Wrong seat selected',
      description: 'Need guidance on changing upper berth seat to lower berth.',
      category: 'Seat Selection',
    });

    const res = await ticketService.getTickets(customerA, {});
    expect(res.cacheHit).toBe(false);
    expect(res.tickets).toHaveLength(1);
  });
});
