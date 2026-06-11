/**
 * Upload Routes — upload.routes.js
 *
 * POST /upload — Accepts raw text from authenticated users,
 * cleans it via the ingestion pipeline, chunks, embeds, and stores.
 */

const express = require('express');
const rateLimit = require('express-rate-limit');
const auth = require('../middleware/auth');
const { ingestText } = require('../services/ingest.service');
const logger = require('../utils/logger');
const multer = require('multer');
const { openai } = require('../config/openai');
const { toFile } = require('openai');
const { getModel } = require('../config/gemini');

const router = express.Router();

// Allowed audio MIME types for Whisper transcription
const ALLOWED_AUDIO_TYPES = new Set([
  'audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/m4a',
  'audio/x-m4a', 'audio/wav', 'audio/wave', 'audio/webm',
  'audio/ogg', 'audio/flac', 'video/mp4', // some devices report mp4 for audio
]);

// Allowed sourceLabel values — prevents arbitrary strings stored in DB
const ALLOWED_SOURCE_LABELS = new Set([
  'manual upload', 'voice', 'share', 'email',
  'web', 'whatsapp', 'meeting notes', 'clipboard',
]);

// Rate limiter for uploads — prevents OpenAI embedding API billing abuse
const uploadLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: process.env.NODE_ENV === 'test' ? 1000 : 10,
  message: { error: 'Upload rate limit exceeded. Please wait 1 minute before uploading again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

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
router.post('/', auth, uploadLimiter, async (req, res, next) => {
  try {
    const { text, sourceLabel } = req.body;

    // ── Validation ──
    if (!text || typeof text !== 'string' || text.trim() === '') {
      return res.status(400).json({ error: 'Text must be a non-empty string.' });
    }

    if (text.length > 50000) {
      return res.status(400).json({ error: 'Text cannot exceed 50,000 characters.' });
    }

    // Sanitise sourceLabel against allowlist — prevents arbitrary strings in DB
    const rawLabel = typeof sourceLabel === 'string' ? sourceLabel.trim().toLowerCase() : '';
    const label = ALLOWED_SOURCE_LABELS.has(rawLabel) ? rawLabel : 'manual upload';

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

    // ── AI Summary + Action Items + Tags (non-blocking, best-effort) ──
    let summary = [];
    let actionItems = [];
    let suggestedTags = [];
    try {
      const truncated = text.trim().substring(0, 6000);
      const model = getModel();
      const summaryPrompt = `You are a concise note analyser. Given the text below, return a JSON object with exactly three fields:
1. "summary": an array of 2-5 short bullet strings capturing the key facts/decisions.
2. "actionItems": an array of strings for any clear action items or tasks mentioned. Empty array if none.
3. "tags": an array of 2-4 lowercase topic tags from ONLY this list: work, health, ideas, learning, personal, finance, goals, meeting, travel, project, research, family, fitness, creativity, tech. Empty array if none fit well.

Return ONLY the JSON object, no markdown, no explanation.

TEXT:
${truncated}`;

      const summaryResult = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: summaryPrompt }] }],
        generationConfig: { maxOutputTokens: 600, temperature: 0.1 },
      });

      const raw = summaryResult.response.text().trim()
        .replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
      const parsed = JSON.parse(raw);
      summary = Array.isArray(parsed.summary) ? parsed.summary : [];
      actionItems = Array.isArray(parsed.actionItems) ? parsed.actionItems : [];
      suggestedTags = Array.isArray(parsed.tags) ? parsed.tags.slice(0, 4) : [];

      // Store tags back onto the embeddings we just created
      if (suggestedTags.length > 0 && result.embeddingIds && result.embeddingIds.length > 0) {
        await supabase
          .from('embeddings')
          .update({ tags: suggestedTags })
          .in('id', result.embeddingIds)
          .eq('user_id', req.user.userId);
      }
    } catch (summaryErr) {
      logger.warn({ err: summaryErr.message }, 'AI summary/tag generation failed (non-fatal)');
    }

    return res.status(200).json({
      message: `Saved ${result.stored} memories.`,
      stored: result.stored,
      skipped: result.skipped,
      summary,
      actionItems,
      tags: suggestedTags,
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

    // Validate MIME type — only allow audio files to reach the Whisper API
    if (!ALLOWED_AUDIO_TYPES.has(req.file.mimetype)) {
      return res.status(400).json({
        error: `Unsupported file type: ${req.file.mimetype}. Please upload an audio file (MP3, M4A, WAV, WebM, OGG, FLAC).`,
      });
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

