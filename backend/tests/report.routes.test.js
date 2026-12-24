process.env.NODE_ENV = 'test';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const app = require('../app');
const User = require('../models/User');
const Experiment = require('../models/Experiment');
const StudentProgress = require('../models/StudentProgress');
const { signAuthToken } = require('../utils/jwt');

const ORIGINAL_SECRET = process.env.JWT_SECRET;
const origUserFind = User.find;
const origExpFind = Experiment.find;
const origProgFind = StudentProgress.find;

const STUDENT_1_ID = '507f1f77bcf86cd799439011';
const STUDENT_2_ID = '507f1f77bcf86cd799439012';
const TEACHER_ID = '507f1f77bcf86cd799439022';
const EXP_OHMS_ID = '507f1f77bcf86cd799439031';
const EXP_PENDULUM_ID = '507f1f77bcf86cd799439032';

function makeQueryChain(result) {
  return {
    select() { return this; },
    sort() { return this; },
    lean: async () => result,
  };
}

let studentToken;
let teacherToken;

beforeEach(() => {
  process.env.JWT_SECRET = 'test-report-routes-jwt-secret';
  studentToken = signAuthToken({ _id: STUDENT_1_ID, role: 'student', email: 'student1@test.com' });
  teacherToken = signAuthToken({ _id: TEACHER_ID, role: 'teacher', email: 'teacher@test.com' });
});

afterEach(() => {
  User.find = origUserFind;
  Experiment.find = origExpFind;
  StudentProgress.find = origProgFind;

  if (ORIGINAL_SECRET === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = ORIGINAL_SECRET;
});

describe('Teacher Reports API (GET /api/v1/reports/students)', () => {
  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/v1/reports/students');
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('rejects student JWT tokens with 403 FORBIDDEN', async () => {
    const res = await request(app)
      .get('/api/v1/reports/students')
      .set('Authorization', `Bearer ${studentToken}`);

    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, 'FORBIDDEN');
  });

  it('returns aggregated student progress, scores, time spent, and mistakes for teachers', async () => {
    Experiment.find = () =>
      makeQueryChain([
        { _id: EXP_OHMS_ID, slug: 'ohms-law', title: "Ohm's Law Circuit Builder", steps: [{}, {}, {}] },
        { _id: EXP_PENDULUM_ID, slug: 'simple-pendulum', title: 'Simple Pendulum', steps: [{}, {}, {}] },
      ]);

    User.find = () =>
      makeQueryChain([
        { _id: STUDENT_1_ID, fullName: 'Abebe Bikila', email: 'abebe@school.edu', gradeLevel: 'Grade 11', school: 'Addis High' },
        { _id: STUDENT_2_ID, fullName: 'Chaltu Lemma', email: 'chaltu@school.edu', gradeLevel: 'Grade 12', school: 'Adama Prep' },
      ]);

    StudentProgress.find = () =>
      makeQueryChain([
        {
          studentId: STUDENT_1_ID,
          experimentId: EXP_OHMS_ID,
          status: 'completed',
          currentStep: 3,
          completedSteps: [1, 2, 3],
          labScore: 95,
          quizScore: 100,
          totalScore: 98,
          timeSpentSeconds: 240,
          hintsUsed: 0,
          mistakes: [{ stepNumber: 1, code: 'SHORT_CIRCUIT', message: 'Direct wire across battery' }],
          completedAt: '2026-12-20T10:00:00.000Z',
          updatedAt: '2026-12-20T10:00:00.000Z',
        },
        {
          studentId: STUDENT_1_ID,
          experimentId: EXP_PENDULUM_ID,
          status: 'in_progress',
          currentStep: 2,
          completedSteps: [1],
          labScore: null,
          quizScore: null,
          totalScore: null,
          timeSpentSeconds: 90,
          hintsUsed: 1,
          mistakes: [],
          completedAt: null,
          updatedAt: '2026-12-20T10:15:00.000Z',
        },
      ]);

    const res = await request(app)
      .get('/api/v1/reports/students')
      .set('Authorization', `Bearer ${teacherToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.summary.totalStudents, 2);
    assert.equal(res.body.data.summary.totalExperiments, 2);
    assert.equal(res.body.data.summary.totalCompletedLabs, 1);
    assert.equal(res.body.data.summary.averageScore, 98);

    const abebe = res.body.data.students[0];
    assert.equal(abebe.fullName, 'Abebe Bikila');
    assert.equal(abebe.completedCount, 1);
    assert.equal(abebe.inProgressCount, 1);
    assert.equal(abebe.averageScore, 98);
    assert.equal(abebe.totalTimeSpentSeconds, 330);
    assert.equal(abebe.totalMistakes, 1);
    assert.equal(abebe.experiments.length, 2);

    const chaltu = res.body.data.students[1];
    assert.equal(chaltu.fullName, 'Chaltu Lemma');
    assert.equal(chaltu.completedCount, 0);
    assert.equal(chaltu.averageScore, null);
    assert.equal(chaltu.experiments[0].status, 'not_started');
  });

  it('supports filtering by search, status, and sorting', async () => {
    Experiment.find = () =>
      makeQueryChain([
        { _id: EXP_OHMS_ID, slug: 'ohms-law', title: "Ohm's Law Circuit Builder", steps: [{}, {}, {}] },
      ]);

    User.find = () =>
      makeQueryChain([
        { _id: STUDENT_1_ID, fullName: 'Abebe Bikila', email: 'abebe@school.edu', gradeLevel: 'Grade 11', school: null },
        { _id: STUDENT_2_ID, fullName: 'Chaltu Lemma', email: 'chaltu@school.edu', gradeLevel: 'Grade 12', school: null },
      ]);

    StudentProgress.find = () =>
      makeQueryChain([
        {
          studentId: STUDENT_1_ID,
          experimentId: EXP_OHMS_ID,
          status: 'completed',
          currentStep: 3,
          completedSteps: [1, 2, 3],
          labScore: 90,
          quizScore: 80,
          totalScore: 85,
          timeSpentSeconds: 180,
          hintsUsed: 1,
          mistakes: [],
        },
      ]);

    const res = await request(app)
      .get('/api/v1/reports/students?experimentSlug=ohms-law&status=completed&search=abebe')
      .set('Authorization', `Bearer ${teacherToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.students.length, 1);
    assert.equal(res.body.data.students[0].fullName, 'Abebe Bikila');
    assert.equal(res.body.data.students[0].experiments[0].totalScore, 85);
  });

  it('returns 400 VALIDATION_ERROR for invalid query parameters and 404 for unknown experimentSlug', async () => {
    const badStatus = await request(app)
      .get('/api/v1/reports/students?status=unknown')
      .set('Authorization', `Bearer ${teacherToken}`);
    assert.equal(badStatus.status, 400);
    assert.equal(badStatus.body.error.code, 'VALIDATION_ERROR');

    const badSort = await request(app)
      .get('/api/v1/reports/students?sortBy=passwordHash')
      .set('Authorization', `Bearer ${teacherToken}`);
    assert.equal(badSort.status, 400);
    assert.equal(badSort.body.error.code, 'VALIDATION_ERROR');

    const emptySlug = await request(app)
      .get('/api/v1/reports/students?experimentSlug=')
      .set('Authorization', `Bearer ${teacherToken}`);
    assert.equal(emptySlug.status, 400);
    assert.equal(emptySlug.body.error.code, 'VALIDATION_ERROR');

    const objectExpId = await request(app)
      .get('/api/v1/reports/students?experimentId[ne]=1')
      .set('Authorization', `Bearer ${teacherToken}`);
    assert.equal(objectExpId.status, 400);
    assert.equal(objectExpId.body.error.code, 'INVALID_EXPERIMENT_ID');

    const objectStudentId = await request(app)
      .get('/api/v1/reports/students?studentId[ne]=1')
      .set('Authorization', `Bearer ${teacherToken}`);
    assert.equal(objectStudentId.status, 400);
    assert.equal(objectStudentId.body.error.code, 'INVALID_STUDENT_ID');

    Experiment.find = () => makeQueryChain([]);
    const missingExp = await request(app)
      .get('/api/v1/reports/students?experimentSlug=does-not-exist')
      .set('Authorization', `Bearer ${teacherToken}`);
    assert.equal(missingExp.status, 404);
    assert.equal(missingExp.body.error.code, 'EXPERIMENT_NOT_FOUND');
  });
});
