/**
 * Token Counter Utility
 *
 * Approximates token counts for OpenAI embedding models.
 * Uses the standard heuristic: 1 token ≈ 4 characters for English text.
 *
 * For production accuracy, swap in tiktoken or gpt-3-encoder.
 * This approximation is sufficient for chunking decisions where
 * exact counts are not critical.
 */

const CHARS_PER_TOKEN = 4;

/**
 * Approximate the number of tokens in a text string.
 * @param {string} text - The text to estimate token count for.
 * @returns {number} Estimated token count (integer).
 */
function approximateTokenCount(text) {
  if (!text || typeof text !== 'string') return 0;
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

module.exports = { approximateTokenCount };
