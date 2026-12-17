const { verifyAuthToken } = require('../utils/jwt');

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
    verifyAuthToken(token);
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  extractBearerToken,
  requireAuth,
};
