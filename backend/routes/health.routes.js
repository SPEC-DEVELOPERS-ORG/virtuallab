const express = require('express');
const { getDatabaseStatus } = require('../config/database');

const router = express.Router();

/**
 * GET /api/v1/health
 * Reports application and MongoDB connection health.
 */
router.get('/', (_req, res) => {
  const dbStatus = getDatabaseStatus();

  if (!dbStatus.connected) {
    return res.status(503).json({
      success: false,
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: `Database connection is unavailable (status: ${dbStatus.state}).`,
      },
    });
  }

  return res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      uptime: Math.round(process.uptime() * 100) / 100,
      timestamp: new Date().toISOString(),
      database: {
        status: dbStatus.state,
        readyState: dbStatus.readyState,
      },
    },
  });
});

module.exports = router;
