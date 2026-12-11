const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

/**
 * Generate a signed JWT token for a user.
 * @param {object} user
 * @returns {string}
 */
const generateToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is not configured');
  }
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );
};

/**
 * Register a new customer account (always role: customer).
 */
const registerCustomer = async ({ name, email, password, phone = '' }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({
    name,
    email: normalizedEmail,
    password,
    phone,
    role: 'customer',
  });

  const token = generateToken(user);
  return { user: user.toJSON(), token };
};

/**
 * Authenticate an existing user by email and password.
 */
const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account is deactivated. Please contact support.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = generateToken(user);
  return { user: user.toJSON(), token };
};

/**
 * Create a user (customer, agent, or admin) by an authorized administrator.
 */
const createUserByAdmin = async ({ name, email, password, phone = '', role = 'agent' }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({
    name,
    email: normalizedEmail,
    password,
    phone,
    role,
  });

  return user.toJSON();
};

/**
 * Get current user profile by ID.
 */
const getUserProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  return user.toJSON();
};

/**
 * Update current user's name or phone.
 */
const updateUserProfile = async (userId, { name, phone }) => {
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (phone !== undefined) updates.phone = phone;

  const user = await User.findByIdAndUpdate(userId, updates, {
    new: true,
    runValidators: true,
  });
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  return user.toJSON();
};

/**
 * Admin: list users with pagination and filtering.
 */
const listUsers = async ({ role, search, page = 1, limit = 20 }) => {
  const filter = {};
  if (role) filter.role = role;
  if (search) {
    const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: { $regex: safeSearch, $options: 'i' } },
      { email: { $regex: safeSearch, $options: 'i' } },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    User.countDocuments(filter),
  ]);

  return {
    users,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum) || 1,
    },
  };
};

/**
 * Admin: update a user's role or active status.
 */
const updateUserByAdmin = async (targetUserId, { role, isActive }) => {
  const updates = {};
  if (role !== undefined) updates.role = role;
  if (isActive !== undefined) updates.isActive = isActive;

  const user = await User.findByIdAndUpdate(targetUserId, updates, {
    new: true,
    runValidators: true,
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  return user.toJSON();
};

/**
 * List active support agents (for ticket assignment dropdowns).
 */
const listActiveAgents = async () => {
  return User.find({ role: 'agent', isActive: true })
    .select('name email role phone')
    .sort({ name: 1 });
};

module.exports = {
  generateToken,
  registerCustomer,
  loginUser,
  createUserByAdmin,
  getUserProfile,
  updateUserProfile,
  listUsers,
  updateUserByAdmin,
  listActiveAgents,
};
