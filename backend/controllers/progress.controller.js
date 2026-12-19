const progressService = require('../services/progress.service');

/**
 * GET /api/v1/progress/me
 * Lists all experiment progress summaries for the authenticated student.
 */
async function getMyProgress(req, res, next) {
  try {
    const progressList = await progressService.getMyProgress(req.user.id);
    return res.status(200).json({
      success: true,
      data: progressList,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/v1/progress/:experimentId
 * Retrieves saved progress for a specific experiment (or default not_started state).
 */
async function getExperimentProgress(req, res, next) {
  try {
    const progress = await progressService.getExperimentProgress(req.user.id, req.params.experimentId);
    return res.status(200).json({
      success: true,
      data: progress,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/v1/progress/:experimentId/step
 * Records a completed step, time delta, and hints used.
 */
async function recordStepProgress(req, res, next) {
  try {
    const progress = await progressService.recordStepProgress(
      req.user.id,
      req.params.experimentId,
      req.body
    );
    return res.status(200).json({
      success: true,
      data: progress,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/v1/progress/:experimentId/mistake
 * Logs an unsafe or invalid lab attempt.
 */
async function recordMistake(req, res, next) {
  try {
    const progress = await progressService.recordMistake(
      req.user.id,
      req.params.experimentId,
      req.body
    );
    return res.status(200).json({
      success: true,
      data: progress,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/v1/progress/:experimentId/complete
 * Submits post-lab quiz answers and finalizes scores server-side.
 */
async function completeExperiment(req, res, next) {
  try {
    const result = await progressService.completeExperiment(
      req.user.id,
      req.params.experimentId,
      req.body
    );
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getMyProgress,
  getExperimentProgress,
  recordStepProgress,
  recordMistake,
  completeExperiment,
};
