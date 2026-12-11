const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/authService');

const getUsers = asyncHandler(async (req, res) => {
  const result = await authService.listUsers(req.query);
  res.status(200).json({
    success: true,
    ...result,
  });
});

const createUser = asyncHandler(async (req, res) => {
  const user = await authService.createUserByAdmin(req.body);
  res.status(201).json({
    success: true,
    message: `${user.role} account created successfully`,
    user,
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await authService.updateUserByAdmin(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'User updated successfully',
    user,
  });
});

const getAgents = asyncHandler(async (_req, res) => {
  const agents = await authService.listActiveAgents();
  res.status(200).json({
    success: true,
    agents,
  });
});

module.exports = {
  getUsers,
  createUser,
  updateUser,
  getAgents,
};
