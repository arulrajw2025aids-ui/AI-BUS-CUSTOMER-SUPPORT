const ApiError = require('../utils/ApiError');

/**
 * Restrict route access to specific user roles.
 * @param {...string} allowedRoles
 * @returns {import('express').RequestHandler}
 */
const authorizeRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new ApiError(
        403,
        `Access denied. Required role: ${allowedRoles.join(' or ')}.`
      )
    );
  }

  return next();
};

module.exports = {
  authorizeRoles,
};
