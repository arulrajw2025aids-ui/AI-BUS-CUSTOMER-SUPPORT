const asyncHandler = require('../utils/asyncHandler');
const cacheService = require('../services/cacheService');
const ApiError = require('../utils/ApiError');

const VALID_SCOPES = ['all', 'tickets', 'ai'];

const getStatus = asyncHandler(async (_req, res) => {
  const status = await cacheService.getCacheStatus();
  res.status(200).json({
    success: true,
    ...status,
  });
});

const clear = asyncHandler(async (req, res) => {
  if (req.user && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only administrators can clear the Redis cache.');
  }

  const scope = req.body?.scope || req.query?.scope || 'all';
  if (!VALID_SCOPES.includes(scope)) {
    throw new ApiError(400, `Invalid cache scope. Expected one of: ${VALID_SCOPES.join(', ')}`);
  }

  const result = await cacheService.clearCache(scope);
  res.status(200).json({
    success: true,
    ...result,
  });
});

module.exports = {
  getStatus,
  clear,
};
