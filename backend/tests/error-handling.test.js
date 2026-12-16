process.env.NODE_ENV = 'test';

const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');
const app = require('../app');
const notFoundHandler = require('../middleware/not-found');
const errorHandler = require('../middleware/error-handler');
const { AppError } = require('../middleware/error-handler');

const originalNodeEnv = process.env.NODE_ENV;

afterEach(() => {
  process.env.NODE_ENV = originalNodeEnv;
});

describe('Not-found & centralized error handling', () => {
  it('returns standardized 404 JSON for unknown /api/v1 routes', async () => {
    const response = await request(app).get('/api/v1/does-not-exist');

    assert.equal(response.status, 404);
    assert.equal(response.body.success, false);
    assert.equal(response.body.error.code, 'NOT_FOUND');
    assert.match(response.body.error.message, /GET \/api\/v1\/does-not-exist/);
  });

  it('returns standardized 400 INVALID_JSON for malformed JSON bodies', async () => {
    const response = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{"invalidJson": ');

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(response.body.error.code, 'INVALID_JSON');
  });

  it('formats operational AppError instances using standard error contract', async () => {
    const testApp = express();
    testApp.get('/fail-operational', (_req, _res, next) => {
      next(new AppError('Invalid experiment parameter', 422, 'VALIDATION_ERROR'));
    });
    testApp.use(notFoundHandler);
    testApp.use(errorHandler);

    const response = await request(testApp).get('/fail-operational');

    assert.equal(response.status, 422);
    assert.deepEqual(response.body, {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid experiment parameter',
      },
    });
  });

  it('hides internal error details in production for unexpected errors', async () => {
    process.env.NODE_ENV = 'production';

    const testApp = express();
    testApp.get('/fail-unexpected', () => {
      throw new Error('Sensitive database internal failure');
    });
    testApp.use(notFoundHandler);
    testApp.use(errorHandler);

    const response = await request(testApp).get('/fail-unexpected');

    assert.equal(response.status, 500);
    assert.equal(response.body.success, false);
    assert.equal(response.body.error.code, 'INTERNAL_SERVER_ERROR');
    assert.equal(response.body.error.message, 'An unexpected internal server error occurred.');
    assert.equal(response.body.error.stack, undefined);
  });
});
