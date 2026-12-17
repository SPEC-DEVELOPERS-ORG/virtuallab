process.env.NODE_ENV = 'test';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const {
  DEFAULT_JWT_EXPIRES_IN,
  buildAuthPayload,
  signAuthToken,
  verifyAuthToken,
} = require('../utils/jwt');

const ORIGINAL_SECRET = process.env.JWT_SECRET;
const ORIGINAL_EXPIRES = process.env.JWT_EXPIRES_IN;

beforeEach(() => {
  process.env.JWT_SECRET = 'test-jwt-secret-key-for-unit-tests';
  delete process.env.JWT_EXPIRES_IN;
});

afterEach(() => {
  if (ORIGINAL_SECRET === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = ORIGINAL_SECRET;

  if (ORIGINAL_EXPIRES === undefined) delete process.env.JWT_EXPIRES_IN;
  else process.env.JWT_EXPIRES_IN = ORIGINAL_EXPIRES;
});

describe('JWT signing and expiration', () => {
  it('defaults token expiration to 24h', () => {
    assert.equal(DEFAULT_JWT_EXPIRES_IN, '24h');

    const token = signAuthToken({
      _id: '507f1f77bcf86cd799439011',
      email: 'student@example.com',
      role: 'student',
      passwordHash: '$2a$10$shouldNeverAppearInToken',
    });

    const decoded = jwt.decode(token);
    assert.equal(decoded.sub, '507f1f77bcf86cd799439011');
    assert.equal(decoded.role, 'student');
    assert.equal(decoded.email, 'student@example.com');
    assert.equal(decoded.passwordHash, undefined);
    assert.equal(decoded.exp - decoded.iat, 86400);
  });

  it('builds a minimal payload without passwordHash', () => {
    const payload = buildAuthPayload({
      id: 'user-123',
      email: 'teacher@example.com',
      role: 'teacher',
      passwordHash: 'secret',
    });

    assert.deepEqual(payload, {
      sub: 'user-123',
      role: 'teacher',
      email: 'teacher@example.com',
    });
  });

  it('throws when JWT_SECRET is not configured', () => {
    delete process.env.JWT_SECRET;

    assert.throws(
      () => signAuthToken({ id: '1', email: 'a@b.com', role: 'student' }),
      /JWT_SECRET is not set/
    );
  });
});

describe('JWT verification', () => {
  it('verifies a valid token and returns decoded claims', () => {
    const token = signAuthToken({
      id: '507f1f77bcf86cd799439011',
      email: 'student@example.com',
      role: 'student',
    });

    const claims = verifyAuthToken(token);
    assert.equal(claims.sub, '507f1f77bcf86cd799439011');
    assert.equal(claims.role, 'student');
    assert.equal(claims.email, 'student@example.com');
  });

  it('rejects missing, malformed, and invalid-signature tokens with 401', () => {
    assert.throws(() => verifyAuthToken(''), (err) => err.statusCode === 401 && err.code === 'UNAUTHORIZED');
    assert.throws(() => verifyAuthToken('not.a.jwt'), (err) => err.statusCode === 401 && err.code === 'INVALID_TOKEN');

    const signedWithOtherSecret = jwt.sign({ sub: '1' }, 'wrong-secret', { expiresIn: '1h' });
    assert.throws(
      () => verifyAuthToken(signedWithOtherSecret),
      (err) => err.statusCode === 401 && err.code === 'INVALID_TOKEN'
    );
  });

  it('rejects expired tokens with 401 TOKEN_EXPIRED', () => {
    const expiredToken = jwt.sign(
      { sub: '1', role: 'student', email: 's@example.com' },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );

    assert.throws(
      () => verifyAuthToken(expiredToken),
      (err) => err.statusCode === 401 && err.code === 'TOKEN_EXPIRED'
    );
  });
});
