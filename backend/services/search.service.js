/**
 * Semantic Search Service
 *
 * Provides user-scoped vector search across ingested memory chunks.
 * Handles query embedding generation, pgvector similarity matching,
 * chunk-level deduplication, context token budget compression, and
 * retrieval count tracking.
 */

const { supabase } = require('../config/db');
const { generateEmbedding } = require('./embedding.service');
const { approximateTokenCount } = require('../utils/tokenCounter');
const logger = require('../utils/logger');

// ─── Search Configuration Defaults ──────────────────────────────
const DEFAULT_MIN_SIMILARITY = parseFloat(process.env.SEARCH_MIN_SIMILARITY) || 0.75;
const DEFAULT_MAX_RESULTS = parseInt(process.env.SEARCH_MAX_RESULTS, 10) || 10;
const DEFAULT_CONTEXT_MAX_TOKENS = parseInt(process.env.CONTEXT_MAX_TOKENS, 10) || 2000;

/**
 * Calculates character-level overlap ratio between two strings using character bigrams.
 * Bigram Jaccard overlap: Intersection / Min(Size1, Size2).
 * Returns a ratio between 0.0 and 1.0.
 *
 * @param {string} str1 - First string.
 * @param {string} str2 - Second string.
 * @returns {number} Overlap coefficient (0 to 1).
 */
function calculateOverlapRatio(str1, str2) {
  if (!str1 || !str2) return 0;

  const getBigrams = (str) => {
    const cleaned = str.toLowerCase().replace(/\s+/g, '');
    const bigrams = new Set();
    for (let i = 0; i < cleaned.length - 1; i++) {
      bigrams.add(cleaned.substring(i, i + 2));
    }
    return bigrams;
  };

  const b1 = getBigrams(str1);
  const b2 = getBigrams(str2);

  if (b1.size === 0 || b2.size === 0) return 0;

  let intersection = 0;
  for (const bigram of b2) {
    if (b1.has(bigram)) {
      intersection++;
    }
  }

  // Overlap ratio relative to the smaller of the two sets
  return intersection / Math.min(b1.size, b2.size);
}

/**
 * Query user's memories using semantic vector similarity.
 *
 * @param {string} userId - UUID of the owner.
 * @param {string} queryText - Natural language query string.
 * @param {Object} [options={}] - Search constraints.
 * @param {number} [options.limit] - Max raw database matches to retrieve.
 * @param {number} [options.minSimilarity] - Similarity threshold.
 * @param {number} [options.contextMaxTokens] - Token ceiling for compression.
 * @returns {Promise<{ results: Array, totalFound: number, tokenEstimate: number }>}
 */
async function searchMemories(userId, queryText, options = {}) {
  if (!userId) {
    throw new Error('searchMemories requires a userId');
  }

  if (!queryText || typeof queryText !== 'string' || !queryText.trim()) {
    return {
      results: [],
      totalFound: 0,
      tokenEstimate: 0,
    };
  }

  const limit = options.limit || DEFAULT_MAX_RESULTS;
  const minSimilarity = options.minSimilarity !== undefined ? options.minSimilarity : DEFAULT_MIN_SIMILARITY;
  const contextMaxTokens = options.contextMaxTokens || DEFAULT_CONTEXT_MAX_TOKENS;

  try {
    // Step 1: Generate query embedding
    logger.debug({ userId, queryLength: queryText.length }, 'Generating query embedding for search...');
    const queryVector = await generateEmbedding(queryText);

    // Step 2: Call Supabase search memories RPC function (user-scoped by DB schema definition)
    logger.debug({ userId, minSimilarity, limit }, 'Querying Supabase pgvector search_memories RPC...');
    const { data: rawResults, error: rpcError } = await supabase.rpc('search_memories', {
      p_user_id: userId,
      p_query_vector: queryVector,
      p_limit: limit,
      p_min_similarity: minSimilarity,
    });

    if (rpcError) {
      logger.error({ err: rpcError.message, userId }, 'Supabase RPC search_memories failed');
      throw new Error(`Vector search failed: ${rpcError.message}`);
    }

    const totalFound = rawResults ? rawResults.length : 0;
    logger.debug({ userId, totalFound }, `Vector search returned ${totalFound} raw candidate chunks`);

    if (totalFound === 0) {
      return {
        results: [],
        totalFound: 0,
        tokenEstimate: 0,
      };
    }

    // Step 3: Deduplicate results
    // Iterate in order of highest similarity (already sorted by RPC) and skip lower-ranked
    // chunks that overlap >80% with any already-selected chunk.
    const dedupedResults = [];
    for (const rawChunk of rawResults) {
      let isDuplicate = false;

      for (const selected of dedupedResults) {
        const overlap = calculateOverlapRatio(selected.chunk_text, rawChunk.chunk_text);
        if (overlap > 0.8) {
          isDuplicate = true;
          logger.debug(
            { id: rawChunk.id, overlapScore: overlap.toFixed(2) },
            'Deduplicator filtered chunk due to high overlap with a higher-ranked result'
          );
          break;
        }
      }

      if (!isDuplicate) {
        dedupedResults.push(rawChunk);
      }
    }

    // Step 4: Compress context
    // Greedily add chunks starting from highest similarity (start of array) until
    // adding another chunk would exceed contextMaxTokens.
    const compressedResults = [];
    let currentTokenCount = 0;

    for (const chunk of dedupedResults) {
      const chunkTokens = approximateTokenCount(chunk.chunk_text);

      if (currentTokenCount + chunkTokens <= contextMaxTokens) {
        compressedResults.push(chunk);
        currentTokenCount += chunkTokens;
      } else {
        logger.debug(
          { id: chunk.id, chunkTokens, currentTokenCount, max: contextMaxTokens },
          'Search context compressor trimmed lowest-similarity chunk due to token budget limits'
        );
        // Trim remaining lower-similarity matches
        break;
      }
    }

    // Step 5: Increment retrieval count asynchronously in the background
    const finalIds = compressedResults.map((c) => c.id);
    if (finalIds.length > 0) {
      supabase.rpc('increment_retrieval_count', { p_ids: finalIds })
        .then(({ error }) => {
          if (error) {
            logger.warn({ err: error.message, finalIds }, 'Failed to increment retrieval counts in background');
          } else {
            logger.debug({ count: finalIds.length }, 'Successfully incremented retrieval counts');
          }
        })
        .catch((err) => {
          logger.warn({ err: err.message }, 'Retrieval count increment triggered uncaught warning');
        });
    }

    // Step 6: Return formatted structure
    const results = compressedResults.map((c) => ({
      id: c.id,
      chunk_text: c.chunk_text,
      similarity: c.similarity,
      created_at: c.created_at,
      source_label: c.source_label,
    }));

    logger.info(
      { userId, returnedCount: results.length, totalFound, tokenEstimate: currentTokenCount },
      `Semantic search completed: returned ${results.length} memories`
    );

    return {
      results,
      totalFound,
      tokenEstimate: currentTokenCount,
    };
  } catch (error) {
    logger.error({ err: error.message, userId }, 'Error executing searchMemories service');
    throw error;
  }
}

module.exports = {
  searchMemories,
  calculateOverlapRatio,
};
