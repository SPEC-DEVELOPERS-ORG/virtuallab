process.env.NODE_ENV = 'test';

const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const { getDatabaseStatus, connectDatabase } = require('../config/database');
const { loadEnv } = require('../config/env');

const originalReadyStateDescriptor = Object.getOwnPropertyDescriptor(
  mongoose.connection,
  'readyState'
);

function setMockReadyState(state) {
  Object.defineProperty(mongoose.connection, 'readyState', {
    value: state,
    configurable: true,
    writable: true,
  });
}

afterEach(() => {
  if (originalReadyStateDescriptor) {
    Object.defineProperty(mongoose.connection, 'readyState', originalReadyStateDescriptor);
  } else {
    delete mongoose.connection.readyState;
  }
});

describe('GET /api/v1/health', () => {
  it('returns 200 and healthy status when MongoDB is connected', async () => {
    setMockReadyState(1);

    const response = await request(app).get('/api/v1/health');

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.data.status, 'ok');
    assert.equal(typeof response.body.data.uptime, 'number');
    assert.equal(typeof response.body.data.timestamp, 'string');
    assert.deepEqual(response.body.data.database, {
      status: 'connected',
      readyState: 1,
    });
  });

  it('returns 503 SERVICE_UNAVAILABLE when MongoDB is disconnected', async () => {
    setMockReadyState(0);

    const response = await request(app).get('/api/v1/health');

    assert.equal(response.status, 503);
    assert.equal(response.body.success, false);
    assert.equal(response.body.error.code, 'SERVICE_UNAVAILABLE');
    assert.match(response.body.error.message, /disconnected/i);
  });

  it('returns 503 SERVICE_UNAVAILABLE when MongoDB is still connecting', async () => {
    setMockReadyState(2);

    const response = await request(app).get('/api/v1/health');

    assert.equal(response.status, 503);
    assert.equal(response.body.success, false);
    assert.equal(response.body.error.code, 'SERVICE_UNAVAILABLE');
    assert.match(response.body.error.message, /connecting/i);
  });
});

describe('Database & Environment helpers', () => {
  it('reports disconnected status accurately', () => {
    setMockReadyState(0);
    const status = getDatabaseStatus();

    assert.equal(status.connected, false);
    assert.equal(status.state, 'disconnected');
    assert.equal(status.readyState, 0);
  });

  it('rejects empty MONGODB_URI in connectDatabase', async () => {
    await assert.rejects(
      () => connectDatabase(''),
      /MONGODB_URI must be a non-empty string/
    );
  });

  it('validates required environment variables without leaking secrets', () => {
    const prevUri = process.env.MONGODB_URI;
    const prevSecret = process.env.JWT_SECRET;
    const prevClient = process.env.CLIENT_URL;

    delete process.env.MONGODB_URI;
    delete process.env.JWT_SECRET;
    delete process.env.CLIENT_URL;

    assert.throws(() => loadEnv(), /Missing required environment variable\(s\): MONGODB_URI, JWT_SECRET, CLIENT_URL/);

    process.env.MONGODB_URI = 'mongodb://localhost:27017/virtuallab-test';
    process.env.JWT_SECRET = 'super-secret-test-value';
    process.env.CLIENT_URL = 'http://localhost:5173';

    const config = loadEnv();
    assert.equal(config.port, 5000);
    assert.equal(config.clientUrl, 'http://localhost:5173');

    if (prevUri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = prevUri;

    if (prevSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = prevSecret;

    if (prevClient === undefined) delete process.env.CLIENT_URL;
    else process.env.CLIENT_URL = prevClient;
  });
});
