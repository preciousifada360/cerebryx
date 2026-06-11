/**
 * Memory Routes — memory.routes.js
 *
 * GET /memories — Retrieves all memories (embeddings) for the authenticated user, ordered by created_at DESC.
 * DELETE /memories/:id — Deletes a specific memory chunk after verifying ownership.
 */

const express = require('express');
const { supabase } = require('../config/db');
const auth = require('../middleware/auth');
const logger = require('../utils/logger');
const { generateEmbedding } = require('../services/embedding.service');
const { searchMemories } = require('../services/search.service');

const router = express.Router();

/**
 * GET /memories
 * Retrieves all stored memory chunks for the authenticated user.
 *
 * Returns: { memories: Array, total: number }
 */
router.get('/', auth, async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const { data: memories, error, count } = await supabase
      .from('embeddings')
      .select('id, chunk_text, created_at, retrieval_count, source_label, tags', { count: 'exact' })
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      logger.error({ err: error.message, userId }, 'Database error fetching memories');
      return res.status(500).json({ error: 'Database error fetching memories.' });
    }

    return res.status(200).json({
      memories: memories || [],
      total: count !== null ? count : (memories ? memories.length : 0),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /memories/tags
 * Returns all distinct tags used by the authenticated user, sorted by frequency.
 *
 * Returns: { tags: Array<{ label: string, count: number }> }
 */
router.get('/tags', auth, async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const { data: memories, error } = await supabase
      .from('embeddings')
      .select('tags')
      .eq('user_id', userId)
      .not('tags', 'is', null);

    if (error) {
      logger.error({ err: error.message, userId }, 'Error fetching tags');
      return res.status(500).json({ error: 'Failed to fetch tags.' });
    }

    // Flatten and count all tags
    const tagCounts = {};
    (memories || []).forEach((m) => {
      (m.tags || []).forEach((tag) => {
        if (tag) tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    });

    const tags = Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([label, count]) => ({ label, count }));

    return res.status(200).json({ tags });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /memories/search?q=keyword&source=voice&tag=work
 * Full-text keyword search across user's memory chunks.
 * Supports optional source_label and tag filters.
 *
 * Returns: { memories: Array, total: number }
 */
router.get('/search', auth, async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { q, source, tag } = req.query;

    if (!q || typeof q !== 'string' || q.trim().length === 0) {
      return res.status(400).json({ error: 'Search query "q" is required.' });
    }

    const searchTerm = q.trim();
    if (searchTerm.length < 2) {
      return res.status(400).json({ error: 'Search query must be at least 2 characters.' });
    }

    let query = supabase
      .from('embeddings')
      .select('id, chunk_text, created_at, retrieval_count, source_label, tags', { count: 'exact' })
      .eq('user_id', userId)
      .ilike('chunk_text', `%${searchTerm}%`)
      .order('created_at', { ascending: false })
      .limit(50);

    // Optional source filter
    if (source && typeof source === 'string' && source.trim().length > 0) {
      query = query.eq('source_label', source.trim().toLowerCase());
    }

    // Optional tag filter (Postgres array contains)
    if (tag && typeof tag === 'string' && tag.trim().length > 0) {
      query = query.contains('tags', [tag.trim().toLowerCase()]);
    }

    const { data: memories, error, count } = await query;

    if (error) {
      logger.error({ err: error.message, userId, searchTerm }, 'Database error searching memories');
      return res.status(500).json({ error: 'Database error searching memories.' });
    }

    return res.status(200).json({
      memories: memories || [],
      total: count !== null ? count : (memories ? memories.length : 0),
    });
  } catch (err) {
    next(err);
  }
});

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * GET /memories/:id/related
 * Returns up to 3 semantically similar memory chunks to the given memory.
 * Uses the memory's own text as the search query against pgvector.
 *
 * Returns: { related: Array }
 */
router.get('/:id/related', auth, async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    if (!UUID_REGEX.test(id)) {
      return res.status(400).json({ error: 'Invalid Memory ID format.' });
    }

    // Fetch the source memory
    const { data: source, error: fetchErr } = await supabase
      .from('embeddings')
      .select('id, chunk_text')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (fetchErr || !source) {
      return res.status(404).json({ error: 'Memory not found or access denied.' });
    }

    // Run semantic search with the source text — exclude the memory itself
    const searchRes = await searchMemories(userId, source.chunk_text, { limit: 4 });
    const related = (searchRes.results || [])
      .filter((m) => m.id !== id)
      .slice(0, 3)
      .map((m) => ({
        id: m.id,
        snippet: m.chunk_text.substring(0, 120),
        created_at: m.created_at,
        source_label: m.source_label,
      }));

    return res.status(200).json({ related });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /memories/:id
 * Edits the text of a memory chunk. Re-generates embedding for the updated text.
 *
 * Body: { text: string }
 * Returns: { message: string }
 */
router.patch('/:id', auth, async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;
    const { text } = req.body;

    if (!UUID_REGEX.test(id)) {
      return res.status(400).json({ error: 'Invalid Memory ID format.' });
    }

    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return res.status(400).json({ error: 'Text must be a non-empty string.' });
    }

    if (text.length > 10000) {
      return res.status(400).json({ error: 'Edited text cannot exceed 10,000 characters.' });
    }

    // Verify ownership
    const { data: existing, error: fetchErr } = await supabase
      .from('embeddings')
      .select('id')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (fetchErr || !existing) {
      return res.status(404).json({ error: 'Memory not found or access denied.' });
    }

    // Re-generate embedding for the updated text
    const newEmbedding = await generateEmbedding(text.trim());

    const { error: updateErr } = await supabase
      .from('embeddings')
      .update({
        chunk_text: text.trim(),
        embedding: newEmbedding,
      })
      .eq('id', id)
      .eq('user_id', userId);

    if (updateErr) {
      logger.error({ err: updateErr.message, id, userId }, 'Database error updating memory');
      return res.status(500).json({ error: 'Failed to update memory.' });
    }

    logger.info({ id, userId }, 'Memory updated successfully');
    return res.status(200).json({ message: 'Memory updated successfully.' });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /memories/:id
 * Deletes a memory chunk. Enforces ownership check.
 *
 * Returns: { message: string }
 */
router.delete('/:id', auth, async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ error: 'Memory ID is required.' });
    }

    if (!UUID_REGEX.test(id)) {
      return res.status(400).json({ error: 'Invalid Memory ID format. Must be a valid UUID.' });
    }

    // Verify ownership and delete in one database query
    const { data, error } = await supabase
      .from('embeddings')
      .delete()
      .eq('id', id)
      .eq('user_id', userId)
      .select();

    if (error) {
      logger.error({ err: error.message, id, userId }, 'Database error deleting memory');
      return res.status(500).json({ error: 'Database error deleting memory.' });
    }

    if (!data || data.length === 0) {
      logger.warn({ id, userId }, 'Attempted to delete non-existent or unauthorized memory');
      return res.status(404).json({ error: 'Memory not found or access denied.' });
    }

    logger.info({ id, userId }, 'Memory deleted successfully');
    return res.status(200).json({ message: 'Memory deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /memories/brief
 * Returns up to 3 memories due for spaced-repetition review today.
 * Ordered by next_review_at ASC (most overdue first).
 * Falls back to most recent memories if no reviews are due.
 *
 * Returns: { memories: Array, dueCount: number }
 */
router.get('/brief', auth, async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const now = new Date().toISOString();

    // Primary: memories due for review today
    const { data: dueMemories, error: dueError } = await supabase
      .from('embeddings')
      .select('id, chunk_text, created_at, source_label, next_review_at, review_interval')
      .eq('user_id', userId)
      .lte('next_review_at', now)
      .order('next_review_at', { ascending: true })
      .limit(3);

    if (dueError) {
      logger.error({ err: dueError.message, userId }, 'Error fetching due memories for brief');
    }

    let memories = dueMemories || [];

    // Fallback: if fewer than 3 due, pad with recent memories
    if (memories.length < 3) {
      const excludeIds = memories.map((m) => m.id);
      const { data: recentMemories } = await supabase
        .from('embeddings')
        .select('id, chunk_text, created_at, source_label, next_review_at, review_interval')
        .eq('user_id', userId)
        .not('id', 'in', `(${excludeIds.length ? excludeIds.join(',') : '00000000-0000-0000-0000-000000000000'})`)
        .order('created_at', { ascending: false })
        .limit(3 - memories.length);

      memories = [...memories, ...(recentMemories || [])];
    }

    return res.status(200).json({
      memories,
      dueCount: dueMemories?.length || 0,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * SM-2 Spaced Repetition Scheduler
 *
 * Interval ladder (days): 1 → 3 → 7 → 14 → 30
 * quality=1 (remembered): advance to next interval
 * quality=0 (forgot/skipped): reset to 1 day
 *
 * @param {number} currentInterval - Current interval in days
 * @param {number} quality - 1 = remembered, 0 = forgot
 * @returns {{ nextInterval: number, nextReviewAt: Date }}
 */
function sm2Schedule(currentInterval, quality) {
  const LADDER = [1, 3, 7, 14, 30];
  let nextInterval;

  if (quality === 0) {
    nextInterval = 1; // Reset
  } else {
    const currentIdx = LADDER.indexOf(currentInterval);
    if (currentIdx === -1 || currentIdx >= LADDER.length - 1) {
      nextInterval = 30; // Cap at 30 days
    } else {
      nextInterval = LADDER[currentIdx + 1];
    }
  }

  const nextReviewAt = new Date();
  nextReviewAt.setDate(nextReviewAt.getDate() + nextInterval);

  return { nextInterval, nextReviewAt };
}

/**
 * POST /memories/:id/reviewed
 * Marks a memory as reviewed and schedules the next review via SM-2.
 *
 * Body: { quality: 0 | 1 }  — 1 = remembered, 0 = forgot / skipped
 * Returns: { nextReviewAt: string, nextIntervalDays: number }
 */
router.post('/:id/reviewed', auth, async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;
    const { quality = 1 } = req.body; // default: remembered

    if (!UUID_REGEX.test(id)) {
      return res.status(400).json({ error: 'Invalid Memory ID format.' });
    }

    if (quality !== 0 && quality !== 1) {
      return res.status(400).json({ error: 'quality must be 0 (forgot) or 1 (remembered).' });
    }

    // Fetch current interval
    const { data: memory, error: fetchError } = await supabase
      .from('embeddings')
      .select('id, review_interval')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (fetchError || !memory) {
      return res.status(404).json({ error: 'Memory not found or access denied.' });
    }

    const { nextInterval, nextReviewAt } = sm2Schedule(memory.review_interval || 1, quality);

    // Update the memory with new schedule + increment retrieval_count
    const { error: updateError } = await supabase
      .from('embeddings')
      .update({
        next_review_at: nextReviewAt.toISOString(),
        review_interval: nextInterval,
        retrieval_count: supabase.rpc('increment_retrieval_count', { row_id: id }),
      })
      .eq('id', id)
      .eq('user_id', userId);

    // Fallback: retrieval_count increment via separate call if RPC not available
    if (updateError) {
      await supabase
        .from('embeddings')
        .update({
          next_review_at: nextReviewAt.toISOString(),
          review_interval: nextInterval,
        })
        .eq('id', id)
        .eq('user_id', userId);
    }

    logger.info(
      { userId, id, quality, nextInterval, nextReviewAt },
      'Memory review recorded — SM-2 scheduled'
    );

    return res.status(200).json({
      nextReviewAt: nextReviewAt.toISOString(),
      nextIntervalDays: nextInterval,
      message: quality === 1
        ? `Great! Next review in ${nextInterval} days.`
        : `Noted. You\'ll see this again tomorrow.`,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
