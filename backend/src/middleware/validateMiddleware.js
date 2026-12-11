const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Validate request fields collected by express-validator rules.
 */
const validate = (req, _res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg,
    }));
    return next(new ApiError(400, formatted[0]?.message || 'Validation failed', formatted));
  }
  return next();
};

module.exports = validate;
