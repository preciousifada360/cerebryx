const express = require('express');
const auth = require('../middleware/auth');
const notifyService = require('../services/notify.service');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * POST /notify/register
 * Save/register user's Expo Push Token.
 *
 * Body: { token: string }
 */
router.post('/register', auth, async (req, res, next) => {
  try {
    const { token } = req.body;

    if (!token || typeof token !== 'string' || !token.trim()) {
      return res.status(400).json({ error: 'Push token is required.' });
    }

    await notifyService.savePushToken(req.user.userId, token.trim());

    return res.status(200).json({
      success: true,
      message: 'Push token registered successfully.',
    });
  } catch (err) {
    logger.error({ err: err.message, userId: req.user?.userId }, 'Error registering push token');
    next(err);
  }
});

/**
 * POST /notify/test
 * Immediately triggers a surfaced memory notification to the authenticated user.
 * Skips 30-day age filtering (forces matching any available memory for fast E2E validation).
 */
router.post('/test', auth, async (req, res, next) => {
  try {
    logger.info({ userId: req.user.userId }, 'Triggering manual test push notification');

    // Call sendMemoryNotification with forceAny = true
    await notifyService.sendMemoryNotification(req.user.userId, true);

    return res.status(200).json({
      success: true,
      message: 'Test notification triggered successfully.',
    });
  } catch (err) {
    logger.error({ err: err.message, userId: req.user?.userId }, 'Error triggering test notification');
    next(err);
  }
});

/**
 * POST /notify/brief
 * Immediately triggers the AI Brain Brief for the authenticated user.
 * Used for manual testing without waiting for the daily cron.
 */
router.post('/brief', auth, async (req, res, next) => {
  try {
    logger.info({ userId: req.user.userId }, 'Triggering manual Brain Brief notification');

    // Generate the brief preview (no push, just preview)
    const brief = await notifyService.generateBrainBrief(req.user.userId);

    // Also attempt to dispatch via push if token exists
    await notifyService.dailyBrainBriefJob().catch(() => {});

    return res.status(200).json({
      success: true,
      preview: brief,
      message: 'Brain Brief triggered. Check your device for the notification.',
    });
  } catch (err) {
    logger.error({ err: err.message, userId: req.user?.userId }, 'Error triggering Brain Brief');
    next(err);
  }
});

module.exports = router;
