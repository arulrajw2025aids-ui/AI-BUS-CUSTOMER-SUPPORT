const request = require('supertest');
const app = require('../../app');
const User = require('../../models/User');
const { generateToken } = require('../../services/authService');
const { setRedisClientForTesting } = require('../../config/redis');
const { createMockRedisClient } = require('../mocks/aiMock');
const { connectTestDB, clearTestDB, closeTestDB } = require('../testDbHelper');

describe('Integration: /api/tickets & /api/tickets/:id/messages', () => {
  let customerA;
  let customerB;
  let agentA;
  let agentB;
  let adminUser;
  let tokenCustA;
  let tokenCustB;
  let tokenAgentA;
  let tokenAgentB;
  let tokenAdmin;
  let mockRedis;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    mockRedis = createMockRedisClient();
    setRedisClientForTesting(mockRedis, true);

    [customerA, customerB, agentA, agentB, adminUser] = await User.create([
      { name: 'Cust A', email: 'custa@test.com', password: 'Password@123', role: 'customer' },
      { name: 'Cust B', email: 'custb@test.com', password: 'Password@123', role: 'customer' },
      { name: 'Agent A', email: 'agenta@test.com', password: 'Password@123', role: 'agent' },
      { name: 'Agent B', email: 'agentb@test.com', password: 'Password@123', role: 'agent' },
      { name: 'Admin', email: 'admin@test.com', password: 'Password@123', role: 'admin' },
    ]);

    tokenCustA = generateToken(customerA);
    tokenCustB = generateToken(customerB);
    tokenAgentA = generateToken(agentA);
    tokenAgentB = generateToken(agentB);
    tokenAdmin = generateToken(adminUser);
  });

  afterEach(async () => {
    setRedisClientForTesting(null, false);
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  test('creates a valid ticket and rejects invalid ticket input', async () => {
    const badRes = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${tokenCustA}`)
      .send({
        title: 'Hi',
        description: 'short',
        category: 'Invalid Category',
      });

    expect(badRes.status).toBe(400);

    const goodRes = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${tokenCustA}`)
      .send({
        title: 'Payment deducted without ticket PNR',
        description: 'UPI payment of Rs 1450 succeeded but ticket was not generated.',
        category: 'Payment Issues',
        priority: 'High',
        bookingId: 'BUS-2026-991',
      });

    expect(goodRes.status).toBe(201);
    expect(goodRes.body.ticket.ticketNumber).toMatch(/^BC-/);
    expect(goodRes.body.ticket.status).toBe('Open');
  });

  test('retrieves ticket with Redis cache hit/miss and invalidates on status update', async () => {
    const created = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${tokenCustA}`)
      .send({
        title: 'Need boarding point change',
        description: 'Requesting boarding point update to Electronic City Toll.',
        category: 'Boarding Point Issues',
      });

    const ticketId = created.body.ticket._id;

    // First GET -> miss
    const get1 = await request(app)
      .get(`/api/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${tokenCustA}`);
    expect(get1.status).toBe(200);
    expect(get1.body.cacheHit).toBe(false);

    // Second GET -> cache hit
    const get2 = await request(app)
      .get(`/api/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${tokenCustA}`);
    expect(get2.status).toBe(200);
    expect(get2.body.cacheHit).toBe(true);

    // Agent updates status -> invalidates cache
    const patchRes = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${tokenAgentA}`)
      .send({ status: 'Resolved' });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.ticket.status).toBe('Resolved');

    const get3 = await request(app)
      .get(`/api/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${tokenCustA}`);
    expect(get3.status).toBe(200);
    expect(get3.body.cacheHit).toBe(false);
    expect(get3.body.ticket.status).toBe('Resolved');
  });

  test('blocks customer from accessing another customer ticket', async () => {
    const created = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${tokenCustA}`)
      .send({
        title: 'Lost baggage inquiry',
        description: 'Left a backpack in the overhead rack on Chennai route.',
        category: 'Luggage Issues',
      });

    const forbiddenRes = await request(app)
      .get(`/api/tickets/${created.body.ticket._id}`)
      .set('Authorization', `Bearer ${tokenCustB}`);

    expect(forbiddenRes.status).toBe(403);
  });

  test('enforces role and assignment restrictions for unauthorized agent operations', async () => {
    const created = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${tokenCustA}`)
      .send({
        title: 'Seat change request',
        description: 'Booked seat U5 instead of L5 by mistake.',
        category: 'Seat Selection',
      });

    const ticketId = created.body.ticket._id;

    // Customer cannot update status
    const custStatus = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${tokenCustA}`)
      .send({ status: 'Closed' });
    expect(custStatus.status).toBe(403);

    // Admin assigns ticket to Agent A
    const adminAssign = await request(app)
      .patch(`/api/tickets/${ticketId}/assign`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ assignedAgent: agentA._id.toString() });
    expect(adminAssign.status).toBe(200);

    // Agent B cannot update status of Agent A's ticket
    const agentBUpdate = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${tokenAgentB}`)
      .send({ status: 'Resolved' });
    expect(agentBUpdate.status).toBe(403);

    // Agent A cannot delete tickets
    const agentDelete = await request(app)
      .delete(`/api/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${tokenAgentA}`);
    expect(agentDelete.status).toBe(403);

    // Agent A cannot assign ticket to Agent B
    const agentReassign = await request(app)
      .patch(`/api/tickets/${ticketId}/assign`)
      .set('Authorization', `Bearer ${tokenAgentA}`)
      .send({ assignedAgent: agentB._id.toString() });
    expect(agentReassign.status).toBe(403);
  });

  test('supports ticket conversation messages between customer and assigned agent', async () => {
    const created = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${tokenCustA}`)
      .send({
        title: 'Ticket PDF download issue',
        description: 'Download button spins without generating e-ticket.',
        category: 'Booking Issues',
      });

    const ticketId = created.body.ticket._id;

    const msg1 = await request(app)
      .post(`/api/tickets/${ticketId}/messages`)
      .set('Authorization', `Bearer ${tokenCustA}`)
      .send({ message: 'Please resend my PDF ticket.' });
    expect(msg1.status).toBe(201);

    const msg2 = await request(app)
      .post(`/api/tickets/${ticketId}/messages`)
      .set('Authorization', `Bearer ${tokenAgentA}`)
      .send({ message: 'We have refreshed your e-ticket link.', isAISuggested: true });
    expect(msg2.status).toBe(201);
    expect(msg2.body.data.isAISuggested).toBe(true);

    const history = await request(app)
      .get(`/api/tickets/${ticketId}/messages`)
      .set('Authorization', `Bearer ${tokenCustA}`);
    expect(history.status).toBe(200);
    expect(history.body.messages).toHaveLength(2);
  });
});
