const logger = require('../utils/logger');

/**
 * Global error handler middleware.
 * Must have 4 parameters (err, req, res, next) — Express uses the arity to identify it.
 */
function errorHandler(err, req, res, next) {
  // Extract details
  let statusCode = err.statusCode || 500;
  let code = err.code || 'SERVER_ERROR';
  let message = err.message || 'Something went wrong';

  // 1. JWT authentication errors mapping
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'UNAUTHORIZED';
    message = 'Unauthorized';
  }
  // 2. Validation errors mapping
  else if (err.code === 'VALIDATION_ERROR' || err.name === 'ValidationError' || statusCode === 400) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = err.message || 'Validation error';
  }
  // 3. Supabase / Postgres database errors mapping
  else if (err.code && (err.code.startsWith('23') || err.code.startsWith('42') || err.message.toLowerCase().includes('database') || err.message.toLowerCase().includes('supabase'))) {
    statusCode = 500;
    code = 'DATABASE_ERROR';
    message = 'Database error';
  }
  // 4. External API errors (OpenAI, Gemini) — show actionable message
  else if (err.message && (err.message.includes('429') || err.message.includes('quota') || err.message.includes('rate limit'))) {
    statusCode = 503;
    code = 'SERVICE_UNAVAILABLE';
    message = 'AI service temporarily unavailable. Please try again later.';
  }
  // 5. Unknown internal server errors mapping
  else if (statusCode === 500) {
    code = 'SERVER_ERROR';
    message = 'Something went wrong';
  }

  // Log the full error using Pino with stack trace
  logger.error({
    err: err.message,
    stack: err.stack,
    method: req.method,
    url: req.originalUrl,
    statusCode,
    code,
  }, 'Express handler caught global route error');

  res.status(statusCode).json({
    error: message,
    code,
  });
}

module.exports = errorHandler;
