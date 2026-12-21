const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const experimentRoutes = require('./experiment.routes');
const progressRoutes = require('./progress.routes');
const reportRoutes = require('./report.routes');

const router = express.Router();

// Register v1 API route modules
router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/experiments', experimentRoutes);
router.use('/progress', progressRoutes);
router.use('/reports', reportRoutes);

module.exports = router;
