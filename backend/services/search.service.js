/**
 * Semantic Search Service — Enhanced (GEMINI-18)
 *
 * Implements CLAUDE-07 retrieval quality improvements:
 *   1. Keyword Reranking — boosts chunks containing exact query terms
 *   2. Adaptive Similarity Threshold — lowers floor for short/proper-noun queries
 *   3. Query Expansion — generates alternative phrasings via Gemini flash-lite
 *
 * Pipeline: expand queries → multi-vector search → merge → keyword rerank → dedup → compress → return
 */

const { supabase } = require('../config/db');
const { generateEmbedding } = require('./embedding.service');
const { getModel } = require('../config/gemini');
const { approximateTokenCount } = require('../utils/tokenCounter');
const { withRetry } = require('../utils/retry');
const logger = require('../utils/logger');

// ─── Search Configuration Defaults ──────────────────────────────
const DEFAULT_MIN_SIMILARITY = parseFloat(process.env.SEARCH_MIN_SIMILARITY) || 0.75;
const DEFAULT_MAX_RESULTS = parseInt(process.env.SEARCH_MAX_RESULTS, 10) || 20; // Increased from 10→20 for reranking headroom
const DEFAULT_CONTEXT_MAX_TOKENS = parseInt(process.env.CONTEXT_MAX_TOKENS, 10) || 2000;

// Whether to enable query expansion (costs 1 extra Gemini call + 2 embedding calls per query)
const ENABLE_QUERY_EXPANSION = process.env.ENABLE_QUERY_EXPANSION !== 'false'; // Enabled by default

// ─── Stopwords for keyword reranking ────────────────────────────
// Common English function words that should NOT count as "significant" query terms.
// These inflate keyword match scores without providing retrieval signal.
const STOPWORDS = new Set([
  'what', 'where', 'when', 'who', 'how', 'why',
  'is', 'are', 'was', 'were', 'do', 'does', 'did',
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on',
  'at', 'to', 'for', 'of', 'with', 'by', 'from',
  'my', 'i', 'me', 'we', 'you', 'it', 'that', 'this',
  'about', 'can', 'will', 'just', 'have', 'has', 'had',
  'been', 'be', 'not', 'no', 'if', 'then', 'so',
  'all', 'any', 'some', 'more', 'also', 'very',
  'there', 'here', 'up', 'out', 'would', 'should', 'could',
]);


// ─── Keyword Extraction ─────────────────────────────────────────

/**
 * Extract significant terms from a query by lowercasing, splitting on non-alpha,
 * and filtering out stopwords and very short tokens.
 *
 * @param {string} queryText - Raw user query string.
 * @returns {string[]} Array of significant lowercase terms.
 */
function extractSignificantTerms(queryText) {
  if (!queryText) return [];

  return queryText
    .toLowerCase()
    .split(/[^a-z0-9]+/)      // Split on non-alphanumeric characters
    .filter((term) => term.length > 1 && !STOPWORDS.has(term));
}


// ─── Keyword Reranking (CLAUDE-07 Recommendation 1) ─────────────

/**
 * Reranks vector search results by combining vector similarity (70%) with
 * keyword term-coverage score (30%). Chunks that contain exact query keywords
 * get boosted even if their vector similarity is mediocre.
 *
 * @param {string} queryText - Raw user query.
 * @param {Array} results - Array of search result objects (must have .similarity and .chunk_text).
 * @returns {Array} Re-sorted results with .combinedScore added.
 */
function rerankWithKeywords(queryText, results) {
  const queryTerms = extractSignificantTerms(queryText);

  // If no significant terms (e.g., query is all stopwords), skip reranking
  if (queryTerms.length === 0) {
    logger.debug('Keyword reranker: no significant terms — skipping reranking');
    return results;
  }

  for (const result of results) {
    const chunkLower = result.chunk_text.toLowerCase();

    // Count how many query terms appear anywhere in the chunk text
    let matchCount = 0;
    for (const term of queryTerms) {
      if (chunkLower.includes(term)) {
        matchCount++;
      }
    }

    // Keyword coverage: 0.0 (no terms found) to 1.0 (all terms found)
    const keywordScore = matchCount / queryTerms.length;

    // Combined score: 70% vector similarity + 30% keyword match
    // This preserves semantic ranking as the primary signal while boosting keyword hits
    result.combinedScore = (0.7 * result.similarity) + (0.3 * keywordScore);
  }

  // Re-sort by combined score (descending) — highest relevance first
  results.sort((a, b) => b.combinedScore - a.combinedScore);

  logger.debug(
    { queryTerms, resultCount: results.length },
    `Keyword reranker applied: ${queryTerms.length} significant terms scored across ${results.length} candidates`
  );

  return results;
}


// ─── Adaptive Similarity Threshold (CLAUDE-07 Recommendation 2) ─

/**
 * Dynamically adjusts the minimum similarity threshold based on query length.
 *
 * Short queries (1-2 words) produce sparser embeddings that naturally yield lower
 * cosine similarity against dense document chunks. Lowering the floor for these
 * queries rescues valid matches that would otherwise be filtered out.
 *
 * The keyword reranker (applied downstream) ensures any low-similarity noise
 * that sneaks through gets pushed down in the rankings.
 *
 * @param {string} queryText - Raw user query string.
 * @param {number} baseThreshold - Base similarity threshold (default from env).
 * @returns {number} Adjusted similarity threshold.
 */
function getAdaptiveSimilarity(queryText, baseThreshold) {
  const wordCount = queryText.trim().split(/\s+/).length;

  if (wordCount <= 2) {
    // Very short queries: "Sarah?", "budget Q3" — high embedding sparsity
    const adjusted = Math.max(0.55, baseThreshold - 0.15);
    logger.debug({ wordCount, base: baseThreshold, adjusted }, 'Adaptive threshold: short query → lowered floor');
    return adjusted;
  }

  if (wordCount <= 5) {
    // Medium queries: "What did Sarah say?" — moderate reduction
    const adjusted = Math.max(0.60, baseThreshold - 0.08);
    logger.debug({ wordCount, base: baseThreshold, adjusted }, 'Adaptive threshold: medium query → slight reduction');
    return adjusted;
  }

  // Full sentence queries — threshold is calibrated for these
  return baseThreshold;
}


// ─── Near-Duplicate Detection ────────────────────────────────────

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


// ─── Query Expansion (CLAUDE-07 Recommendation 3) ───────────────

/**
 * Generates 2 alternative phrasings of a user query using Gemini flash-lite.
 * These expansions capture vocabulary mismatches (e.g., "pricing" → "cost", "budget").
 *
 * Cost: ~$0.000003 per call (flash-lite, ~50 output tokens).
 * Latency: ~150–300ms (masked by overall AI response generation time).
 *
 * @param {string} queryText - Original user query.
 * @returns {Promise<string[]>} Array of [original, alt1, alt2].
 */
async function expandQuery(queryText) {
  try {
    const model = getModel();

    const prompt = `Given this search query, generate exactly 2 alternative phrasings that someone might use to find the same information in their personal notes.
Return ONLY the 2 alternatives, one per line, no numbering, no explanation.

Query: "${queryText}"`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);
    let result;
    try {
      result = await withRetry(
        () => model.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            maxOutputTokens: 60,
            temperature: 0.3,
          },
        }, { signal: controller.signal }),
        'Gemini query expansion'
      );
    } finally {
      clearTimeout(timeoutId);
    }

    if (!result || !result.response) {
      logger.warn('Query expansion: empty Gemini response — falling back to original query only');
      return [queryText];
    }

    const alternatives = result.response.text()
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && line.length < 200)
      .slice(0, 2); // Hard cap at 2 expansions

    logger.debug(
      { original: queryText, expansions: alternatives },
      `Query expansion generated ${alternatives.length} alternatives`
    );

    return [queryText, ...alternatives];
  } catch (err) {
    // Query expansion is non-critical — degrade gracefully to original query
    logger.warn({ err: err.message }, 'Query expansion failed — using original query only');
    return [queryText];
  }
}


// ─── Core Search Function ────────────────────────────────────────

/**
 * Query user's memories using enhanced semantic vector similarity.
 *
 * Pipeline:
 *   1. Expand query (optional) → generate alternative phrasings
 *   2. Generate embeddings for all query variants (parallelized)
 *   3. Run pgvector search for each variant (parallelized)
 *   4. Merge results by chunk ID (keep highest similarity)
 *   5. Keyword rerank — boost chunks containing exact query terms
 *   6. Deduplicate — filter chunks with >80% bigram overlap
 *   7. Compress — greedily fill token budget from highest-ranked
 *   8. Increment retrieval counts (async, fire-and-forget)
 *
 * @param {string} userId - UUID of the owner.
 * @param {string} queryText - Natural language query string.
 * @param {Object} [options={}] - Search constraints.
 * @param {number} [options.limit] - Max raw database matches per query variant.
 * @param {number} [options.minSimilarity] - Base similarity threshold (overrides env).
 * @param {number} [options.contextMaxTokens] - Token ceiling for compression.
 * @param {boolean} [options.expand] - Whether to enable query expansion (defaults to env setting).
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

  const startTime = Date.now();
  const limit = options.limit || DEFAULT_MAX_RESULTS;
  const baseMinSimilarity = options.minSimilarity !== undefined ? options.minSimilarity : DEFAULT_MIN_SIMILARITY;
  const contextMaxTokens = options.contextMaxTokens || DEFAULT_CONTEXT_MAX_TOKENS;
  const shouldExpand = options.expand !== undefined ? options.expand : ENABLE_QUERY_EXPANSION;

  try {
    // Step 1: Adaptive similarity threshold (CLAUDE-07 Rec 2)
    const adaptiveThreshold = getAdaptiveSimilarity(queryText, baseMinSimilarity);

    // Step 2: Query expansion (CLAUDE-07 Rec 3)
    // Generate alternative phrasings to catch vocabulary mismatches
    let queryVariants;
    if (shouldExpand) {
      queryVariants = await expandQuery(queryText);
    } else {
      queryVariants = [queryText];
    }

    logger.debug(
      { userId, variants: queryVariants.length, threshold: adaptiveThreshold },
      'Starting multi-variant search...'
    );

    // Step 3: Generate embeddings for all query variants in parallel
    const embeddingPromises = queryVariants.map((variant) => generateEmbedding(variant));
    const queryVectors = await Promise.all(embeddingPromises);

    // Step 4: Run pgvector search for each variant in parallel (user-scoped by RPC)
    const searchPromises = queryVectors.map((vector) =>
      supabase.rpc('search_memories', {
        p_user_id: userId,
        p_query_vector: vector,
        p_limit: limit,
        p_min_similarity: adaptiveThreshold,
      })
    );
    const searchResults = await Promise.all(searchPromises);

    // Step 5: Merge results across variants — keep highest similarity per chunk ID
    const mergedMap = new Map();
    let totalRawCandidates = 0;

    for (let i = 0; i < searchResults.length; i++) {
      const { data: rawResults, error: rpcError } = searchResults[i];

      if (rpcError) {
        logger.error(
          { err: rpcError.message, userId, variant: queryVariants[i] },
          'Supabase RPC search_memories failed for variant'
        );
        continue; // Don't fail entire search if one variant fails
      }

      if (!rawResults) continue;
      totalRawCandidates += rawResults.length;

      for (const row of rawResults) {
        const existing = mergedMap.get(row.id);
        if (!existing || row.similarity > existing.similarity) {
          mergedMap.set(row.id, row);
        }
      }
    }

    // Sort merged results by similarity (descending)
    let mergedResults = Array.from(mergedMap.values());
    mergedResults.sort((a, b) => b.similarity - a.similarity);

    const totalFound = mergedResults.length;
    logger.debug(
      { userId, totalRawCandidates, uniqueAfterMerge: totalFound, variants: queryVariants.length },
      `Search merge: ${totalRawCandidates} raw candidates → ${totalFound} unique chunks`
    );

    if (totalFound === 0) {
      return {
        results: [],
        totalFound: 0,
        tokenEstimate: 0,
      };
    }

    // Step 6: Keyword reranking (CLAUDE-07 Rec 1)
    // Combine vector similarity (70%) with keyword coverage (30%) and re-sort
    mergedResults = rerankWithKeywords(queryText, mergedResults);

    // Step 7: Deduplicate results
    // Iterate in order of highest combined score and skip lower-ranked
    // chunks that overlap >80% with any already-selected chunk.
    const dedupedResults = [];
    for (const rawChunk of mergedResults) {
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

    // Step 8: Compress context
    // Greedily add chunks starting from highest combined score until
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
          'Search context compressor trimmed lowest-ranked chunk due to token budget limits'
        );
        break;
      }
    }

    // Step 9: Increment retrieval count asynchronously in the background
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

    // Step 10: Return formatted structure
    const results = compressedResults.map((c) => ({
      id: c.id,
      chunk_text: c.chunk_text,
      similarity: c.similarity,
      combinedScore: c.combinedScore || c.similarity,
      created_at: c.created_at,
      source_label: c.source_label,
    }));

    const latencyMs = Date.now() - startTime;
    logger.info(
      {
        userId,
        returnedCount: results.length,
        totalRawCandidates,
        uniqueAfterMerge: totalFound,
        afterDedup: dedupedResults.length,
        tokenEstimate: currentTokenCount,
        queryVariants: queryVariants.length,
        adaptiveThreshold,
        latencyMs,
      },
      `Enhanced search completed in ${latencyMs}ms: ${totalRawCandidates} raw → ${totalFound} unique → ${dedupedResults.length} deduped → ${results.length} returned (${currentTokenCount} tokens)`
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
  extractSignificantTerms,
  rerankWithKeywords,
  getAdaptiveSimilarity,
  expandQuery,
};
