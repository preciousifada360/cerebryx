/**
 * Embedding Service
 *
 * Core service for generating semantic embeddings using OpenAI text-embedding-3-small (1536 dimensions)
 * and managing chunk storage in Supabase with user-scoped deduplication.
 */

const { supabase } = require('../config/db');
const { openai } = require('../config/openai');
const { chunkText, cleanText } = require('../utils/chunker');
const { chunkHash } = require('../utils/hasher');
const logger = require('../utils/logger');

// ─── Constants ──────────────────────────────────────────────────
const EMBEDDING_MODEL = process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small';
const EMBEDDING_DIMENSIONS = parseInt(process.env.OPENAI_EMBEDDING_DIMENSIONS, 10) || 1536;
const MAX_RETRIES = 3;
const INITIAL_BACKOFF_MS = 1000;

/**
 * Delay execution for a specified duration.
 * @param {number} ms - Milliseconds to sleep.
 * @returns {Promise<void>}
 */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Generate embedding vector for a single piece of text with retry logic.
 *
 * @param {string} text - The input text.
 * @param {number} [attempt=1] - Current retry attempt index.
 * @returns {Promise<number[]>} The 1536-dimension float array vector.
 */
async function generateEmbedding(text, attempt = 1) {
  if (!text || typeof text !== 'string') {
    throw new Error('generateEmbedding requires non-empty string input');
  }

  try {
    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: text,
      dimensions: EMBEDDING_DIMENSIONS,
    });

    if (!response.data || response.data.length === 0 || !response.data[0].embedding) {
      throw new Error('Invalid response structure from OpenAI Embeddings API');
    }

    return response.data[0].embedding;
  } catch (error) {
    logger.warn(
      { err: error.message, attempt, textLength: text.length },
      `OpenAI Embedding API attempt ${attempt} failed`
    );

    if (attempt < MAX_RETRIES) {
      const delay = INITIAL_BACKOFF_MS * Math.pow(2, attempt - 1);
      await sleep(delay);
      return generateEmbedding(text, attempt + 1);
    }

    logger.error(
      { err: error.message, model: EMBEDDING_MODEL },
      'OpenAI Embedding API failed permanently after maximum retries'
    );
    throw new Error(`Embedding generation failed: ${error.message}`);
  }
}

/**
 * Generate embeddings for multiple text blocks in a single API call (batch mode) with retry logic.
 *
 * @param {string[]} texts - Array of chunk texts.
 * @param {number} [attempt=1] - Current retry attempt index.
 * @returns {Promise<number[][]>} Array of float array vectors.
 */
async function generateEmbeddingsBatch(texts, attempt = 1) {
  if (!Array.isArray(texts) || texts.length === 0) {
    return [];
  }

  try {
    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: texts,
      dimensions: EMBEDDING_DIMENSIONS,
    });

    if (!response.data || response.data.length !== texts.length) {
      throw new Error('Mismatch or invalid response structure from batch OpenAI Embeddings API');
    }

    // Sort response data in order of input index
    const sortedEmbeddings = response.data
      .sort((a, b) => a.index - b.index)
      .map((item) => item.embedding);

    return sortedEmbeddings;
  } catch (error) {
    logger.warn(
      { err: error.message, attempt, batchSize: texts.length },
      `Batch OpenAI Embedding API attempt ${attempt} failed`
    );

    if (attempt < MAX_RETRIES) {
      const delay = INITIAL_BACKOFF_MS * Math.pow(2, attempt - 1);
      await sleep(delay);
      return generateEmbeddingsBatch(texts, attempt + 1);
    }

    logger.error(
      { err: error.message, model: EMBEDDING_MODEL },
      'Batch OpenAI Embedding API failed permanently after maximum retries'
    );
    throw new Error(`Batch embedding generation failed: ${error.message}`);
  }
}

/**
 * High-level service method to ingest, clean, chunk, hash, dedup, and store raw text.
 * Handles single or multiple chunking pipelines efficiently using batch DB queries.
 *
 * @param {string} userId - UUID of the owner.
 * @param {string} text - Raw input text (can be any length).
 * @param {Object} [options={}] - Options.
 * @param {string} [options.messageId] - Optional associated chat message UUID.
 * @param {string} [options.sourceLabel] - Origin tag: 'chat', 'voice', 'upload', etc.
 * @returns {Promise<{ stored: number, skipped: number }>} Counts of chunks saved or skipped.
 */
async function processAndStoreText(userId, text, options = {}) {
  const { messageId = null, sourceLabel = null } = options;

  if (!userId) {
    throw new Error('processAndStoreText requires a userId');
  }

  if (!text || typeof text !== 'string') {
    return { stored: 0, skipped: 0 };
  }

  // 1. Pre-process and chunk the text
  const isVoice = sourceLabel === 'voice';
  const chunks = chunkText(text, { isVoice, ...options.chunkOptions });

  if (chunks.length === 0) {
    logger.debug({ userId, sourceLabel }, 'Text input yielded 0 chunks (noise filtered)');
    return { stored: 0, skipped: 0 };
  }

  // 2. Map chunks to their hashes and construct object structures
  const chunkObjects = chunks.map((chunkTextVal) => {
    const hash = chunkHash(userId, chunkTextVal);
    return {
      chunkText: chunkTextVal,
      hash,
    };
  });

  const uniqueHashes = [...new Set(chunkObjects.map((c) => c.hash))];

  try {
    // 3. Batch deduplication check: Query database for existing hashes for this user
    const { data: existingRecords, error: queryError } = await supabase
      .from('embeddings')
      .select('chunk_hash')
      .eq('user_id', userId)
      .in('chunk_hash', uniqueHashes);

    if (queryError) {
      logger.error({ err: queryError.message, userId }, 'Deduplication query failed in Supabase');
      throw new Error(`Deduplication check failed: ${queryError.message}`);
    }

    const existingHashSet = new Set(
      existingRecords ? existingRecords.map((r) => r.chunk_hash) : []
    );

    // Filter out chunks that already exist in database for this user
    const newChunks = chunkObjects.filter((c) => !existingHashSet.has(c.hash));
    const skippedCount = chunkObjects.length - newChunks.length;

    if (newChunks.length === 0) {
      logger.debug(
        { userId, total: chunkObjects.length, skipped: skippedCount },
        'All chunks were duplicates. Skipping embedding generation entirely.'
      );
      return { stored: 0, skipped: skippedCount };
    }

    // 4. Generate embeddings for all new chunks in a single batch API call
    logger.info(
      { userId, count: newChunks.length, skipped: skippedCount },
      `Generating embeddings for ${newChunks.length} new chunks`
    );
    const rawTexts = newChunks.map((c) => c.chunkText);
    const vectors = await generateEmbeddingsBatch(rawTexts);

    // 5. Construct database payload
    const insertPayload = newChunks.map((chunk, idx) => ({
      user_id: userId,
      message_id: messageId,
      chunk_text: chunk.chunkText,
      chunk_hash: chunk.hash,
      vector: vectors[idx],
      source_label: sourceLabel,
      retrieval_count: 0,
    }));

    // 6. Bulk insert new embeddings into Supabase
    const { error: insertError } = await supabase
      .from('embeddings')
      .insert(insertPayload);

    if (insertError) {
      // Handle rare race condition where duplicate hashes still try to insert
      if (insertError.code === '23505') {
        logger.warn(
          { err: insertError.message, userId },
          'Unique constraint violation on bulk insert, falling back to sequential retry...'
        );

        // Fallback to sequential insertion to safely skip duplicate keys
        let storedSuccessfully = 0;
        for (const record of insertPayload) {
          const { error: singleInsertError } = await supabase
            .from('embeddings')
            .insert(record);

          if (!singleInsertError) {
            storedSuccessfully++;
          } else if (singleInsertError.code !== '23505') {
            // Re-throw if it is some other DB issue
            logger.error({ err: singleInsertError.message }, 'Failed single insert fallback');
            throw new Error(`Database save failure: ${singleInsertError.message}`);
          }
        }

        return {
          stored: storedSuccessfully,
          skipped: chunkObjects.length - storedSuccessfully,
        };
      }

      logger.error({ err: insertError.message, userId }, 'Bulk embedding insert failed');
      throw new Error(`Failed to store embeddings: ${insertError.message}`);
    }

    logger.debug(
      { userId, stored: newChunks.length, skipped: skippedCount },
      'Successfully stored new embeddings'
    );

    return {
      stored: newChunks.length,
      skipped: skippedCount,
    };
  } catch (error) {
    logger.error(
      { err: error.message, userId },
      'Error processing and storing text in embedding service'
    );
    throw error;
  }
}

module.exports = {
  generateEmbedding,
  generateEmbeddingsBatch,
  processAndStoreText,
};
