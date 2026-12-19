const mongoose = require('mongoose');
const Experiment = require('../models/Experiment');
const StudentProgress = require('../models/StudentProgress');
const { AppError } = require('../middleware/error-handler');

/**
 * Validates that experimentId is a valid MongoDB ObjectId and returns the Experiment document.
 * @param {string} experimentId
 * @returns {Promise<object>}
 */
async function findExperimentOrThrow(experimentId) {
  if (!mongoose.Types.ObjectId.isValid(experimentId)) {
    throw new AppError('Invalid experimentId format.', 400, 'INVALID_EXPERIMENT_ID');
  }

  const experiment = await Experiment.findById(experimentId).lean();
  if (!experiment) {
    throw new AppError('Experiment not found.', 404, 'EXPERIMENT_NOT_FOUND');
  }

  return experiment;
}

/**
 * Finds or initializes a StudentProgress document for (studentId, experimentId).
 * @param {string} studentId
 * @param {string} experimentId
 */
async function findOrCreateProgress(studentId, experimentId) {
  let progress = await StudentProgress.findOne({ studentId, experimentId });
  if (!progress) {
    progress = new StudentProgress({
      studentId,
      experimentId,
      status: 'not_started',
      currentStep: 1,
      completedSteps: [],
      mistakes: [],
      hintsUsed: 0,
      timeSpentSeconds: 0,
    });
  }
  return progress;
}

/**
 * Returns all progress records for the authenticated student.
 * @param {string} studentId
 * @returns {Promise<Array<object>>}
 */
async function getMyProgress(studentId) {
  return StudentProgress.find({ studentId })
    .populate('experimentId', 'slug title category difficulty')
    .sort({ updatedAt: -1 })
    .lean();
}

/**
 * Returns saved progress for a specific experiment (or default not_started state).
 * @param {string} studentId
 * @param {string} experimentId
 * @returns {Promise<object>}
 */
async function getExperimentProgress(studentId, experimentId) {
  await findExperimentOrThrow(experimentId);

  const existing = await StudentProgress.findOne({ studentId, experimentId }).lean();
  if (existing) {
    return existing;
  }

  return {
    studentId,
    experimentId,
    status: 'not_started',
    currentStep: 1,
    completedSteps: [],
    mistakes: [],
    hintsUsed: 0,
    timeSpentSeconds: 0,
    quizScore: null,
    labScore: null,
    totalScore: null,
    completedAt: null,
  };
}

/**
 * Idempotently records a completed step, time delta, and hints used.
 * @param {string} studentId
 * @param {string} experimentId
 * @param {{ stepNumber: number, timeDeltaSeconds?: number, hintsUsedDelta?: number }} payload
 * @returns {Promise<object>}
 */
async function recordStepProgress(studentId, experimentId, payload) {
  const experiment = await findExperimentOrThrow(experimentId);

  const { stepNumber, timeDeltaSeconds = 0, hintsUsedDelta = 0 } = payload || {};
  const maxStep = Math.max(1, Array.isArray(experiment.steps) ? experiment.steps.length : 1);

  if (!Number.isInteger(stepNumber) || stepNumber < 1 || stepNumber > maxStep) {
    throw new AppError(`stepNumber must be an integer between 1 and ${maxStep}.`, 400, 'VALIDATION_ERROR');
  }
  if (typeof timeDeltaSeconds !== 'number' || timeDeltaSeconds < 0) {
    throw new AppError('timeDeltaSeconds must be a non-negative number.', 400, 'VALIDATION_ERROR');
  }
  if (!Number.isInteger(hintsUsedDelta) || hintsUsedDelta < 0) {
    throw new AppError('hintsUsedDelta must be a non-negative integer.', 400, 'VALIDATION_ERROR');
  }

  const progress = await findOrCreateProgress(studentId, experimentId);

  if (!progress.completedSteps.includes(stepNumber)) {
    progress.completedSteps.push(stepNumber);
    progress.completedSteps.sort((a, b) => a - b);
  }

  if (progress.status === 'not_started') {
    progress.status = 'in_progress';
  }

  progress.currentStep = Math.min(Math.max(progress.currentStep, stepNumber + 1), maxStep);
  progress.timeSpentSeconds += timeDeltaSeconds;
  progress.hintsUsed += hintsUsedDelta;

  await progress.save();
  return progress.toObject();
}

/**
 * Logs an unsafe or invalid attempt (e.g. SHORT_CIRCUIT, ANGLE_TOO_LARGE).
 * @param {string} studentId
 * @param {string} experimentId
 * @param {{ stepNumber: number, code: string, message: string }} payload
 * @returns {Promise<object>}
 */
async function recordMistake(studentId, experimentId, payload) {
  await findExperimentOrThrow(experimentId);

  const { stepNumber, code, message } = payload || {};
  if (!Number.isInteger(stepNumber) || stepNumber < 1) {
    throw new AppError('stepNumber must be a positive integer.', 400, 'VALIDATION_ERROR');
  }
  if (typeof code !== 'string' || !code.trim()) {
    throw new AppError('Mistake code is required.', 400, 'VALIDATION_ERROR');
  }
  if (typeof message !== 'string' || !message.trim()) {
    throw new AppError('Mistake message is required.', 400, 'VALIDATION_ERROR');
  }

  const progress = await findOrCreateProgress(studentId, experimentId);

  if (progress.status === 'not_started') {
    progress.status = 'in_progress';
  }

  progress.mistakes.push({
    stepNumber,
    code: code.trim(),
    message: message.trim(),
    timestamp: new Date(),
  });

  await progress.save();
  return progress.toObject();
}

/**
 * Evaluates post-lab quiz answers server-side and finalizes lab, quiz, and total scores.
 * @param {string} studentId
 * @param {string} experimentId
 * @param {{ answers: number[], timeDeltaSeconds?: number }} payload
 * @returns {Promise<{ progress: object, summary: object }>}
 */
async function completeExperiment(studentId, experimentId, payload) {
  const experiment = await findExperimentOrThrow(experimentId);
  const questions = Array.isArray(experiment.quizQuestions) ? experiment.quizQuestions : [];

  const { answers = [], timeDeltaSeconds = 0 } = payload || {};
  if (!Array.isArray(answers) || answers.length !== questions.length) {
    throw new AppError(
      `answers must be an array of ${questions.length} selected option indices.`,
      400,
      'VALIDATION_ERROR'
    );
  }
  if (typeof timeDeltaSeconds !== 'number' || timeDeltaSeconds < 0) {
    throw new AppError('timeDeltaSeconds must be a non-negative number.', 400, 'VALIDATION_ERROR');
  }

  let correctCount = 0;
  questions.forEach((q, idx) => {
    if (answers[idx] === q.correctIndex) {
      correctCount += 1;
    }
  });

  const quizScore = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 100;

  const progress = await findOrCreateProgress(studentId, experimentId);
  const mistakePenalty = progress.mistakes.length * 5;
  const hintPenalty = progress.hintsUsed * 3;
  const labScore = Math.max(0, Math.min(100, 100 - mistakePenalty - hintPenalty));
  const totalScore = Math.round(labScore * 0.5 + quizScore * 0.5);

  progress.status = 'completed';
  progress.timeSpentSeconds += timeDeltaSeconds;
  progress.quizScore = quizScore;
  progress.labScore = labScore;
  progress.totalScore = totalScore;
  progress.completedAt = new Date();

  await progress.save();

  return {
    progress: progress.toObject(),
    summary: {
      correctCount,
      totalQuestions: questions.length,
      quizScore,
      labScore,
      totalScore,
    },
  };
}

module.exports = {
  getMyProgress,
  getExperimentProgress,
  recordStepProgress,
  recordMistake,
  completeExperiment,
};
