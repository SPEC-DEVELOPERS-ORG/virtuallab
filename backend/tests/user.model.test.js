process.env.NODE_ENV = 'test';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const User = require('../models/User');

describe('User Mongoose model', () => {
  it('validates a valid student user and normalizes email', () => {
    const user = new User({
      fullName: 'Abebe Bikila',
      email: '  Abebe.Student@Example.COM ',
      passwordHash: '$2a$10$hashedpasswordplaceholder',
      role: 'student',
      gradeLevel: 'Grade 11',
      school: 'Addis High School',
    });

    const err = user.validateSync();
    assert.equal(err, undefined);
    assert.equal(user.email, 'abebe.student@example.com');
    assert.equal(user.role, 'student');
  });

  it('validates a valid teacher user', () => {
    const user = new User({
      fullName: 'Tigist Haile',
      email: 'tigist.teacher@example.com',
      passwordHash: '$2a$10$hashedpasswordplaceholder',
      role: 'teacher',
    });

    const err = user.validateSync();
    assert.equal(err, undefined);
    assert.equal(user.role, 'teacher');
  });

  it('defaults role to student when omitted', () => {
    const user = new User({
      fullName: 'Dawit Tesfaye',
      email: 'dawit@example.com',
      passwordHash: '$2a$10$hashedpasswordplaceholder',
    });

    const err = user.validateSync();
    assert.equal(err, undefined);
    assert.equal(user.role, 'student');
  });

  it('rejects missing required fields', () => {
    const user = new User({});
    const err = user.validateSync();

    assert.ok(err);
    assert.ok(err.errors.fullName);
    assert.ok(err.errors.email);
    assert.ok(err.errors.passwordHash);
  });

  it('rejects invalid email addresses and unsupported roles', () => {
    const user = new User({
      fullName: 'Invalid User',
      email: 'not-an-email',
      passwordHash: '$2a$10$hashedpasswordplaceholder',
      role: 'admin',
    });

    const err = user.validateSync();
    assert.ok(err);
    assert.ok(err.errors.email);
    assert.ok(err.errors.role);
  });

  it('protects passwordHash from default selection and JSON serialization', () => {
    const passwordPath = User.schema.path('passwordHash');
    assert.equal(passwordPath.options.select, false);

    const user = new User({
      fullName: 'Safe User',
      email: 'safe@example.com',
      passwordHash: '$2a$10$secretHashValue',
      role: 'student',
    });

    const json = user.toJSON();
    assert.equal(json.passwordHash, undefined);
    assert.equal(json.__v, undefined);
    assert.equal(json.email, 'safe@example.com');
  });

  it('defines unique email index and role index without duplicates', () => {
    const emailPath = User.schema.path('email');
    assert.equal(emailPath.options.unique, true);

    const indexes = User.schema.indexes();
    const roleIndex = indexes.find(([fields]) => fields.role === 1);
    assert.ok(roleIndex);
  });
});
