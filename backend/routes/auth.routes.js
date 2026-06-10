const express = require('express');
const rateLimit = require('express-rate-limit');
const authService = require('../services/auth.service');
const authMiddleware = require('../middleware/auth');
const { supabase } = require('../config/db');

const router = express.Router();

// Rate limiter configuration for login/registration (clamped to 5 attempts per 15 minutes per IP)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 mins
  max: process.env.NODE_ENV === 'test' ? 100 : 5,
  message: { error: 'Too many authentication attempts. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * POST /auth/register
 * Register a new user and return tokens.
 */
router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await authService.register(email, password);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /auth/login
 * Log in a user and return tokens.
 */
router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await authService.login(email, password);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /auth/refresh
 * Refresh access and refresh tokens.
 */
router.post('/refresh', authLimiter, async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    const result = await authService.refresh(refreshToken);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /auth/logout
 * Log out a user by deleting their current session.
 */
router.post('/logout', authMiddleware, async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    const result = await authService.logout(req.user.userId, refreshToken);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /auth/test-protected
 * Protected debug route — only available in non-production environments.
 * Disabled in production to prevent leaking userId/email to token holders.
 */
if (process.env.NODE_ENV !== 'production') {
  router.get('/test-protected', authMiddleware, async (req, res, next) => {
    try {
      const { data: user, error } = await supabase
        .from('users')
        .select('email')
        .eq('id', req.user.userId)
        .single();

      if (error || !user) {
        return res.status(401).json({ error: 'Session user not found.' });
      }

      res.json({ success: true, userId: req.user.userId, email: user.email });
    } catch (err) {
      next(err);
    }
  });
}

module.exports = router;

