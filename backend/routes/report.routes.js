const express = require('express');
const reportController = require('../controllers/report.controller');
const { requireAuth, requireRole } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(requireAuth, requireRole('teacher'));

router.get('/students', reportController.getStudentReports);

module.exports = router;
