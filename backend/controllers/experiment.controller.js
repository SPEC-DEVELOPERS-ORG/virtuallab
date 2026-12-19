const experimentService = require('../services/experiment.service');

/**
 * GET /api/v1/experiments
 * Lists summary metadata for all physics experiments.
 */
async function listExperiments(_req, res, next) {
  try {
    const experiments = await experimentService.listExperiments();
    return res.status(200).json({
      success: true,
      data: experiments,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/v1/experiments/:slug
 * Fetches a full experiment definition by slug.
 */
async function getExperimentBySlug(req, res, next) {
  try {
    const experiment = await experimentService.getExperimentBySlug(req.params.slug);
    return res.status(200).json({
      success: true,
      data: experiment,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/v1/experiments
 * Creates a new experiment definition (Teacher role only).
 */
async function createExperiment(req, res, next) {
  try {
    const experiment = await experimentService.createExperiment(req.body);
    return res.status(201).json({
      success: true,
      data: experiment,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listExperiments,
  getExperimentBySlug,
  createExperiment,
};
