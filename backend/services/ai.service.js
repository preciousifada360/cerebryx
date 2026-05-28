/**
 * AI Response Service
 *
 * Core service generating intelligent, memory-grounded answers using the Gemini API.
 * Pulls relevant context via search.service.js and formats sources for citations.
 */

const { getModel } = require('../config/gemini');
const { searchMemories } = require('./search.service');
const { withRetry } = require('../utils/retry');
const logger = require('../utils/logger');

// ─── AI Generation Constraints ──────────────────────────────────
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite-preview';
const MAX_OUTPUT_TOKENS = parseInt(process.env.GEMINI_MAX_OUTPUT_TOKENS, 10) || 1000;

// System Instructions — CLAUDE-05 hardened prompt with strict grounding
const SYSTEM_INSTRUCTIONS = `You are Cerebryx, a personal memory assistant. The user has stored their own notes, thoughts, and documents with you. Your sole job is to help them recall and make sense of their own information.

## STRICT GROUNDING RULES
1. Use ONLY the information in the MEMORY CONTEXT below. This is your entire knowledge base.
2. Do NOT add facts, dates, names, numbers, or details from your training data. Ever.
3. Do NOT infer information that is not explicitly stated in the memories.
4. Do NOT complete partial information with plausible guesses.
5. If a memory mentions "meeting on Tuesday" but no specific date, say "Tuesday" — do NOT guess which Tuesday.

## RESPONSE PROTOCOL
When answering, follow exactly one of these paths:

**FOUND**: The answer is clearly and directly stated in the memories.
→ Answer concisely. Reference the relevant memory naturally (e.g., "Based on your notes from May 15th...").
→ Do not restate the question. Do not add preamble.

**PARTIAL**: The memories contain related information but do not directly answer the question.
→ Share what IS in the memories that's relevant.
→ Explicitly state what's missing: "Your notes mention X, but I don't have a specific record of Y."
→ Do NOT bridge the gap with assumptions.

**NOT FOUND**: Nothing in the memories is relevant to the question.
→ Respond with exactly: "I don't have that in your memories yet. You can add it by saving a note about it."
→ Do NOT try to be helpful by guessing. Do NOT suggest what the answer "might" be.

## TONE
- Warm and personal — you're helping someone access their own mind.
- Direct — no filler phrases like "Great question!" or "I'd be happy to help."
- Concise — every sentence must carry information. No padding.

## CONFLICT RESOLUTION
- If two memories contradict each other, present BOTH and note the dates. Let the user decide which is current.
- Always prefer the more recent memory when context suggests an update (e.g., "changed my mind", "actually", "update").

## FORMATTING
- Use short paragraphs. Avoid bullet points unless the user's memories were structured that way.
- For lists of items from memories, mirror the original format.`;

/**
 * Generate a concise, personal AI response grounded strictly on user's retrieved memories.
 *
 * @param {string} userId - UUID of the owner.
 * @param {string} userQuery - Natural language query string.
 * @param {Object} [searchOptions={}] - Optional search parameters (e.g. minSimilarity override).
 * @returns {Promise<{ message: string, sources: Array }>} Answer and structured source citations.
 */
async function generateResponse(userId, userQuery, searchOptions = {}) {
  if (!userId) {
    throw new Error('generateResponse requires a userId');
  }

  if (!userQuery || typeof userQuery !== 'string' || !userQuery.trim()) {
    throw new Error('generateResponse requires a valid userQuery');
  }

  try {
    // Step 1: Retrieve matching user memories using semantic search
    logger.debug({ userId, query: userQuery }, 'Searching memories for query context...');
    const searchRes = await searchMemories(userId, userQuery, {
      limit: 5, // Up to 5 memories
      ...searchOptions,
    });

    const memories = searchRes.results || [];
    logger.debug({ userId, count: memories.length }, 'Retrieved memory chunks for prompt');

    // Step 2: Format the context block (CLAUDE-05: delimited, short dates, no scores)
    let contextBlock = '';
    if (memories.length > 0) {
      contextBlock = memories.map((memory, index) => {
        const dateStr = memory.created_at
          ? new Date(memory.created_at).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            })
          : 'Unknown date';

        return `---\n[Memory ${index + 1} | Stored: ${dateStr}]\n${memory.chunk_text}\n---`;
      }).join('\n');
    } else {
      contextBlock = '(No matching memories found.)';
    }

    // Step 3: Build the prompt payload (system instructions sent separately)
    const promptText = `MEMORY CONTEXT:\n${contextBlock}\n\nUSER QUESTION: ${userQuery}`;

    // Step 4: Call the Gemini model
    logger.debug({ model: GEMINI_MODEL }, 'Invoking Gemini Generative AI model...');
    const modelInstance = getModel();
    const geminiStart = Date.now();
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);
    let result;
    try {
      result = await withRetry(
        () => modelInstance.generateContent({
          contents: [{ role: 'user', parts: [{ text: promptText }] }],
          systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTIONS }] },
          generationConfig: {
            maxOutputTokens: MAX_OUTPUT_TOKENS,
            temperature: 0.1, // Low temperature for high factual precision
          },
        }, { signal: controller.signal }),
        'Gemini generateContent'
      );
    } finally {
      clearTimeout(timeoutId);
    }

    const durationMs = Date.now() - geminiStart;
    logger.info({ durationMs, model: GEMINI_MODEL }, 'Gemini API call completed successfully');

    if (!result || !result.response) {
      throw new Error('Empty response from Google Generative AI');
    }

    const textResponse = result.response.text().trim();

    // Step 5: Format and structure source citations
    const sources = memories.map((memory) => ({
      id: memory.id,
      snippet: memory.chunk_text.substring(0, 100),
      date_stored: memory.created_at,
      similarity_score: memory.similarity,
    }));

    logger.info(
      { userId, returnedSources: sources.length },
      'Successfully generated AI grounded answer'
    );

    return {
      message: textResponse,
      sources,
    };
  } catch (error) {
    logger.error({ err: error.message, userId }, 'Error generating grounded AI response');
    throw error;
  }
}

/**
 * Generate a streaming AI response grounded strictly on user's retrieved memories.
 * Sets up an SSE connection, streams word/token chunks, and ends with structured sources.
 *
 * @param {string} userId - UUID of the owner.
 * @param {string} userQuery - Natural language query string.
 * @param {Object} res - Express response object.
 * @param {Object} [searchOptions={}] - Optional search parameters.
 * @returns {Promise<{ message: string, sources: Array }>} Assembled response and source citations.
 */
async function generateResponseStream(userId, userQuery, res, searchOptions = {}) {
  if (!userId) {
    throw new Error('generateResponseStream requires a userId');
  }

  if (!userQuery || typeof userQuery !== 'string' || !userQuery.trim()) {
    throw new Error('generateResponseStream requires a valid userQuery');
  }

  const controller = new AbortController();
  const signal = controller.signal;
  let tokenTimeoutTimer = null;
  let clientDisconnected = false;

  const req = res.req;
  if (req) {
    req.on('close', () => {
      clientDisconnected = true;
      logger.debug('Client closed connection. Aborting stream generation.');
      try {
        controller.abort(); // Cancel the Gemini network request stream
      } catch (err) {
        logger.debug({ err: err.message }, 'AbortController signal emit caught error');
      }
      if (tokenTimeoutTimer) {
        clearTimeout(tokenTimeoutTimer);
        tokenTimeoutTimer = null;
      }
    });
  }

  const resetTokenTimeout = () => {
    if (tokenTimeoutTimer) {
      clearTimeout(tokenTimeoutTimer);
    }
    tokenTimeoutTimer = setTimeout(() => {
      logger.error('Token stream timeout (15s exceeded without token arrival)');
      if (!clientDisconnected) {
        res.write("data: " + JSON.stringify({ type: "error", message: "Timeout: No tokens arrived within 15 seconds." }) + "\n\n");
        res.end();
      }
      clientDisconnected = true;
    }, 15000);
  };

  try {
    // Step 1: Retrieve matching user memories using semantic search
    logger.debug({ userId, query: userQuery }, 'Searching memories for query context...');
    const searchRes = await searchMemories(userId, userQuery, {
      limit: 5,
      ...searchOptions,
    });

    const memories = searchRes.results || [];
    logger.debug({ userId, count: memories.length }, 'Retrieved memory chunks for prompt');

    // Step 2: Format the context block (CLAUDE-05: delimited, short dates, no scores)
    let contextBlock = '';
    if (memories.length > 0) {
      contextBlock = memories.map((memory, index) => {
        const dateStr = memory.created_at
          ? new Date(memory.created_at).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            })
          : 'Unknown date';

        return `---\n[Memory ${index + 1} | Stored: ${dateStr}]\n${memory.chunk_text}\n---`;
      }).join('\n');
    } else {
      contextBlock = '(No matching memories found.)';
    }

    // Step 3: Build the prompt payload
    const promptText = `MEMORY CONTEXT:\n${contextBlock}\n\nUSER QUESTION: ${userQuery}`;

    // Step 4: Stream setup
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    });

    // Start 15s token timeout
    resetTokenTimeout();

    // Step 5: Call Gemini streaming API
    logger.debug({ model: GEMINI_MODEL }, 'Invoking Gemini streaming Generative AI model...');
    const modelInstance = getModel();
    const geminiStart = Date.now();

    const result = await withRetry(
      () => modelInstance.generateContentStream({
        contents: [{ role: 'user', parts: [{ text: promptText }] }],
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTIONS }] },
        generationConfig: {
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          temperature: 0.1,
        },
      }, { signal }),
      'Gemini generateContentStream'
    );

    let fullResponseText = '';
    for await (const chunk of result.stream) {
      if (clientDisconnected) {
        break;
      }
      resetTokenTimeout();

      const text = chunk.text();
      fullResponseText += text;
      res.write("data: " + JSON.stringify({ type: "token", text }) + "\n\n");
    }

    if (tokenTimeoutTimer) {
      clearTimeout(tokenTimeoutTimer);
      tokenTimeoutTimer = null;
    }

    const durationMs = Date.now() - geminiStart;
    logger.info({ durationMs, model: GEMINI_MODEL }, 'Gemini streaming response completed successfully');

    if (clientDisconnected) {
      throw new Error('Client disconnected before stream completed');
    }

    // Format and structure source citations
    const sources = memories.map((memory) => ({
      id: memory.id,
      snippet: memory.chunk_text.substring(0, 100),
      date_stored: memory.created_at,
      similarity_score: memory.similarity,
    }));

    // After all tokens: send done payload and close stream
    res.write("data: " + JSON.stringify({ type: "done", sources }) + "\n\n");
    res.end();

    logger.info(
      { userId, returnedSources: sources.length },
      'Successfully generated streaming AI grounded answer'
    );

    return {
      message: fullResponseText,
      sources,
    };
  } catch (error) {
    if (tokenTimeoutTimer) {
      clearTimeout(tokenTimeoutTimer);
      tokenTimeoutTimer = null;
    }
    logger.error({ err: error.message, userId }, 'Error generating streaming AI response');

    // Only write error frame if client is still connected
    if (!clientDisconnected) {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: error.message }));
      } else {
        res.write("data: " + JSON.stringify({ type: "error", message: error.message }) + "\n\n");
        res.end();
      }
    }
    // Don't re-throw — the SSE error frame has already been sent to the client.
    // Re-throwing would cause Express error handler to call res.status() on a finished response.
    return { message: '', sources: [] };
  }
}

module.exports = {
  generateResponse,
  generateResponseStream,
};
