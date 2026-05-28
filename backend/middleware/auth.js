const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  logger.error('Missing JWT_SECRET in environment variables');
  throw new Error('Missing JWT_SECRET in environment variables');
}

/**
 * Express middleware to enforce JWT authentication.
 * Extracts, verifies, and decodes the Bearer token from the Authorization header.
 * Attaches { userId } to req.user.
 */
function auth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({
      error: 'Access token is missing',
      code: 'TOKEN_MISSING',
    });
  }

  // Expect Bearer <token>
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
    return res.status(401).json({
      error: 'Access token format must be Bearer <token>',
      code: 'TOKEN_INVALID',
    });
  }

  const token = parts[1];

  try {
    const decoded = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
    
    if (!decoded.userId || decoded.type !== 'access') {
      return res.status(401).json({
        error: 'Access token is malformed',
        code: 'TOKEN_INVALID',
      });
    }

    req.user = { userId: decoded.userId };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Access token has expired',
        code: 'TOKEN_EXPIRED',
      });
    }

    logger.warn({ err: err.message }, 'Failed to verify authentication token');
    return res.status(401).json({
      error: 'Access token is invalid',
      code: 'TOKEN_INVALID',
    });
  }
}

module.exports = auth;
