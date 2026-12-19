const express = require('express');
const experimentController = require('../controllers/experiment.controller');
const { requireAuth, requireRole } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/', requireAuth, experimentController.listExperiments);
router.get('/:slug', requireAuth, experimentController.getExperimentBySlug);
router.post('/', requireAuth, requireRole('teacher'), experimentController.createExperiment);

module.exports = router;
