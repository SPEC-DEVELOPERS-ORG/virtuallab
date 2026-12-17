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
 * Signs a JSON Web Token using the configured secret and 24-hour default expiration.
 * @param {object} payload
 * @param {import('jsonwebtoken').SignOptions} [options]
 * @returns {string}
 */
function signAuthToken(payload, options = {}) {
  const secret = getJwtSecret();
  const { jwtExpiresIn } = getEnv();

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
  signAuthToken,
  verifyAuthToken,
};
