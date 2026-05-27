const express = require('express');
const router = express.Router();

/**
 * GET /health
 * Public endpoint — no auth required.
 * Used by UptimeRobot and deployment health checks.
 */
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

module.exports = router;
