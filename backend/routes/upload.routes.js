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
const multer = require('multer');
const { openai } = require('../config/openai');
const { toFile } = require('openai');

const router = express.Router();

// Multer in-memory storage configuration
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max file size
  },
});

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

/**
 * POST /upload/transcribe
 * Accept an audio file in multipart form-data, transcribe via OpenAI Whisper,
 * and return the text transcription.
 *
 * Form-data key: 'audio'
 * Returns: { transcript: string }
 */
router.post('/transcribe', auth, upload.single('audio'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file provided in request.' });
    }

    logger.debug(
      { userId: req.user.userId, filename: req.file.originalname, size: req.file.size },
      'Receiving audio file upload. Sending to OpenAI Whisper API...'
    );

    // Convert multer buffer to OpenAI File object using the toFile helper
    const file = await toFile(req.file.buffer, req.file.originalname || 'recording.m4a');

    const response = await openai.audio.transcriptions.create({
      file,
      model: 'whisper-1',
    }, { timeout: 60000 });

    logger.info(
      { userId: req.user.userId, textLength: response.text?.length },
      'Successfully transcribed audio'
    );

    return res.status(200).json({
      transcript: response.text || '',
    });
  } catch (err) {
    logger.error(
      { err: err.message, userId: req.user?.userId },
      'Error during audio transcription API call'
    );
    next(err);
  }
});

module.exports = router;

