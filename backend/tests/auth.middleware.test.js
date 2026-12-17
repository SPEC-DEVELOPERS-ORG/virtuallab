process.env.NODE_ENV = 'test';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const { extractBearerToken, requireAuth } = require('../middleware/auth.middleware');
const { signAuthToken } = require('../utils/jwt');
const errorHandler = require('../middleware/error-handler');

const ORIGINAL_SECRET = process.env.JWT_SECRET;

function buildProtectedTestApp() {
  const app = express();
  app.get('/protected', requireAuth, (req, res) => {
    res.status(200).json({ success: true, data: { user: req.user } });
  });
  app.use(errorHandler);
  return app;
}

beforeEach(() => {
  process.env.JWT_SECRET = 'test-auth-middleware-secret';
});

afterEach(() => {
  if (ORIGINAL_SECRET === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = ORIGINAL_SECRET;
});

describe('requireAuth middleware', () => {
  it('extracts Bearer tokens case-insensitively and ignores non-Bearer headers', () => {
    assert.equal(extractBearerToken({ headers: { authorization: 'Bearer abc.def.ghi' } }), 'abc.def.ghi');
    assert.equal(extractBearerToken({ headers: { authorization: 'bearer token123' } }), 'token123');
    assert.equal(extractBearerToken({ headers: { authorization: 'Basic xyz' } }), null);
    assert.equal(extractBearerToken({ headers: {} }), null);
  });

  it('rejects requests with missing or non-Bearer Authorization header with 401', async () => {
    const app = buildProtectedTestApp();

    const missingRes = await request(app).get('/protected');
    assert.equal(missingRes.status, 401);
    assert.equal(missingRes.body.error.code, 'UNAUTHORIZED');

    const basicRes = await request(app)
      .get('/protected')
      .set('Authorization', 'Basic dXNlcjpwYXNz');
    assert.equal(basicRes.status, 401);
    assert.equal(basicRes.body.error.code, 'UNAUTHORIZED');
  });

  it('rejects invalid and expired tokens with 401', async () => {
    const app = buildProtectedTestApp();

    const invalidRes = await request(app)
      .get('/protected')
      .set('Authorization', 'Bearer invalid.jwt.token');
    assert.equal(invalidRes.status, 401);
    assert.equal(invalidRes.body.error.code, 'INVALID_TOKEN');

    const expiredToken = jwt.sign(
      { sub: 'user-1', role: 'student', email: 's@example.com' },
      process.env.JWT_SECRET,
      { expiresIn: -5 }
    );
    const expiredRes = await request(app)
      .get('/protected')
      .set('Authorization', `Bearer ${expiredToken}`);
    assert.equal(expiredRes.status, 401);
    assert.equal(expiredRes.body.error.code, 'TOKEN_EXPIRED');
  });

  it('attaches req.user and allows request when token is valid', async () => {
    const app = buildProtectedTestApp();
    const token = signAuthToken({
      id: '507f1f77bcf86cd799439011',
      role: 'student',
      email: 'student@example.com',
    });

    const response = await request(app)
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.deepEqual(response.body.data.user, {
      id: '507f1f77bcf86cd799439011',
      role: 'student',
      email: 'student@example.com',
    });
  });
});
