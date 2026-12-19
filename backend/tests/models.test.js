const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const Experiment = require('../models/Experiment');
const StudentProgress = require('../models/StudentProgress');
const experimentsData = require('../seed/experiments.data');

test('all 3 seed experiments pass Experiment schema validation', () => {
  assert.equal(experimentsData.length, 3);
  const slugs = experimentsData.map((exp) => exp.slug);
  assert.deepEqual(slugs, ['ohms-law', 'simple-pendulum', 'hookes-law']);

  for (const data of experimentsData) {
    const doc = new Experiment(data);
    const err = doc.validateSync();
    assert.equal(err, undefined, `Validation failed for ${data.slug}: ${err?.message}`);
    assert.ok(doc.steps.length >= 3, `${data.slug} should have at least 3 steps`);
    assert.ok(doc.quizQuestions.length >= 3, `${data.slug} should have at least 3 quiz questions`);
  }
});

test('Experiment schema rejects out-of-range quiz correctIndex', () => {
  const invalidExp = new Experiment({
    slug: 'invalid-quiz',
    title: 'Invalid Quiz',
    description: 'Test invalid quiz index',
    quizQuestions: [
      {
        question: 'Sample?',
        options: ['A', 'B'],
        correctIndex: 5,
      },
    ],
  });

  const err = invalidExp.validateSync();
  assert.ok(err, 'Expected validation error for out-of-range correctIndex');
  assert.ok(err.errors['quizQuestions.0.correctIndex']);
});

test('StudentProgress schema applies defaults and enforces constraints', () => {
  const studentId = new mongoose.Types.ObjectId();
  const experimentId = new mongoose.Types.ObjectId();

  const progress = new StudentProgress({ studentId, experimentId });
  assert.equal(progress.validateSync(), undefined);
  assert.equal(progress.status, 'not_started');
  assert.equal(progress.currentStep, 1);
  assert.equal(progress.hintsUsed, 0);
  assert.equal(progress.timeSpentSeconds, 0);

  const invalidProgress = new StudentProgress({
    studentId,
    experimentId,
    status: 'invalid_status',
    quizScore: 150,
    timeSpentSeconds: -5,
  });

  const err = invalidProgress.validateSync();
  assert.ok(err);
  assert.ok(err.errors.status);
  assert.ok(err.errors.quizScore);
  assert.ok(err.errors.timeSpentSeconds);
});

test('StudentProgress defines unique compound index on studentId and experimentId', () => {
  const indexes = StudentProgress.schema.indexes();
  const compoundIndex = indexes.find(
    ([fields, options]) =>
      fields.studentId === 1 && fields.experimentId === 1 && options?.unique === true
  );
  assert.ok(compoundIndex, 'Expected unique compound index on { studentId: 1, experimentId: 1 }');
});
