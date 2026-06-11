/**
 * Ingestion Service — ingest.service.js
 *
 * Production-ready text cleaning pipeline for Cerebryx.
 * Implements the CLAUDE-06 design: ordered cleaning steps,
 * source-aware profiles, content rejection gates, and
 * integration with the existing embedding pipeline.
 */

const { processAndStoreText } = require('./embedding.service');
const logger = require('../utils/logger');

// ─── Constants ──────────────────────────────────────────────────
const MAX_INPUT_CHARS = 50000;
const MIN_CLEAN_CHARS = 50;

// ─── Source Detection Heuristic ─────────────────────────────────

/**
 * Detect the likely source type if the caller did not provide a sourceLabel.
 * @param {string} text - Raw input text.
 * @returns {string} Detected source label.
 */
function detectSourceLabel(text) {
  // WhatsApp export pattern: [DD/MM/YYYY, HH:MM] or DD/MM/YY, HH:MM - Name:
  const whatsappPattern = /^\[?\d{1,2}[/\-.]\d{1,2}[/\-.]\d{2,4},?\s*\d{1,2}:\d{2}/m;
  if (whatsappPattern.test(text)) return 'whatsapp';

  // Email headers
  const emailPattern = /^(From|To|Subject|Date):\s/m;
  if (emailPattern.test(text)) return 'email';

  return 'manual upload';
}

// ─── Cleaning Steps (CLAUDE-06 §1, ordered) ────────────────────

/**
 * Step 1 — Strip HTML tags.
 */
function stripHtml(text) {
  return text.replace(/<[^>]*>/g, '');
}

/**
 * Step 2 — Remove zero-width and invisible Unicode characters.
 */
function stripZeroWidth(text) {
  return text.replace(/[\u200B\u200C\u200D\uFEFF\u00AD\u2060\u180E]/g, '');
}

/**
 * Step 3 — Strip email artifacts.
 */
function stripEmailArtifacts(text) {
  let cleaned = text;

  // Forwarded headers
  cleaned = cleaned.replace(/^-{2,}\s*Forwarded message\s*-{2,}$/gm, '');

  // Quoted reply markers (lines starting with >)
  cleaned = cleaned.replace(/^>+\s?/gm, '');

  // Email signatures: -- followed by everything after
  const sigIndex = cleaned.search(/^--\s*$/m);
  if (sigIndex !== -1) {
    cleaned = cleaned.substring(0, sigIndex);
  }

  // Common disclaimers
  cleaned = cleaned.replace(
    /^(This email is confidential|DISCLAIMER|PRIVILEGED|Do not print).*/gim,
    ''
  );

  // Sent-from footers
  cleaned = cleaned.replace(
    /^Sent from (my )?(iPhone|iPad|Galaxy|Outlook|Mail).*/gim,
    ''
  );

  return cleaned;
}

/**
 * Step 4 — Strip WhatsApp / chat export noise.
 */
function stripWhatsAppNoise(text) {
  let cleaned = text;

  // Timestamps + sender prefixes
  cleaned = cleaned.replace(
    /^\[?\d{1,2}[/\-.]\d{1,2}[/\-.]\d{2,4},?\s*\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM|am|pm)?\]?\s*-?\s*[^:]{0,30}:\s*/gm,
    ''
  );

  // Media placeholders
  cleaned = cleaned.replace(
    /(image omitted|video omitted|audio omitted|sticker omitted|document omitted|GIF omitted|\[Photo\]|\[Video\]|\[Voice message\]|\[Contact card\])/gi,
    ''
  );

  // Deleted messages
  cleaned = cleaned.replace(
    /(This message was deleted|You deleted this message|This message has been removed)/gi,
    ''
  );

  // System messages (joins, leaves, icon changes)
  cleaned = cleaned.replace(
    /^.*(joined using this group's invite link|changed the subject|changed this group's icon|left|was removed|added).*$/gim,
    ''
  );

  // End-to-end notice
  cleaned = cleaned.replace(
    /Messages and calls are end-to-end encrypted.*/gi,
    ''
  );

  return cleaned;
}

/**
 * Step 5 — Strip voice transcription filler words.
 */
function stripVoiceFiller(text) {
  let cleaned = text;

  // Filler words at word boundaries
  cleaned = cleaned.replace(
    /\b(um+|uh+|er+|ah+|hmm+|huh|mhm|uh-huh|you know|I mean|kind of|sort of|basically|literally|actually|like,?\s)/gi,
    ' '
  );

  // Repeated words (stutters): "the the" → "the"
  cleaned = cleaned.replace(/\b(\w+)\s+\1\b/gi, '$1');

  return cleaned;
}

/**
 * Step 6 — Strip browser/web copy-paste noise.
 */
function stripBrowserNoise(text) {
  let cleaned = text;

  // Navigation elements
  cleaned = cleaned.replace(
    /(Skip to content|Skip to main|Menu|Search\.\.\.|Sign in|Log in|Subscribe|Cookie|Accept all|Reject all|Privacy Policy|Terms of Service)/gi,
    ''
  );

  // Share widgets
  cleaned = cleaned.replace(
    /(Share on|Tweet this|Pin it|Copy link|Follow us)/gi,
    ''
  );

  // Ad markers
  cleaned = cleaned.replace(
    /(Advertisement|Sponsored|Promoted|Ad\b)/gi,
    ''
  );

  // Reading time
  cleaned = cleaned.replace(/\d+\s*min\s*read/gi, '');

  return cleaned;
}

/**
 * Step 7 — Normalise whitespace.
 */
function normaliseWhitespace(text) {
  let cleaned = text;

  // Multiple spaces/tabs → single space
  cleaned = cleaned.replace(/[ \t]+/g, ' ');

  // Normalise line endings
  cleaned = cleaned.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // 3+ consecutive newlines → max 2
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n');

  // Trim each line
  cleaned = cleaned
    .split('\n')
    .map((line) => line.trim())
    .join('\n');

  return cleaned.trim();
}

/**
 * Step 9 — Unicode NFC normalisation.
 */
function normaliseUnicode(text) {
  return text.normalize('NFC');
}

// ─── Content Rejection Gates (CLAUDE-06 §6) ────────────────────

/**
 * Check if text is mostly URLs with no surrounding context.
 * @param {string} text - Cleaned text.
 * @returns {boolean} True if should be rejected.
 */
function isAllUrls(text) {
  const urlPattern = /https?:\/\/\S+/g;
  const urlMatches = text.match(urlPattern) || [];
  const totalUrlChars = urlMatches.join('').length;
  return totalUrlChars > text.length * 0.8;
}

/**
 * Check if text contains too many encoding garbage characters.
 * @param {string} text - Cleaned text.
 * @returns {boolean} True if should be rejected.
 */
function isEncodingGarbage(text) {
  const replacementChars = (text.match(/\uFFFD/g) || []).length;
  // eslint-disable-next-line no-control-regex
  const controlChars = (text.match(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g) || []).length;
  const badChars = replacementChars + controlChars;
  return badChars > text.length * 0.3;
}

// ─── Main Pipeline ──────────────────────────────────────────────

/**
 * Clean, validate, and ingest raw text into the Cerebryx memory system.
 *
 * @param {string} userId - The authenticated user's UUID.
 * @param {string} rawText - Raw text input from user.
 * @param {string} [sourceLabel] - Origin type hint ('whatsapp', 'email', 'voice', 'web', 'chat', 'manual upload').
 * @returns {Promise<{ stored: number, skipped: number, sourceLabel: string, rejected?: boolean, reason?: string }>}
 */
async function ingestText(userId, rawText, sourceLabel) {
  // ── Step 1: Validate raw input ──
  if (!rawText || typeof rawText !== 'string') {
    return { stored: 0, skipped: 0, sourceLabel: sourceLabel || 'unknown', rejected: true, reason: 'Text is required and must be a string.' };
  }

  if (rawText.length > MAX_INPUT_CHARS) {
    return { stored: 0, skipped: 0, sourceLabel: sourceLabel || 'unknown', rejected: true, reason: `Text exceeds maximum length of ${MAX_INPUT_CHARS} characters.` };
  }

  // ── Step 2: Detect source type if not provided ──
  if (!sourceLabel) {
    sourceLabel = detectSourceLabel(rawText);
  }

  // ── Step 3: Run cleaning pipeline (CLAUDE-06 §1, all steps) ──
  let cleaned = rawText;

  // Step 1: Strip HTML tags
  cleaned = stripHtml(cleaned);

  // Step 2: Remove zero-width Unicode
  cleaned = stripZeroWidth(cleaned);

  // Step 3: Strip email artifacts (all sources — safe no-op on non-email)
  cleaned = stripEmailArtifacts(cleaned);

  // Step 4: Strip WhatsApp noise (all sources — safe no-op on non-chat)
  cleaned = stripWhatsAppNoise(cleaned);

  // Step 5: Strip voice filler (only for voice transcriptions)
  if (sourceLabel === 'voice') {
    cleaned = stripVoiceFiller(cleaned);
  }

  // Step 6: Strip browser/web noise (all sources — safe no-op on clean text)
  cleaned = stripBrowserNoise(cleaned);

  // Step 7: Normalise whitespace
  cleaned = normaliseWhitespace(cleaned);

  // Step 8: Check minimum length
  if (cleaned.replace(/\s/g, '').length < MIN_CLEAN_CHARS) {
    logger.debug({ userId, sourceLabel, rawLength: rawText.length, cleanedLength: cleaned.length }, 'Text rejected: too short after cleaning');
    return { stored: 0, skipped: 0, sourceLabel, rejected: true, reason: 'Text is too short after cleaning (minimum 50 characters of content required).' };
  }

  // Step 9: NFC normalise
  cleaned = normaliseUnicode(cleaned);

  // ── Step 4: Content rejection gates ──
  if (isAllUrls(cleaned)) {
    logger.debug({ userId, sourceLabel }, 'Text rejected: mostly URLs with no context');
    return { stored: 0, skipped: 0, sourceLabel, rejected: true, reason: 'Text contains mostly URLs without surrounding context.' };
  }

  if (isEncodingGarbage(cleaned)) {
    logger.debug({ userId, sourceLabel }, 'Text rejected: encoding garbage detected');
    return { stored: 0, skipped: 0, sourceLabel, rejected: true, reason: 'Text appears to contain corrupted or binary content.' };
  }

  // ── Step 5: Pass to embedding pipeline ──
  logger.info(
    { userId, sourceLabel, rawLength: rawText.length, cleanedLength: cleaned.length },
    `Ingesting cleaned text (${cleaned.length} chars) from source: ${sourceLabel}`
  );

  const result = await processAndStoreText(userId, cleaned, { sourceLabel });

  // ── Step 6: Return result ──
  return {
    stored: result.stored,
    skipped: result.skipped,
    sourceLabel,
    embeddingIds: result.embeddingIds || [],
  };
}

module.exports = { ingestText };
