const { verifyAuthToken } = require('../utils/jwt');
const { USER_ROLES } = require('../models/User');
const { AppError } = require('./error-handler');

/**
 * Extracts a Bearer token from the Authorization header.
 * Returns null if the header is missing or does not use the Bearer scheme.
 * @param {import('express').Request} req
 * @returns {string | null}
 */
function extractBearerToken(req) {
  const authHeader = req?.headers?.authorization;
  if (typeof authHeader !== 'string') {
    return null;
  }

  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer' || !parts[1]) {
    return null;
  }

  return parts[1];
}

/**
 * Verifies the Bearer JWT on incoming requests and continues on success.
 */
function requireAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError('Authentication token is required.', 401, 'UNAUTHORIZED');
    }

    const claims = verifyAuthToken(token);
    if (!claims?.sub || !claims?.role) {
      throw new AppError('Invalid authentication token.', 401, 'INVALID_TOKEN');
    }

    req.user = {
      id: String(claims.sub),
      role: claims.role,
      email: claims.email || null,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

/**
 * Middleware factory enforcing role-based access control.
 * Must run after requireAuth.
 * @param {...string} allowedRoles
 * @returns {import('express').RequestHandler}
 */
function requireRole(...allowedRoles) {
  const roles = allowedRoles.flat();
  if (roles.length === 0 || roles.some((role) => !USER_ROLES.includes(role))) {
    throw new Error(`requireRole only accepts valid user roles: ${USER_ROLES.join(', ')}.`);
  }

  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication is required.', 401, 'UNAUTHORIZED'));
    }

    if (!USER_ROLES.includes(req.user.role) || !roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to access this resource.', 403, 'FORBIDDEN'));
    }

    return next();
  };
}

module.exports = {
  extractBearerToken,
  requireAuth,
  requireRole,
};
