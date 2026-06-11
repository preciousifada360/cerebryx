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
const { Readability } = require('@mozilla/readability');
const { JSDOM } = require('jsdom');
const pdfParse = require('pdf-parse');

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
  'article', 'pdf',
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

/**
 * Shared helper: run AI summary + action items + tags on extracted text.
 * Returns { summary, actionItems, tags }.
 */
async function runAIPipeline(text, userId, embeddingIds) {
  let summary = [];
  let actionItems = [];
  let suggestedTags = [];
  try {
    const truncated = text.substring(0, 6000);
    const model = getModel();
    const prompt = `You are a concise note analyser. Given the text below, return a JSON object with exactly three fields:
1. "summary": an array of 2-5 short bullet strings capturing the key facts/decisions.
2. "actionItems": an array of strings for any clear action items or tasks mentioned. Empty array if none.
3. "tags": an array of 2-4 lowercase topic tags from ONLY this list: work, health, ideas, learning, personal, finance, goals, meeting, travel, project, research, family, fitness, creativity, tech. Empty array if none fit.

Return ONLY the JSON object, no markdown, no explanation.

TEXT:
${truncated}`;

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 600, temperature: 0.1 },
    });
    const raw = result.response.text().trim()
      .replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
    const parsed = JSON.parse(raw);
    summary = Array.isArray(parsed.summary) ? parsed.summary : [];
    actionItems = Array.isArray(parsed.actionItems) ? parsed.actionItems : [];
    suggestedTags = Array.isArray(parsed.tags) ? parsed.tags.slice(0, 4) : [];

    if (suggestedTags.length > 0 && embeddingIds && embeddingIds.length > 0) {
      const { supabase } = require('../config/db');
      await supabase.from('embeddings').update({ tags: suggestedTags }).in('id', embeddingIds).eq('user_id', userId);
    }
  } catch (err) {
    logger.warn({ err: err.message }, 'AI pipeline failed (non-fatal)');
  }
  return { summary, actionItems, tags: suggestedTags };
}

/**
 * POST /upload/url
 * Fetches a URL, extracts article text via @mozilla/readability,
 * ingests into the memory pipeline.
 *
 * Body: { url: string }
 * Returns: { stored, skipped, title, summary, actionItems, tags }
 */
router.post('/url', auth, uploadLimiter, async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { url } = req.body;

    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'A URL is required.' });
    }

    // Basic URL validation
    let parsedUrl;
    try {
      parsedUrl = new URL(url.trim());
    } catch {
      return res.status(400).json({ error: 'Invalid URL format.' });
    }

    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return res.status(400).json({ error: 'Only http:// and https:// URLs are supported.' });
    }

    logger.info({ userId, url: parsedUrl.href }, 'Fetching URL for clip');

    // Fetch the page with a browser-like UA and timeout
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    let html;
    try {
      const response = await fetch(parsedUrl.href, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; Cerebryx/1.0; +https://cerebryx.app)',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: controller.signal,
      });
      if (!response.ok) {
        return res.status(422).json({ error: `Could not fetch URL: HTTP ${response.status}` });
      }
      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
        return res.status(422).json({ error: 'URL does not point to an HTML page.' });
      }
      html = await response.text();
    } catch (fetchErr) {
      if (fetchErr.name === 'AbortError') {
        return res.status(504).json({ error: 'URL fetch timed out after 15 seconds.' });
      }
      return res.status(422).json({ error: `Failed to fetch URL: ${fetchErr.message}` });
    } finally {
      clearTimeout(timer);
    }

    // Parse HTML and extract readable article text
    const dom = new JSDOM(html, { url: parsedUrl.href });
    const reader = new Readability(dom.window.document);
    const article = reader.parse();

    if (!article || !article.textContent || article.textContent.trim().length < 100) {
      return res.status(422).json({
        error: 'Could not extract readable content from this URL. The page may require JavaScript or login.',
      });
    }

    const articleTitle = article.title || parsedUrl.hostname;
    const cleanText = `${articleTitle}\n\n${article.textContent}`.trim();

    logger.info({ userId, url: parsedUrl.href, chars: cleanText.length, title: articleTitle }, 'URL article extracted');

    // Ingest through the standard pipeline
    const result = await ingestText(userId, cleanText, 'article');

    if (result.rejected) {
      return res.status(422).json({ error: result.reason || 'Content could not be stored.' });
    }

    // Run AI analysis
    const ai = await runAIPipeline(cleanText, userId, result.embeddingIds);

    return res.status(200).json({
      message: `Clipped! ${result.stored} memories saved from ${articleTitle}.`,
      stored: result.stored,
      skipped: result.skipped,
      title: articleTitle,
      url: parsedUrl.href,
      ...ai,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /upload/pdf
 * Accepts a PDF file upload, extracts text via pdf-parse,
 * ingests into the memory pipeline.
 *
 * Form-data key: 'pdf'
 * Returns: { stored, skipped, title, pages, summary, actionItems, tags }
 */
router.post('/pdf', auth, uploadLimiter, upload.single('pdf'), async (req, res, next) => {
  try {
    const userId = req.user.userId;

    if (!req.file) {
      return res.status(400).json({ error: 'No PDF file provided.' });
    }

    const { mimetype, originalname, size } = req.file;

    // Validate MIME type
    if (!['application/pdf', 'application/x-pdf'].includes(mimetype)) {
      return res.status(400).json({ error: 'Only PDF files are accepted.' });
    }

    if (size > 20 * 1024 * 1024) {
      return res.status(400).json({ error: 'PDF file size must be under 20MB.' });
    }

    logger.info({ userId, filename: originalname, size }, 'Processing PDF upload');

    // Extract text from PDF buffer
    let pdfData;
    try {
      pdfData = await pdfParse(req.file.buffer);
    } catch (parseErr) {
      logger.error({ err: parseErr.message, userId }, 'PDF parse failed');
      return res.status(422).json({ error: 'Could not read this PDF. It may be encrypted, scanned, or corrupt.' });
    }

    const rawText = pdfData.text || '';
    const pageCount = pdfData.numpages || 1;
    const docTitle = (originalname || 'PDF').replace(/\.pdf$/i, '');

    if (rawText.trim().length < 100) {
      return res.status(422).json({
        error: 'PDF contains too little readable text. Scanned image PDFs are not yet supported.',
      });
    }

    const fullText = `${docTitle}\n\n${rawText}`.trim();

    logger.info({ userId, filename: originalname, pages: pageCount, chars: fullText.length }, 'PDF text extracted');

    // Ingest through standard pipeline
    const result = await ingestText(userId, fullText, 'pdf');

    if (result.rejected) {
      return res.status(422).json({ error: result.reason || 'Content could not be stored.' });
    }

    // Run AI analysis
    const ai = await runAIPipeline(fullText, userId, result.embeddingIds);

    return res.status(200).json({
      message: `Saved! ${result.stored} memories extracted from ${docTitle} (${pageCount} page${pageCount !== 1 ? 's' : ''}).`,
      stored: result.stored,
      skipped: result.skipped,
      title: docTitle,
      pages: pageCount,
      ...ai,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

