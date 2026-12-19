const Experiment = require('../models/Experiment');
const { AppError } = require('../middleware/error-handler');

/**
 * Strips correctIndex from quiz questions so students cannot inspect answers client-side.
 * @param {object} experimentDoc
 * @returns {object}
 */
function sanitizeExperimentForClient(experimentDoc) {
  const obj = typeof experimentDoc.toObject === 'function' ? experimentDoc.toObject() : { ...experimentDoc };
  if (Array.isArray(obj.quizQuestions)) {
    obj.quizQuestions = obj.quizQuestions.map(({ question, options }) => ({
      question,
      options,
    }));
  }
  return obj;
}

/**
 * Lists summary metadata for all available physics experiments.
 * @returns {Promise<Array<object>>}
 */
async function listExperiments() {
  const experiments = await Experiment.find({})
    .select('slug title description category difficulty objectives steps')
    .sort({ createdAt: 1 })
    .lean();

  return experiments.map((exp) => ({
    _id: exp._id,
    slug: exp.slug,
    title: exp.title,
    description: exp.description,
    category: exp.category,
    difficulty: exp.difficulty,
    objectives: exp.objectives,
    totalSteps: Array.isArray(exp.steps) ? exp.steps.length : 0,
  }));
}

/**
 * Fetches a full experiment definition by slug (without exposing quiz answer keys).
 * @param {string} slug
 * @returns {Promise<object>}
 */
async function getExperimentBySlug(slug) {
  if (typeof slug !== 'string' || !slug.trim()) {
    throw new AppError('Experiment slug is required.', 400, 'VALIDATION_ERROR');
  }

  const experiment = await Experiment.findOne({ slug: slug.trim().toLowerCase() }).lean();
  if (!experiment) {
    throw new AppError('Experiment not found.', 404, 'EXPERIMENT_NOT_FOUND');
  }

  return sanitizeExperimentForClient(experiment);
}

/**
 * Creates a new experiment definition (Teacher role only).
 * @param {object} payload
 * @returns {Promise<object>}
 */
async function createExperiment(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new AppError('Request body must be a JSON object.', 400, 'VALIDATION_ERROR');
  }

  const { slug, title, description } = payload;
  if (!slug || !title || !description) {
    throw new AppError('slug, title, and description are required.', 400, 'VALIDATION_ERROR');
  }

  const normalizedSlug = String(slug).trim().toLowerCase();
  const existing = await Experiment.findOne({ slug: normalizedSlug }).lean();
  if (existing) {
    throw new AppError('An experiment with this slug already exists.', 409, 'EXPERIMENT_ALREADY_EXISTS');
  }

  try {
    const created = await Experiment.create({
      ...payload,
      slug: normalizedSlug,
    });
    return created.toObject();
  } catch (error) {
    if (error.name === 'ValidationError') {
      throw new AppError(error.message, 400, 'VALIDATION_ERROR');
    }
    throw error;
  }
}

module.exports = {
  listExperiments,
  getExperimentBySlug,
  createExperiment,
};
