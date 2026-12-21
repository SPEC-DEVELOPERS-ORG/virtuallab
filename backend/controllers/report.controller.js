const reportService = require('../services/report.service');

/**
 * GET /api/v1/reports/students
 * Returns aggregated student progress, scores, time spent, and mistakes (Teacher role only).
 */
async function getStudentReports(req, res, next) {
  try {
    const report = await reportService.getStudentReports(req.query);
    return res.status(200).json({
      success: true,
      data: report,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getStudentReports,
};
