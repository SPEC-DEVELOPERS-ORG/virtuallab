process.env.NODE_ENV = 'test';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { SALT_ROUNDS, hashPassword, comparePassword, sanitizeUser } = require('../utils/password');

describe('Password hashing utilities', () => {
  it('configures 10 salt rounds', () => {
    assert.equal(SALT_ROUNDS, 10);
  });

  it('hashes plaintext passwords and never returns plaintext', async () => {
    const plain = 'MySecureLabPass123!';
    const hash = await hashPassword(plain);

    assert.equal(typeof hash, 'string');
    assert.notEqual(hash, plain);
    assert.match(hash, /^\$2[aby]\$10\$/);
  });

  it('rejects empty or non-string passwords', async () => {
    await assert.rejects(() => hashPassword(''), /non-empty string/);
    await assert.rejects(() => hashPassword(null), /non-empty string/);
  });

  it('strips passwordHash when sanitizing user objects', () => {
    const sanitized = sanitizeUser({
      _id: '507f1f77bcf86cd799439011',
      fullName: 'Elias Merga',
      email: 'elias@example.com',
      passwordHash: '$2a$10$secret',
      role: 'teacher',
      __v: 0,
    });

    assert.equal(sanitized.id, '507f1f77bcf86cd799439011');
    assert.equal(sanitized.passwordHash, undefined);
    assert.equal(sanitized.__v, undefined);
    assert.equal(sanitized.email, 'elias@example.com');
  });

  it('returns true for matching password and false for incorrect password', async () => {
    const plain = 'PhysicsLab2026!';
    const hash = await hashPassword(plain);

    assert.equal(await comparePassword(plain, hash), true);
    assert.equal(await comparePassword('WrongPassword!', hash), false);
    assert.equal(await comparePassword('', hash), false);
    assert.equal(await comparePassword(plain, ''), false);
  });
});
