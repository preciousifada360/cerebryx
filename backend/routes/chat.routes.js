const express = require('express');
const { supabase } = require('../config/db');
const auth = require('../middleware/auth');
const chatRateLimiter = require('../middleware/rateLimiter');
const { generateResponse, generateResponseStream } = require('../services/ai.service');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * POST /chat
 * Send a message to the AI chat engine.
 * Requires authentication and rate limiting.
 */
router.post('/chat', auth, chatRateLimiter, async (req, res, next) => {
  try {
    const { message } = req.body;

    // Validation
    if (!message || typeof message !== 'string' || message.trim() === '') {
      return res.status(400).json({ error: 'Message must be a non-empty string.' });
    }

    if (message.length > 2000) {
      return res.status(400).json({ error: 'Message cannot exceed 2000 characters.' });
    }

    const trimmedMessage = message.trim();

    // 1. Save user message to Supabase
    const { error: userInsertError } = await supabase
      .from('messages')
      .insert({
        user_id: req.user.userId,
        role: 'user',
        content: trimmedMessage,
      });

    if (userInsertError) {
      logger.error({ err: userInsertError.message }, 'Database error saving user message');
      return res.status(500).json({ error: 'Database error saving message.' });
    }

    // 2. Generate E2E grounded AI response and stream via SSE
    logger.debug({ userId: req.user.userId }, 'Generating streaming AI response for user chat message...');
    const responsePayload = await generateResponseStream(req.user.userId, trimmedMessage, res);

    // 3. Save assistant reply to Supabase with retrieved JSONB sources
    // Note: Response is already sent via SSE stream — do NOT call next() on error here
    if (responsePayload && responsePayload.message) {
      try {
        const { error: assistantInsertError } = await supabase
          .from('messages')
          .insert({
            user_id: req.user.userId,
            role: 'assistant',
            content: responsePayload.message,
            sources: responsePayload.sources,
          });

        if (assistantInsertError) {
          logger.error({ err: assistantInsertError.message }, 'Database error saving assistant message');
        }
      } catch (dbErr) {
        logger.error({ err: dbErr.message }, 'Failed to persist assistant message after stream');
      }
    }
  } catch (err) {
    next(err);
  }
});

/**
 * GET /messages
 * Retrieve the last 50 messages for the authenticated user only.
 */
router.get('/messages', auth, async (req, res, next) => {
  try {
    const { data: messages, error } = await supabase
      .from('messages')
      .select('*')
      .eq('user_id', req.user.userId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      logger.error({ err: error.message }, 'Database error retrieving messages');
      return res.status(500).json({ error: 'Database error fetching messages.' });
    }

    return res.status(200).json({
      messages: messages || [],
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
