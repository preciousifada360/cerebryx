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
      .select('id, chunk_text, created_at, retrieval_count, source_label', { count: 'exact' })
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
 * GET /memories/search?q=keyword&source=voice
 * Full-text keyword search across user's memory chunks.
 * Supports optional source_label filter.
 *
 * Returns: { memories: Array, total: number }
 */
router.get('/search', auth, async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { q, source } = req.query;

    if (!q || typeof q !== 'string' || q.trim().length === 0) {
      return res.status(400).json({ error: 'Search query "q" is required.' });
    }

    const searchTerm = q.trim();
    if (searchTerm.length < 2) {
      return res.status(400).json({ error: 'Search query must be at least 2 characters.' });
    }

    let query = supabase
      .from('embeddings')
      .select('id, chunk_text, created_at, retrieval_count, source_label', { count: 'exact' })
      .eq('user_id', userId)
      .ilike('chunk_text', `%${searchTerm}%`)
      .order('created_at', { ascending: false })
      .limit(50);

    // Optional source filter
    if (source && typeof source === 'string' && source.trim().length > 0) {
      query = query.eq('source_label', source.trim().toLowerCase());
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

module.exports = router;
