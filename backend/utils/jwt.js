const jwt = require('jsonwebtoken');
const { getEnv } = require('../config/env');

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
 * Signs a JSON Web Token using the configured secret.
 * @param {object} payload
 * @param {import('jsonwebtoken').SignOptions} [options]
 * @returns {string}
 */
function signAuthToken(payload, options = {}) {
  const secret = getJwtSecret();
  return jwt.sign(payload, secret, options);
}

module.exports = {
  signAuthToken,
};
