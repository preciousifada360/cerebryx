const logger = require('../utils/logger');

/**
 * Global error handler middleware.
 * Must have 4 parameters (err, req, res, next) — Express uses the arity to identify it.
 */
function errorHandler(err, req, res, next) {
  // Log the full error for debugging
  logger.error({
    err: err.message,
    stack: err.stack,
    method: req.method,
    url: req.originalUrl,
    statusCode: err.statusCode || 500,
  });

  const statusCode = err.statusCode || 500;
  const code = err.code || 'SERVER_ERROR';

  // In production, don't expose internal error details
  const message =
    process.env.NODE_ENV === 'production' && statusCode === 500
      ? 'An unexpected error occurred'
      : err.message || 'Internal server error';

  res.status(statusCode).json({
    error: message,
    code,
  });
}

module.exports = errorHandler;
