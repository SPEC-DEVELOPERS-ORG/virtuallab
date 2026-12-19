const { getEnv } = require('../config/env');

/**
 * Operational application error with HTTP status code and machine-readable error code.
 */
class AppError extends Error {
  /**
   * @param {string} message
   * @param {number} [statusCode=500]
   * @param {string} [code='INTERNAL_SERVER_ERROR']
   */
  constructor(message, statusCode = 500, code = 'INTERNAL_SERVER_ERROR') {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
  }
}

/**
 * Centralized Express error-handling middleware.
 * Formats all errors using the documented API error response contract.
 *
 * @param {Error & { statusCode?: number, status?: number, code?: string, type?: string, isOperational?: boolean }} err
 * @param {import('express').Request} _req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function errorHandler(err, _req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const { nodeEnv } = getEnv();

  // Handle malformed JSON payloads from express.json()
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON in request body.',
      },
    });
  }

  const statusCode =
    Number.isInteger(err?.statusCode) ? err.statusCode :
    Number.isInteger(err?.status) ? err.status :
    500;

  const isServerError = statusCode >= 500;
  const isProduction = nodeEnv === 'production';

  if (isServerError && nodeEnv !== 'test') {
    console.error('[ERROR]', err?.stack || err?.message || err);
  }

  const code = err?.code || (isServerError ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_ERROR');
  const message =
    isServerError && isProduction && !err?.isOperational
      ? 'An unexpected internal server error occurred.'
      : err?.message || 'An unexpected error occurred.';

  return res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
    },
  });
}

module.exports = errorHandler;
module.exports.AppError = AppError;
