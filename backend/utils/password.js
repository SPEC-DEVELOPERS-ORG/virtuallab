const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

/**
 * Hashes a plaintext password using bcryptjs with configured salt rounds.
 * @param {string} plainTextPassword
 * @returns {Promise<string>}
 */
async function hashPassword(plainTextPassword) {
  if (typeof plainTextPassword !== 'string' || plainTextPassword.length === 0) {
    throw new Error('Password must be a non-empty string.');
  }

  return bcrypt.hash(plainTextPassword, SALT_ROUNDS);
}

module.exports = {
  SALT_ROUNDS,
  hashPassword,
};
