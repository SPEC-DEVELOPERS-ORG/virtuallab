process.env.NODE_ENV = 'test';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/User');
const { requireAuth, requireRole } = require('../middleware/auth.middleware');
const errorHandler = require('../middleware/error-handler');

const ORIGINAL_SECRET = process.env.JWT_SECRET;
const originalFindOne = User.findOne;
const originalCreate = User.create;
const originalFindById = User.findById;

function installInMemoryUserStore() {
  const users = [];

  User.findOne = (query) => {
    const match = users.find((u) => u.email === query.email) || null;
    const resultPromise = Promise.resolve(match);
    resultPromise.select = async () => match;
    return resultPromise;
  };

  User.create = async (doc) => {
    const created = {
      _id: new mongoose.Types.ObjectId(),
      ...doc,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    users.push(created);
    return created;
  };

  User.findById = async (id) => users.find((u) => String(u._id) === String(id)) || null;
}

beforeEach(() => {
  process.env.JWT_SECRET = 'integration-test-jwt-secret';
  installInMemoryUserStore();
});

afterEach(() => {
  User.findOne = originalFindOne;
  User.create = originalCreate;
  User.findById = originalFindById;

  if (ORIGINAL_SECRET === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = ORIGINAL_SECRET;
});

describe('Authentication & RBAC end-to-end workflow', () => {
  it('supports student and teacher registration, login, /auth/me, and role enforcement', async () => {
    // 1. Register student
    const studentReg = await request(app)
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Student One',
        email: 'student1@example.com',
        password: 'StudentPass123',
        role: 'student',
        gradeLevel: 'Grade 10',
      });
    assert.equal(studentReg.status, 201);
    assert.equal(studentReg.body.data.user.role, 'student');

    // 2. Register teacher
    const teacherReg = await request(app)
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Teacher One',
        email: 'teacher1@example.com',
        password: 'TeacherPass123',
        role: 'teacher',
      });
    assert.equal(teacherReg.status, 201);
    assert.equal(teacherReg.body.data.user.role, 'teacher');

    // 3. Log in with each account
    const studentLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'student1@example.com', password: 'StudentPass123' });
    assert.equal(studentLogin.status, 200);
    const studentToken = studentLogin.body.data.token;

    const teacherLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'teacher1@example.com', password: 'TeacherPass123' });
    assert.equal(teacherLogin.status, 200);
    const teacherToken = teacherLogin.body.data.token;

    // 4. Access /api/v1/auth/me with valid tokens
    const studentMe = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(studentMe.status, 200);
    assert.equal(studentMe.body.data.user.email, 'student1@example.com');
    assert.equal(studentMe.body.data.user.passwordHash, undefined);

    const teacherMe = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${teacherToken}`);
    assert.equal(teacherMe.status, 200);
    assert.equal(teacherMe.body.data.user.email, 'teacher1@example.com');

    // 5. Reject unauthenticated /auth/me
    const unauthMe = await request(app).get('/api/v1/auth/me');
    assert.equal(unauthMe.status, 401);

    // 6. Enforce role restrictions with requireAuth + requireRole
    const rbacApp = express();
    rbacApp.get('/reports', requireAuth, requireRole('teacher'), (_req, res) => {
      res.status(200).json({ success: true, data: { access: 'teacher-ok' } });
    });
    rbacApp.get('/labs', requireAuth, requireRole('student'), (_req, res) => {
      res.status(200).json({ success: true, data: { access: 'student-ok' } });
    });
    rbacApp.use(errorHandler);

    const studentOnTeacherRoute = await request(rbacApp)
      .get('/reports')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(studentOnTeacherRoute.status, 403);
    assert.equal(studentOnTeacherRoute.body.error.code, 'FORBIDDEN');

    const teacherOnTeacherRoute = await request(rbacApp)
      .get('/reports')
      .set('Authorization', `Bearer ${teacherToken}`);
    assert.equal(teacherOnTeacherRoute.status, 200);

    const studentOnStudentRoute = await request(rbacApp)
      .get('/labs')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(studentOnStudentRoute.status, 200);
  });
});
