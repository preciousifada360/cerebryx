/**
 * Account Routes — account.routes.js (GEMINI-22)
 *
 * Implements user account and data management endpoints:
 *   - GET /account/export (plain text dump of user memories)
 *   - DELETE /account/memories (clear all memory embeddings)
 *   - DELETE /account (perm delete account & cascade delete all logs)
 */

const express = require('express');
const auth = require('../middleware/auth');
const { supabase } = require('../config/db');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * GET /account/export
 * Exports all user memories as a plain-text file.
 * Format: Each memory is separated by --- and prefixed with its date.
 */
router.get('/export', auth, async (req, res, next) => {
  try {
    const userId = req.user.userId;
    logger.info({ userId }, 'Exporting memory data for user account');

    // Fetch all stored embeddings chronologically and user email in parallel
    const [memoriesResult, userResult] = await Promise.all([
      supabase
        .from('embeddings')
        .select('chunk_text, created_at, source_label')
        .eq('user_id', userId)
        .order('created_at', { ascending: true }),
      supabase
        .from('users')
        .select('email')
        .eq('id', userId)
        .single()
    ]);

    const memories = memoriesResult.data;
    const error = memoriesResult.error;
    const userEmail = userResult.data?.email || 'Unknown User';

    if (error) {
      logger.error({ err: error.message, userId }, 'Failed to fetch memories for data export');
      throw new Error(`Data fetch failed: ${error.message}`);
    }

    if (!memories || memories.length === 0) {
      // Return a friendly text file even if empty
      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Content-Disposition', 'attachment; filename="cerebryx-export.txt"');
      return res.send(`Cerebryx Memory Export\n======================\nUser: ${userEmail}\nExport Date: ${new Date().toLocaleDateString()}\n\nNo memories found in your brain yet.`);
    }

    // Format memories chronologically
    const formattedExport = memories
      .map((memory, index) => {
        const dateStr = new Date(memory.created_at).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
        const source = memory.source_label || 'upload';
        return `[Memory #${index + 1} | Stored: ${dateStr} | Source: ${source}]\n${memory.chunk_text}\n`;
      })
      .join('\n---\n\n');

    const fileContent = `Cerebryx Memory Export\n======================\nUser: ${userEmail}\nExport Date: ${new Date().toLocaleDateString()}\nTotal Memories: ${memories.length}\n\n---\n\n${formattedExport}`;

    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', 'attachment; filename="cerebryx-export.txt"');
    
    logger.info({ userId, exportedChunks: memories.length }, 'Memory export completed successfully');
    return res.send(fileContent);
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /account/memories
 * Clears/purges all embeddings stored for the authenticated user.
 */
router.delete('/memories', auth, async (req, res, next) => {
  try {
    const userId = req.user.userId;
    logger.warn({ userId }, 'Request received to clear ALL memories');

    const { count, error } = await supabase
      .from('embeddings')
      .delete({ count: 'exact' })
      .eq('user_id', userId);

    if (error) {
      logger.error({ err: error.message, userId }, 'Supabase delete all memories failed');
      throw new Error(`Clear memories failed: ${error.message}`);
    }

    logger.info({ userId, clearedCount: count || 0 }, 'Purged user memories successfully');

    return res.status(200).json({
      message: `Successfully cleared all stored memories.`,
      deleted: count || 0,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /account
 * Deletes the authenticated user account and all cascade data.
 */
router.delete('/', auth, async (req, res, next) => {
  try {
    const userId = req.user.userId;

    // Require explicit confirmation body — prevents accidental or token-theft-based deletion
    const { confirmation } = req.body;
    if (confirmation !== 'DELETE') {
      return res.status(400).json({
        error: 'Account deletion requires confirmation. Send { "confirmation": "DELETE" } in the request body.',
      });
    }

    logger.warn({ userId }, 'Request received to DELETE entire user account');

    const { error } = await supabase
      .from('users')
      .delete()
      .eq('id', userId);

    if (error) {
      logger.error({ err: error.message, userId }, 'Supabase account delete failed');
      throw new Error(`Account deletion failed: ${error.message}`);
    }

    logger.info({ userId }, 'Account and all related records purged successfully');

    return res.status(200).json({
      message: 'Account deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
