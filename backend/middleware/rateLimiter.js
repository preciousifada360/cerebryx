const rateLimit = require('express-rate-limit');

const windowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 60000;
const maxRequests = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 20;

/**
 * Custom rate limiter middleware targeting protected user IDs instead of IPs.
 * Limits the number of chat requests a user can make within a specified window.
 * Requires auth middleware to run before this to populate req.user.
 */
const chatRateLimiter = rateLimit({
  windowMs,
  max: maxRequests,
  keyGenerator: (req) => {
    // Key by the authenticated user's ID to prevent bypasses
    return req.user?.userId || req.ip;
  },
  handler: (req, res, next, options) => {
    const retryAfterSeconds = Math.ceil(options.windowMs / 1000);
    res.status(429).json({
      error: 'Too many requests. Please wait a moment.',
      retryAfter: retryAfterSeconds,
    });
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = chatRateLimiter;
