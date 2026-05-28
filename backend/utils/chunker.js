/**
 * Text Chunker — Boundary-Aware Recursive Splitting
 *
 * Implements the CLAUDE-04 chunking strategy for Cerebryx:
 * - Target: 512 tokens per chunk (~2000 chars)
 * - Overlap: 64 tokens (~250 chars) between adjacent chunks
 * - Minimum: 50 characters (filters noise)
 * - Maximum: 1024 tokens hard ceiling
 *
 * Splitting priority (hierarchical):
 *   1. Section dividers (\n\n\n or Markdown ##)
 *   2. Paragraphs (\n\n)
 *   3. Line breaks (\n)
 *   4. Sentences (. ? !)
 *   5. Words (space)
 *   6. Characters (last resort)
 */

const { approximateTokenCount } = require('./tokenCounter');

// ─── Defaults (overridable via env or options) ──────────────────
const DEFAULT_TARGET_TOKENS = parseInt(process.env.CHUNK_TARGET_TOKENS, 10) || 512;
const DEFAULT_OVERLAP_TOKENS = parseInt(process.env.CHUNK_OVERLAP_TOKENS, 10) || 64;
const DEFAULT_MIN_CHARS = parseInt(process.env.CHUNK_MIN_CHARS, 10) || 50;
const MAX_CHUNK_TOKENS = 1024;

// Delimiters ordered loosest → tightest
const DELIMITERS = ['\n\n\n', '\n\n', '\n', '. ', '? ', '! ', ' '];

// ─── Text Cleaning ──────────────────────────────────────────────

/**
 * Normalize and clean raw text before chunking.
 * - NFC unicode normalization
 * - Strip zero-width characters
 * - Consolidate whitespace (preserve paragraph breaks)
 * - Trim edges
 *
 * @param {string} text - Raw input text.
 * @returns {string} Cleaned text.
 */
function cleanText(text) {
  if (!text) return '';

  let cleaned = text.normalize('NFC');

  // Remove zero-width characters
  cleaned = cleaned.replace(/[\u200B\u200C\u200D\uFEFF]/g, '');

  // Consolidate horizontal whitespace (tabs, multiple spaces) but preserve newlines
  cleaned = cleaned.replace(/[^\S\n]+/g, ' ');

  // Normalize line endings
  cleaned = cleaned.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // Collapse 4+ consecutive newlines to 3 (section boundary max)
  cleaned = cleaned.replace(/\n{4,}/g, '\n\n\n');

  return cleaned.trim();
}

// ─── Recursive Splitter ─────────────────────────────────────────

/**
 * Recursively split text using hierarchical delimiters to keep
 * each segment under maxTokens.
 *
 * @param {string} text - Text to split.
 * @param {number} maxTokens - Max tokens per segment.
 * @param {number} delimIndex - Current index in DELIMITERS array.
 * @returns {string[]} Array of text segments, each ≤ maxTokens.
 */
function recursiveSplit(text, maxTokens, delimIndex = 0) {
  const tokens = approximateTokenCount(text);

  // Base case: fits within limit
  if (tokens <= maxTokens) {
    return [text];
  }

  // If we've exhausted all delimiters, force-split by character midpoint
  if (delimIndex >= DELIMITERS.length) {
    const midpoint = Math.floor(text.length / 2);
    // Try to find a word boundary near the midpoint
    let splitPos = text.lastIndexOf(' ', midpoint);
    if (splitPos < midpoint * 0.3) {
      // No good word boundary; just split at midpoint
      splitPos = midpoint;
    }
    const left = text.substring(0, splitPos).trim();
    const right = text.substring(splitPos).trim();

    return [
      ...recursiveSplit(left, maxTokens, 0),
      ...recursiveSplit(right, maxTokens, 0),
    ];
  }

  const delimiter = DELIMITERS[delimIndex];

  // If this delimiter doesn't exist in the text, try the next one
  if (!text.includes(delimiter)) {
    return recursiveSplit(text, maxTokens, delimIndex + 1);
  }

  // Split on this delimiter and greedily merge segments
  const parts = text.split(delimiter);
  const segments = [];
  let buffer = '';

  for (const part of parts) {
    const candidate = buffer
      ? buffer + delimiter + part
      : part;

    if (approximateTokenCount(candidate) <= maxTokens) {
      buffer = candidate;
    } else {
      // Flush the buffer
      if (buffer) {
        segments.push(buffer);
      }

      // Check if this individual part fits
      if (approximateTokenCount(part) <= maxTokens) {
        buffer = part;
      } else {
        // Part itself is too large — recurse with finer delimiter
        const subSegments = recursiveSplit(part, maxTokens, delimIndex + 1);
        // Add all but last to segments; last becomes new buffer
        for (let i = 0; i < subSegments.length - 1; i++) {
          segments.push(subSegments[i]);
        }
        buffer = subSegments[subSegments.length - 1] || '';
      }
    }
  }

  // Flush remaining buffer
  if (buffer) {
    segments.push(buffer);
  }

  return segments;
}

// ─── Overlap Extraction ─────────────────────────────────────────

/**
 * Extract approximately overlapTokens worth of text from the END of a string.
 * Splits on word boundaries to avoid cutting mid-word.
 *
 * @param {string} text - Source text.
 * @param {number} overlapTokens - Target overlap size in tokens.
 * @returns {string} The trailing overlap text.
 */
function getOverlapFromEnd(text, overlapTokens) {
  if (!text) return '';

  const words = text.split(' ');
  const buffer = [];
  let count = 0;

  for (let i = words.length - 1; i >= 0; i--) {
    const wordTokens = approximateTokenCount(words[i] + ' ');
    if (count + wordTokens > overlapTokens) break;
    buffer.unshift(words[i]);
    count += wordTokens;
  }

  return buffer.join(' ');
}

// ─── Main Chunker ───────────────────────────────────────────────

/**
 * Chunk text into embedding-ready segments using the CLAUDE-04 strategy.
 *
 * @param {string} rawText - The raw text to chunk.
 * @param {Object} [options={}] - Override options.
 * @param {number} [options.targetTokens] - Target tokens per chunk (default: 512).
 * @param {number} [options.overlapTokens] - Overlap tokens between chunks (default: 64).
 * @param {number} [options.minChars] - Minimum characters to accept (default: 50).
 * @param {boolean} [options.isVoice] - If true, uses shorter 256-token target for voice transcriptions.
 * @returns {string[]} Array of chunk strings ready for embedding.
 */
function chunkText(rawText, options = {}) {
  const targetTokens = options.isVoice
    ? Math.min(options.targetTokens !== undefined ? options.targetTokens : 256, 256)
    : Math.min(options.targetTokens !== undefined ? options.targetTokens : DEFAULT_TARGET_TOKENS, MAX_CHUNK_TOKENS);
  const overlapTokens = options.overlapTokens !== undefined ? options.overlapTokens : DEFAULT_OVERLAP_TOKENS;
  const minChars = options.minChars !== undefined ? options.minChars : DEFAULT_MIN_CHARS;

  // Step 1: Clean the text
  const text = cleanText(rawText);

  // Step 2: Filter noise — text too short to embed meaningfully
  if (text.length < minChars) {
    return [];
  }

  // Step 3: If entire text fits in one chunk, return it as-is
  const totalTokens = approximateTokenCount(text);
  if (totalTokens <= targetTokens) {
    return [text];
  }

  // Step 4: Recursively split into boundary-aware segments
  const segments = recursiveSplit(text, targetTokens);

  // Step 5: Apply overlap between adjacent chunks
  const chunks = [];
  for (let i = 0; i < segments.length; i++) {
    let chunk = segments[i];

    // Prepend overlap from previous segment (not for the first chunk)
    if (i > 0 && overlapTokens > 0) {
      const overlap = getOverlapFromEnd(segments[i - 1], overlapTokens);
      if (overlap) {
        chunk = overlap + ' ' + chunk;
      }
    }

    // Enforce max ceiling after overlap is added
    if (approximateTokenCount(chunk) > MAX_CHUNK_TOKENS) {
      // Re-split the oversized chunk without overlap
      const reSplit = recursiveSplit(chunk, MAX_CHUNK_TOKENS);
      chunks.push(...reSplit);
    } else {
      chunks.push(chunk);
    }
  }

  // Step 6: Final filter — remove any chunks that fell below minimum after splitting
  return chunks.filter((c) => c.trim().length >= minChars);
}

module.exports = { chunkText, cleanText };
