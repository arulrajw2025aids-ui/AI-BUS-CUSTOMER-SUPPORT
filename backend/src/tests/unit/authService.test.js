const { connectTestDB, clearTestDB, closeTestDB } = require('../testDbHelper');
const authService = require('../../services/authService');
const User = require('../../models/User');

describe('Unit: authService', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  test('registers a new customer with hashed password and returns JWT', async () => {
    const result = await authService.registerCustomer({
      name: 'Meera Passenger',
      email: 'meera@example.com',
      password: 'Password@123',
      phone: '9876543210',
    });

    expect(result.token).toBeTruthy();
    expect(result.user.email).toBe('meera@example.com');
    expect(result.user.role).toBe('customer');
    expect(result.user.password).toBeUndefined();

    const dbUser = await User.findOne({ email: 'meera@example.com' }).select('+password');
    expect(dbUser.password).not.toBe('Password@123');
  });

  test('rejects duplicate email registration', async () => {
    await authService.registerCustomer({
      name: 'First User',
      email: 'dup@example.com',
      password: 'Password@123',
    });

    await expect(
      authService.registerCustomer({
        name: 'Second User',
        email: 'dup@example.com',
        password: 'Password@123',
      })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  test('rejects invalid login credentials', async () => {
    await authService.registerCustomer({
      name: 'Valid User',
      email: 'valid@example.com',
      password: 'Password@123',
    });

    await expect(
      authService.loginUser({
        email: 'valid@example.com',
        password: 'WrongPassword',
      })
    ).rejects.toMatchObject({ statusCode: 401 });
  });
});
