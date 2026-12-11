const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../../app');
const User = require('../../models/User');
const { connectTestDB, clearTestDB, closeTestDB } = require('../testDbHelper');

describe('Integration: /api/auth', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  test('POST /api/auth/register creates customer and returns JWT without password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Ravi Kumar',
      email: 'ravi@buscare.ai',
      password: 'Password@123',
      phone: '9988776655',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('ravi@buscare.ai');
    expect(res.body.user.role).toBe('customer');
    expect(res.body.user.password).toBeUndefined();
  });

  test('POST /api/auth/register rejects duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Ravi Kumar',
      email: 'ravi@buscare.ai',
      password: 'Password@123',
    });

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Ravi Duplicate',
      email: 'ravi@buscare.ai',
      password: 'Password@123',
    });

    expect(dup.status).toBe(409);
    expect(dup.body.success).toBe(false);
  });

  test('POST /api/auth/login rejects invalid credentials with 401', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Ravi Kumar',
      email: 'ravi@buscare.ai',
      password: 'Password@123',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'ravi@buscare.ai',
      password: 'WrongPassword!',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('GET /api/auth/me rejects missing JWT with 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me rejects expired JWT with 401', async () => {
    const user = await User.create({
      name: 'Expired User',
      email: 'expired@buscare.ai',
      password: 'Password@123',
      role: 'customer',
    });

    const expiredToken = jwt.sign(
      { id: user._id.toString(), role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
    expect(res.body.message.toLowerCase()).toContain('expired');
  });
});
