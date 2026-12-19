const express = require('express');
const progressController = require('../controllers/progress.controller');
const { requireAuth, requireRole } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(requireAuth, requireRole('student'));

router.get('/me', progressController.getMyProgress);
router.get('/:experimentId', progressController.getExperimentProgress);
router.post('/:experimentId/step', progressController.recordStepProgress);
router.post('/:experimentId/mistake', progressController.recordMistake);
router.post('/:experimentId/complete', progressController.completeExperiment);

module.exports = router;
