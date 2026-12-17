const jwt = require('jsonwebtoken');
const { getEnv } = require('../config/env');
const { AppError } = require('../middleware/error-handler');

const DEFAULT_JWT_EXPIRES_IN = '24h';

/**
 * Retrieves the configured JWT signing secret or throws if missing.
 * @returns {string}
 */
function getJwtSecret() {
  const { jwtSecret } = getEnv();
  if (!jwtSecret) {
    throw new Error('JWT configuration error: JWT_SECRET is not set.');
  }
  return jwtSecret;
}

/**
 * Builds a minimal, safe authentication JWT payload without sensitive fields.
 * @param {{ _id?: unknown, id?: string, sub?: string, role: string, email: string }} user
 * @returns {{ sub: string, role: string, email: string }}
 */
function buildAuthPayload(user) {
  const subject = user?.sub || (user?._id ? String(user._id) : user?.id);
  if (!subject || !user?.role || !user?.email) {
    throw new Error('Cannot build JWT payload: user id, role, and email are required.');
  }

  return {
    sub: String(subject),
    role: user.role,
    email: user.email,
  };
}

/**
 * Signs a JSON Web Token using the configured secret and 24-hour default expiration.
 * @param {{ _id?: unknown, id?: string, sub?: string, role: string, email: string }} user
 * @param {import('jsonwebtoken').SignOptions} [options]
 * @returns {string}
 */
function signAuthToken(user, options = {}) {
  const secret = getJwtSecret();
  const { jwtExpiresIn } = getEnv();
  const payload = buildAuthPayload(user);

  return jwt.sign(payload, secret, {
    expiresIn: jwtExpiresIn || DEFAULT_JWT_EXPIRES_IN,
    ...options,
  });
}

/**
 * Verifies a JWT and returns its decoded payload.
 * Throws a 401 AppError for missing, expired, or invalid tokens.
 * @param {string} token
 * @returns {import('jsonwebtoken').JwtPayload}
 */
function verifyAuthToken(token) {
  if (typeof token !== 'string' || token.trim() === '') {
    throw new AppError('Authentication token is required.', 401, 'UNAUTHORIZED');
  }

  const secret = getJwtSecret();

  try {
    return jwt.verify(token, secret);
  } catch (error) {
    if (error && error.name === 'TokenExpiredError') {
      throw new AppError('Authentication token has expired.', 401, 'TOKEN_EXPIRED');
    }
    throw new AppError('Invalid authentication token.', 401, 'INVALID_TOKEN');
  }
}

module.exports = {
  DEFAULT_JWT_EXPIRES_IN,
  buildAuthPayload,
  signAuthToken,
  verifyAuthToken,
};
