const jwt = require('jsonwebtoken');
const { getEnv } = require('../config/env');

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

module.exports = {
  DEFAULT_JWT_EXPIRES_IN,
  signAuthToken,
};
