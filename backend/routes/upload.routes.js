/**
 * Upload Routes — upload.routes.js
 *
 * POST /upload — Accepts raw text from authenticated users,
 * cleans it via the ingestion pipeline, chunks, embeds, and stores.
 */

const express = require('express');
const auth = require('../middleware/auth');
const { ingestText } = require('../services/ingest.service');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * POST /upload
 * Accept raw text for memory ingestion.
 *
 * Body: { text: string, sourceLabel?: string }
 * - text: non-empty string, max 50,000 characters
 * - sourceLabel: optional origin hint ('whatsapp', 'email', 'voice', 'web', 'manual upload')
 *
 * Returns: { message: string, stored: number, skipped: number }
 */
router.post('/', auth, async (req, res, next) => {
  try {
    const { text, sourceLabel } = req.body;

    // ── Validation ──
    if (!text || typeof text !== 'string' || text.trim() === '') {
      return res.status(400).json({ error: 'Text must be a non-empty string.' });
    }

    if (text.length > 50000) {
      return res.status(400).json({ error: 'Text cannot exceed 50,000 characters.' });
    }

    // Default sourceLabel
    const label = sourceLabel && typeof sourceLabel === 'string'
      ? sourceLabel.trim()
      : 'manual upload';

    // ── Ingest ──
    const result = await ingestText(req.user.userId, text.trim(), label);

    // Check if the pipeline rejected the input
    if (result.rejected) {
      return res.status(400).json({
        error: result.reason,
        stored: 0,
        skipped: 0,
      });
    }

    logger.info(
      { userId: req.user.userId, stored: result.stored, skipped: result.skipped, sourceLabel: result.sourceLabel },
      'Upload ingestion completed'
    );

    return res.status(200).json({
      message: `Saved ${result.stored} memories.`,
      stored: result.stored,
      skipped: result.skipped,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
