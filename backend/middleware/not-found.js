/**
 * Middleware for handling unmatched routes.
 * Forwards a standardized 404 error to the centralized error handler.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} _res
 * @param {import('express').NextFunction} next
 */
function notFoundHandler(req, _res, next) {
  const error = new Error(`Route ${req.method} ${req.originalUrl} not found.`);
  error.statusCode = 404;
  error.code = 'NOT_FOUND';
  error.isOperational = true;
  next(error);
}

module.exports = notFoundHandler;
