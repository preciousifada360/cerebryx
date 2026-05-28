const express = require('express');
const authService = require('../services/auth.service');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

/**
 * POST /auth/register
 * Register a new user and return tokens.
 */
router.post('/register', async (req, res, next) => {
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
router.post('/login', async (req, res, next) => {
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
router.post('/refresh', async (req, res, next) => {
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
 * A simple protected route used only for testing and verification.
 */
router.get('/test-protected', authMiddleware, (req, res) => {
  res.json({ success: true, userId: req.user.userId });
});

module.exports = router;

