process.env.NODE_ENV = 'test';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/User');
const { hashPassword } = require('../utils/password');
const { signAuthToken } = require('../utils/jwt');

const ORIGINAL_SECRET = process.env.JWT_SECRET;
const originalFindOne = User.findOne;
const originalCreate = User.create;
const originalFindById = User.findById;

beforeEach(() => {
  process.env.JWT_SECRET = 'test-auth-routes-jwt-secret';
});

afterEach(() => {
  User.findOne = originalFindOne;
  User.create = originalCreate;
  User.findById = originalFindById;

  if (ORIGINAL_SECRET === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = ORIGINAL_SECRET;
});

describe('POST /api/v1/auth/register', () => {
  it('registers a student, hashes password, issues JWT, and omits passwordHash', async () => {
    let createdPayload = null;
    User.findOne = async () => null;
    User.create = async (doc) => {
      createdPayload = doc;
      return {
        _id: new mongoose.Types.ObjectId('507f1f77bcf86cd799439011'),
        ...doc,
        createdAt: new Date('2026-12-16T00:00:00.000Z'),
        updatedAt: new Date('2026-12-16T00:00:00.000Z'),
      };
    };

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Abebe Bikila',
        email: 'Abebe@Example.COM',
        password: 'Password123',
        role: 'student',
        gradeLevel: 'Grade 11',
      });

    assert.equal(response.status, 201);
    assert.equal(response.body.success, true);
    assert.equal(typeof response.body.data.token, 'string');
    assert.equal(response.body.data.user.email, 'abebe@example.com');
    assert.equal(response.body.data.user.role, 'student');
    assert.equal(response.body.data.user.passwordHash, undefined);
    assert.notEqual(createdPayload.passwordHash, 'Password123');
    assert.match(createdPayload.passwordHash, /^\$2[aby]\$10\$/);
  });

  it('registers a teacher account successfully', async () => {
    User.findOne = async () => null;
    User.create = async (doc) => ({
      _id: new mongoose.Types.ObjectId('507f1f77bcf86cd799439012'),
      ...doc,
      createdAt: new Date('2026-12-16T00:00:00.000Z'),
      updatedAt: new Date('2026-12-16T00:00:00.000Z'),
    });

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Tigist Haile',
        email: 'tigist@example.com',
        password: 'Password123',
        role: 'teacher',
      });

    assert.equal(response.status, 201);
    assert.equal(response.body.success, true);
    assert.equal(response.body.data.user.role, 'teacher');
  });

  it('rejects missing required fields and invalid role with 400', async () => {
    const missingRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'bad-email' });

    assert.equal(missingRes.status, 400);
    assert.equal(missingRes.body.success, false);
    assert.equal(missingRes.body.error.code, 'VALIDATION_ERROR');

    const badRoleRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Admin Attempt',
        email: 'admin@example.com',
        password: 'Password123',
        role: 'admin',
      });

    assert.equal(badRoleRes.status, 400);
    assert.equal(badRoleRes.body.success, false);
    assert.equal(badRoleRes.body.error.code, 'VALIDATION_ERROR');
  });

  it('rejects duplicate email registration with 409 EMAIL_ALREADY_EXISTS', async () => {
    User.findOne = async () => ({ _id: 'existing-id', email: 'dup@example.com' });

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Duplicate User',
        email: 'dup@example.com',
        password: 'Password123',
        role: 'student',
      });

    assert.equal(response.status, 409);
    assert.equal(response.body.success, false);
    assert.equal(response.body.error.code, 'EMAIL_ALREADY_EXISTS');
  });
});

describe('POST /api/v1/auth/login', () => {
  it('authenticates valid credentials and returns JWT without passwordHash', async () => {
    const passwordHash = await hashPassword('CorrectPass123');

    User.findOne = () => ({
      select: async () => ({
        _id: new mongoose.Types.ObjectId('507f1f77bcf86cd799439011'),
        fullName: 'Abebe Bikila',
        email: 'abebe@example.com',
        passwordHash,
        role: 'student',
        gradeLevel: 'Grade 11',
        school: null,
        createdAt: new Date('2026-12-16T00:00:00.000Z'),
        updatedAt: new Date('2026-12-16T00:00:00.000Z'),
      }),
    });

    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'Abebe@Example.com',
        password: 'CorrectPass123',
      });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(typeof response.body.data.token, 'string');
    assert.equal(response.body.data.user.email, 'abebe@example.com');
    assert.equal(response.body.data.user.role, 'student');
    assert.equal(response.body.data.user.passwordHash, undefined);
  });

  it('rejects incorrect password with 401 INVALID_CREDENTIALS', async () => {
    const passwordHash = await hashPassword('CorrectPass123');

    User.findOne = () => ({
      select: async () => ({
        _id: new mongoose.Types.ObjectId('507f1f77bcf86cd799439011'),
        email: 'abebe@example.com',
        passwordHash,
        role: 'student',
      }),
    });

    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'abebe@example.com',
        password: 'WrongPassword',
      });

    assert.equal(response.status, 401);
    assert.equal(response.body.success, false);
    assert.equal(response.body.error.code, 'INVALID_CREDENTIALS');
  });

  it('rejects nonexistent email with 401 INVALID_CREDENTIALS', async () => {
    User.findOne = () => ({
      select: async () => null,
    });

    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'missing@example.com',
        password: 'Password123',
      });

    assert.equal(response.status, 401);
    assert.equal(response.body.success, false);
    assert.equal(response.body.error.code, 'INVALID_CREDENTIALS');
  });

  it('rejects missing or malformed login credentials with 400 VALIDATION_ERROR', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'invalid-email',
        password: '',
      });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(response.body.error.code, 'VALIDATION_ERROR');
  });
});

describe('GET /api/v1/auth/me', () => {
  it('returns the authenticated user profile when Bearer token is valid', async () => {
    const userId = '507f1f77bcf86cd799439011';
    const token = signAuthToken({
      id: userId,
      email: 'abebe@example.com',
      role: 'student',
    });

    User.findById = async () => ({
      _id: new mongoose.Types.ObjectId(userId),
      fullName: 'Abebe Bikila',
      email: 'abebe@example.com',
      role: 'student',
      gradeLevel: 'Grade 11',
      school: null,
      createdAt: new Date('2026-12-16T00:00:00.000Z'),
      updatedAt: new Date('2026-12-16T00:00:00.000Z'),
    });

    const response = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.data.user.id, userId);
    assert.equal(response.body.data.user.email, 'abebe@example.com');
    assert.equal(response.body.data.user.passwordHash, undefined);
  });

  it('rejects missing or invalid Bearer tokens with 401', async () => {
    const missingRes = await request(app).get('/api/v1/auth/me');
    assert.equal(missingRes.status, 401);
    assert.equal(missingRes.body.error.code, 'UNAUTHORIZED');

    const invalidRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer invalid.token.here');
    assert.equal(invalidRes.status, 401);
    assert.equal(invalidRes.body.error.code, 'INVALID_TOKEN');
  });
});
