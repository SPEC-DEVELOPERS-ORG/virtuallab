const mongoose = require('mongoose');
const User = require('../models/User');
const Experiment = require('../models/Experiment');
const StudentProgress = require('../models/StudentProgress');
const { AppError } = require('../middleware/error-handler');

const ALLOWED_STATUSES = ['not_started', 'in_progress', 'completed'];
const ALLOWED_SORT_FIELDS = ['fullName', 'averageScore', 'totalTimeSpentSeconds', 'completedCount'];

/**
 * Computes the arithmetic mean of numeric scores, or null if none exist.
 * @param {Array<number | null>} scores
 * @returns {number | null}
 */
function computeAverageScore(scores) {
  const valid = scores.filter((s) => typeof s === 'number' && !Number.isNaN(s));
  if (valid.length === 0) {
    return null;
  }
  const sum = valid.reduce((acc, val) => acc + val, 0);
  return Math.round(sum / valid.length);
}

/**
 * Validates query parameters and resolves filtered experiments & students.
 * @param {object} query
 */
async function getStudentReports(query = {}) {
  const {
    experimentSlug,
    experimentId,
    studentId,
    search,
    status,
    sortBy = 'fullName',
    sortOrder,
  } = query;

  if (status && !ALLOWED_STATUSES.includes(status)) {
    throw new AppError(
      `status must be one of: ${ALLOWED_STATUSES.join(', ')}.`,
      400,
      'VALIDATION_ERROR'
    );
  }

  if (sortBy && !ALLOWED_SORT_FIELDS.includes(sortBy)) {
    throw new AppError(
      `sortBy must be one of: ${ALLOWED_SORT_FIELDS.join(', ')}.`,
      400,
      'VALIDATION_ERROR'
    );
  }

  if (sortOrder && !['asc', 'desc'].includes(sortOrder)) {
    throw new AppError('sortOrder must be either asc or desc.', 400, 'VALIDATION_ERROR');
  }

  if (
    experimentId !== undefined &&
    (typeof experimentId !== 'string' || !mongoose.Types.ObjectId.isValid(experimentId))
  ) {
    throw new AppError('Invalid experimentId format.', 400, 'INVALID_EXPERIMENT_ID');
  }

  if (
    studentId !== undefined &&
    (typeof studentId !== 'string' || !mongoose.Types.ObjectId.isValid(studentId))
  ) {
    throw new AppError('Invalid studentId format.', 400, 'INVALID_STUDENT_ID');
  }

  if (
    experimentSlug !== undefined &&
    (typeof experimentSlug !== 'string' || !experimentSlug.trim())
  ) {
    throw new AppError('experimentSlug must be a non-empty string.', 400, 'VALIDATION_ERROR');
  }

  // Resolve target experiments
  const expFilter = {};
  if (experimentId) {
    expFilter._id = experimentId;
  } else if (typeof experimentSlug === 'string' && experimentSlug.trim()) {
    expFilter.slug = experimentSlug.trim().toLowerCase();
  }

  const experiments = await Experiment.find(expFilter)
    .select('slug title steps')
    .sort({ createdAt: 1 })
    .lean();

  if ((experimentId || experimentSlug) && experiments.length === 0) {
    throw new AppError('Experiment not found.', 404, 'EXPERIMENT_NOT_FOUND');
  }

  // Resolve target students
  const studentFilter = { role: 'student' };
  if (studentId) {
    studentFilter._id = studentId;
  }

  let students = await User.find(studentFilter)
    .select('fullName email gradeLevel school')
    .sort({ fullName: 1 })
    .lean();

  if (typeof search === 'string' && search.trim()) {
    const term = search.trim().toLowerCase();
    students = students.filter(
      (s) =>
        (s.fullName && s.fullName.toLowerCase().includes(term)) ||
        (s.email && s.email.toLowerCase().includes(term))
    );
  }

  const studentIds = students.map((s) => s._id);
  const experimentIds = experiments.map((e) => e._id);

  const progressRecords =
    studentIds.length > 0 && experimentIds.length > 0
      ? await StudentProgress.find({
          studentId: { $in: studentIds },
          experimentId: { $in: experimentIds },
        }).lean()
      : [];

  // Index progress by `${studentId}:${experimentId}` for O(1) lookup
  const progressMap = new Map();
  for (const record of progressRecords) {
    progressMap.set(`${String(record.studentId)}:${String(record.experimentId)}`, record);
  }

  let totalCompletedLabs = 0;
  const allCompletedScores = [];

  const studentReports = students
    .map((student) => {
      const perExperiment = experiments
        .map((exp) => {
          const prog = progressMap.get(`${String(student._id)}:${String(exp._id)}`);
          const totalSteps = Array.isArray(exp.steps) ? exp.steps.length : 0;
          const entry = {
            experimentId: exp._id,
            slug: exp.slug,
            title: exp.title,
            status: prog ? prog.status : 'not_started',
            currentStep: prog ? prog.currentStep : 1,
            completedStepsCount: prog && Array.isArray(prog.completedSteps) ? prog.completedSteps.length : 0,
            totalSteps,
            labScore: prog ? prog.labScore : null,
            quizScore: prog ? prog.quizScore : null,
            totalScore: prog ? prog.totalScore : null,
            timeSpentSeconds: prog ? prog.timeSpentSeconds : 0,
            hintsUsed: prog ? prog.hintsUsed : 0,
            mistakesCount: prog && Array.isArray(prog.mistakes) ? prog.mistakes.length : 0,
            mistakes: prog && Array.isArray(prog.mistakes) ? prog.mistakes : [],
            completedAt: prog ? prog.completedAt : null,
            updatedAt: prog ? prog.updatedAt : null,
          };

          if (status && entry.status !== status) {
            return null;
          }

          return entry;
        })
        .filter(Boolean);

      if (status && perExperiment.length === 0) {
        return null;
      }

      const completedCount = perExperiment.filter((e) => e.status === 'completed').length;
      const inProgressCount = perExperiment.filter((e) => e.status === 'in_progress').length;
      const totalTimeSpentSeconds = perExperiment.reduce((sum, e) => sum + e.timeSpentSeconds, 0);
      const totalMistakes = perExperiment.reduce((sum, e) => sum + e.mistakesCount, 0);
      const averageScore = computeAverageScore(perExperiment.map((e) => e.totalScore));

      totalCompletedLabs += completedCount;
      for (const e of perExperiment) {
        if (typeof e.totalScore === 'number') {
          allCompletedScores.push(e.totalScore);
        }
      }

      return {
        studentId: student._id,
        fullName: student.fullName,
        email: student.email,
        gradeLevel: student.gradeLevel ?? null,
        school: student.school ?? null,
        completedCount,
        inProgressCount,
        averageScore,
        totalTimeSpentSeconds,
        totalMistakes,
        experiments: perExperiment,
      };
    })
    .filter(Boolean);

  // Sort student reports
  const effectiveOrder = sortOrder || (sortBy === 'fullName' ? 'asc' : 'desc');
  const direction = effectiveOrder === 'asc' ? 1 : -1;

  studentReports.sort((a, b) => {
    if (sortBy === 'fullName') {
      return a.fullName.localeCompare(b.fullName) * direction;
    }
    const aVal = a[sortBy] ?? -1;
    const bVal = b[sortBy] ?? -1;
    return (aVal - bVal) * direction;
  });

  return {
    summary: {
      totalStudents: studentReports.length,
      totalExperiments: experiments.length,
      totalCompletedLabs,
      averageScore: computeAverageScore(allCompletedScores),
    },
    experiments: experiments.map((exp) => ({
      _id: exp._id,
      slug: exp.slug,
      title: exp.title,
      totalSteps: Array.isArray(exp.steps) ? exp.steps.length : 0,
    })),
    students: studentReports,
  };
}

module.exports = {
  getStudentReports,
};
