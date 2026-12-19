process.env.NODE_ENV = 'test';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');

const app = require('../app');
const Experiment = require('../models/Experiment');
const StudentProgress = require('../models/StudentProgress');
const experimentsData = require('../seed/experiments.data');
const { signAuthToken } = require('../utils/jwt');

const ORIGINAL_SECRET = process.env.JWT_SECRET;
const origExpFind = Experiment.find;
const origExpFindOne = Experiment.findOne;
const origExpFindById = Experiment.findById;
const origExpCreate = Experiment.create;
const origProgFind = StudentProgress.find;
const origProgFindOne = StudentProgress.findOne;
const origProgSave = StudentProgress.prototype.save;

const STUDENT_ID = '507f1f77bcf86cd799439011';
const TEACHER_ID = '507f1f77bcf86cd799439022';
const EXP_ID = '507f1f77bcf86cd799439033';

function makeQueryChain(result) {
  return {
    select() { return this; },
    populate() { return this; },
    sort() { return this; },
    lean: async () => result,
  };
}

let studentToken;
let teacherToken;

beforeEach(() => {
  process.env.JWT_SECRET = 'test-exp-progress-jwt-secret';
  studentToken = signAuthToken({ _id: STUDENT_ID, role: 'student', email: 'student@test.com' });
  teacherToken = signAuthToken({ _id: TEACHER_ID, role: 'teacher', email: 'teacher@test.com' });
});

afterEach(() => {
  Experiment.find = origExpFind;
  Experiment.findOne = origExpFindOne;
  Experiment.findById = origExpFindById;
  Experiment.create = origExpCreate;
  StudentProgress.find = origProgFind;
  StudentProgress.findOne = origProgFindOne;
  StudentProgress.prototype.save = origProgSave;

  if (ORIGINAL_SECRET === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = ORIGINAL_SECRET;
});

describe('Experiment APIs (/api/v1/experiments)', () => {
  it('requires authentication on GET /api/v1/experiments', async () => {
    const res = await request(app).get('/api/v1/experiments');
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('lists experiment summaries with totalSteps', async () => {
    Experiment.find = () =>
      makeQueryChain(
        experimentsData.map((exp, idx) => ({
          _id: `507f1f77bcf86cd79943903${idx}`,
          ...exp,
        }))
      );

    const res = await request(app)
      .get('/api/v1/experiments')
      .set('Authorization', `Bearer ${studentToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.length, 3);
    assert.equal(res.body.data[0].slug, 'ohms-law');
    assert.equal(res.body.data[0].totalSteps, 3);
  });

  it('fetches experiment by slug and omits quiz correctIndex', async () => {
    Experiment.findOne = () =>
      makeQueryChain({
        _id: EXP_ID,
        ...experimentsData[0],
      });

    const res = await request(app)
      .get('/api/v1/experiments/ohms-law')
      .set('Authorization', `Bearer ${studentToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.slug, 'ohms-law');
    assert.equal(res.body.data.quizQuestions[0].correctIndex, undefined);
    assert.ok(Array.isArray(res.body.data.quizQuestions[0].options));
  });

  it('returns 404 EXPERIMENT_NOT_FOUND for unknown slug', async () => {
    Experiment.findOne = () => makeQueryChain(null);

    const res = await request(app)
      .get('/api/v1/experiments/unknown-lab')
      .set('Authorization', `Bearer ${studentToken}`);

    assert.equal(res.status, 404);
    assert.equal(res.body.error.code, 'EXPERIMENT_NOT_FOUND');
  });

  it('restricts POST /api/v1/experiments to teacher role', async () => {
    const studentRes = await request(app)
      .post('/api/v1/experiments')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ slug: 'new-lab', title: 'New Lab', description: 'Desc' });

    assert.equal(studentRes.status, 403);

    Experiment.findOne = () => makeQueryChain(null);
    Experiment.create = async (doc) => ({
      toObject: () => ({ _id: EXP_ID, ...doc }),
    });

    const teacherRes = await request(app)
      .post('/api/v1/experiments')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ slug: 'new-lab', title: 'New Lab', description: 'Desc' });

    assert.equal(teacherRes.status, 201);
    assert.equal(teacherRes.body.data.slug, 'new-lab');
  });
});

describe('Student Progress APIs (/api/v1/progress)', () => {
  it('rejects teacher access to student progress endpoints', async () => {
    const res = await request(app)
      .get('/api/v1/progress/me')
      .set('Authorization', `Bearer ${teacherToken}`);

    assert.equal(res.status, 403);
  });

  it('returns 400 INVALID_EXPERIMENT_ID for malformed experimentId', async () => {
    const res = await request(app)
      .get('/api/v1/progress/not-an-object-id')
      .set('Authorization', `Bearer ${studentToken}`);

    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'INVALID_EXPERIMENT_ID');
  });

  it('returns default not_started progress on first launch', async () => {
    Experiment.findById = () => makeQueryChain({ _id: EXP_ID, ...experimentsData[0] });
    StudentProgress.findOne = () => makeQueryChain(null);

    const res = await request(app)
      .get(`/api/v1/progress/${EXP_ID}`)
      .set('Authorization', `Bearer ${studentToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'not_started');
    assert.equal(res.body.data.currentStep, 1);
    assert.deepEqual(res.body.data.completedSteps, []);
  });

  it('idempotently records step completion and advances currentStep', async () => {
    Experiment.findById = () => makeQueryChain({ _id: EXP_ID, ...experimentsData[0] });

    const progressDoc = new StudentProgress({
      studentId: new mongoose.Types.ObjectId(STUDENT_ID),
      experimentId: new mongoose.Types.ObjectId(EXP_ID),
      status: 'not_started',
      currentStep: 1,
      completedSteps: [],
    });

    StudentProgress.findOne = async () => progressDoc;
    StudentProgress.prototype.save = async function () {
      return this;
    };

    const res1 = await request(app)
      .post(`/api/v1/progress/${EXP_ID}/step`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ stepNumber: 1, timeDeltaSeconds: 30, hintsUsedDelta: 1 });

    assert.equal(res1.status, 200);
    assert.equal(res1.body.data.status, 'in_progress');
    assert.deepEqual(res1.body.data.completedSteps, [1]);
    assert.equal(res1.body.data.currentStep, 2);
    assert.equal(res1.body.data.timeSpentSeconds, 30);
    assert.equal(res1.body.data.hintsUsed, 1);

    // Retry same stepNumber -> should not duplicate in completedSteps
    const res2 = await request(app)
      .post(`/api/v1/progress/${EXP_ID}/step`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ stepNumber: 1, timeDeltaSeconds: 0, hintsUsedDelta: 0 });

    assert.equal(res2.status, 200);
    assert.deepEqual(res2.body.data.completedSteps, [1]);
  });

  it('logs a safety mistake event', async () => {
    Experiment.findById = () => makeQueryChain({ _id: EXP_ID, ...experimentsData[0] });

    const progressDoc = new StudentProgress({
      studentId: new mongoose.Types.ObjectId(STUDENT_ID),
      experimentId: new mongoose.Types.ObjectId(EXP_ID),
    });

    StudentProgress.findOne = async () => progressDoc;
    StudentProgress.prototype.save = async function () {
      return this;
    };

    const res = await request(app)
      .post(`/api/v1/progress/${EXP_ID}/mistake`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        stepNumber: 1,
        code: 'SHORT_CIRCUIT',
        message: 'Direct wire across battery terminals.',
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'in_progress');
    assert.equal(res.body.data.mistakes.length, 1);
    assert.equal(res.body.data.mistakes[0].code, 'SHORT_CIRCUIT');
  });

  it('scores quiz answers server-side and marks experiment completed', async () => {
    Experiment.findById = () => makeQueryChain({ _id: EXP_ID, ...experimentsData[0] });

    const progressDoc = new StudentProgress({
      studentId: new mongoose.Types.ObjectId(STUDENT_ID),
      experimentId: new mongoose.Types.ObjectId(EXP_ID),
      status: 'in_progress',
      currentStep: 3,
      completedSteps: [1, 2, 3],
      hintsUsed: 1,
      mistakes: [{ stepNumber: 1, code: 'SHORT_CIRCUIT', message: 'Short' }],
    });

    StudentProgress.findOne = async () => progressDoc;
    StudentProgress.prototype.save = async function () {
      return this;
    };

    // Ohms Law quiz correct indices are [1, 1, 1] -> pass 2 right, 1 wrong
    const res = await request(app)
      .post(`/api/v1/progress/${EXP_ID}/complete`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ answers: [1, 1, 0], timeDeltaSeconds: 45 });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.progress.status, 'completed');
    assert.equal(res.body.data.summary.correctCount, 2);
    assert.equal(res.body.data.summary.totalQuestions, 3);
    assert.equal(res.body.data.summary.quizScore, 67);
    assert.equal(res.body.data.summary.labScore, 92); // 100 - 5 (1 mistake) - 3 (1 hint)
    assert.equal(res.body.data.summary.totalScore, 80); // round(92*0.5 + 67*0.5)
  });
});
