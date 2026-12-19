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

/**
 * Safely compares a plaintext password against a stored bcrypt hash.
 * @param {string} plainTextPassword
 * @param {string} passwordHash
 * @returns {Promise<boolean>}
 */
async function comparePassword(plainTextPassword, passwordHash) {
  if (
    typeof plainTextPassword !== 'string' ||
    typeof passwordHash !== 'string' ||
    plainTextPassword.length === 0 ||
    passwordHash.length === 0
  ) {
    return false;
  }

  return bcrypt.compare(plainTextPassword, passwordHash);
}

/**
 * Strips sensitive fields (passwordHash, __v) from a user document or plain object.
 * @param {object | null | undefined} user
 * @returns {object | null}
 */
function sanitizeUser(user) {
  if (!user) {
    return null;
  }

  const plain = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  delete plain.passwordHash;
  delete plain.__v;

  return {
    id: plain._id ? String(plain._id) : plain.id,
    fullName: plain.fullName,
    email: plain.email,
    role: plain.role,
    gradeLevel: plain.gradeLevel ?? null,
    school: plain.school ?? null,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
}

module.exports = {
  SALT_ROUNDS,
  hashPassword,
  comparePassword,
  sanitizeUser,
};
