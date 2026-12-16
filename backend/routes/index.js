const express = require('express');
const healthRoutes = require('./health.routes');

const router = express.Router();

// Register v1 API route modules
router.use('/health', healthRoutes);

module.exports = router;
