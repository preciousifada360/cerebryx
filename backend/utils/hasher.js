/**
 * Chunk Hash Utility
 *
 * Generates deterministic SHA-256 hashes for deduplication of text chunks.
 * Hash is scoped per-user to allow identical text from different users
 * without collision in the UNIQUE index.
 */

const crypto = require('crypto');

/**
 * Generate a SHA-256 hash from userId + chunkText.
 * This forms the deduplication key in the embeddings table.
 *
 * @param {string} userId - The user's UUID.
 * @param {string} chunkText - The chunk text to hash.
 * @returns {string} Hex-encoded SHA-256 hash string.
 */
function chunkHash(userId, chunkText) {
  if (!userId || !chunkText) {
    throw new Error('chunkHash requires both userId and chunkText');
  }

  return crypto
    .createHash('sha256')
    .update(`${userId}:${chunkText}`)
    .digest('hex');
}

module.exports = { chunkHash };
