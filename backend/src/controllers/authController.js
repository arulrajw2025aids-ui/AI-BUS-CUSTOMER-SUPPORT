const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/authService');

const getCookieOptions = () => {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
};

const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;
  const { user, token } = await authService.registerCustomer({
    name,
    email,
    password,
    phone,
  });

  res.cookie('buscare_token', token, getCookieOptions());
  res.status(201).json({
    success: true,
    message: 'Registration successful',
    token,
    user,
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { user, token } = await authService.loginUser({ email, password });

  res.cookie('buscare_token', token, getCookieOptions());
  res.status(200).json({
    success: true,
    message: 'Login successful',
    token,
    user,
  });
});

const logout = asyncHandler(async (_req, res) => {
  res.clearCookie('buscare_token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  });
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getUserProfile(req.user._id);
  res.status(200).json({
    success: true,
    user,
  });
});

const updateMe = asyncHandler(async (req, res) => {
  const user = await authService.updateUserProfile(req.user._id, {
    name: req.body.name,
    phone: req.body.phone,
  });
  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    user,
  });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateMe,
};
