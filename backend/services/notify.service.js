const cron = require('node-cron');
const { supabase } = require('../config/db');
const logger = require('../utils/logger');
const { getModel } = require('../config/gemini');

/**
 * Persist the Expo Push Token for a given user.
 *
 * @param {string} userId - UUID of the user.
 * @param {string} token - The Expo Push Token (e.g. ExponentPushToken[xxx]).
 * @returns {Promise<void>}
 */
async function savePushToken(userId, token) {
  if (!userId) {
    throw new Error('savePushToken requires a userId');
  }
  if (!token || typeof token !== 'string') {
    throw new Error('savePushToken requires a valid token string');
  }

  if (!token.startsWith('ExponentPushToken[') && !token.startsWith('ExpoPushToken[')) {
    throw new Error('Invalid Expo push token format. Expected ExponentPushToken[...] or ExpoPushToken[...]');
  }

  logger.info({ userId, token }, 'Registering push token for user');

  const { error } = await supabase
    .from('users')
    .update({ push_token: token })
    .eq('id', userId);

  if (error) {
    logger.error({ err: error.message, userId }, 'Failed to save push token in users table');
    throw new Error(`Database save failure: ${error.message}`);
  }
}

/**
 * Fetch a random historical memory and dispatch a push notification via Expo Push API.
 *
 * @param {string} userId - UUID of the user.
 * @param {boolean} [forceAny=false] - If true, ignores the 30-day age limit (used for test triggers).
 * @returns {Promise<void>}
 */
async function sendMemoryNotification(userId, forceAny = false) {
  if (!userId) {
    throw new Error('sendMemoryNotification requires a userId');
  }

  // 1. Fetch user's push token
  const { data: user, error: userError } = await supabase
    .from('users')
    .select('push_token')
    .eq('id', userId)
    .single();

  if (userError || !user || !user.push_token) {
    logger.debug({ userId, userError: userError?.message }, 'User has no registered push token. Skipping notification.');
    return;
  }

  const pushToken = user.push_token;

  // 2. Query target memory candidates
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  let memoryQuery = supabase
    .from('embeddings')
    .select('id, chunk_text, created_at')
    .eq('user_id', userId);

  if (!forceAny) {
    // Only surface memories older than 30 days
    memoryQuery = memoryQuery.lt('created_at', thirtyDaysAgo.toISOString());
  }

  const { data: memories, error: memoriesError } = await memoryQuery;

  if (memoriesError) {
    logger.error({ err: memoriesError.message, userId }, 'Failed to retrieve memories for notification');
    return;
  }

  let selectedMemory;

  if (!memories || memories.length === 0) {
    if (forceAny) {
      // Fallback: If testing but user has no memories, send a placeholder test memory
      selectedMemory = {
        id: '00000000-0000-0000-0000-000000000000',
        chunk_text: 'This is a test memory to verify your push notifications are working correctly! Save your first actual memory to see it here.',
        created_at: new Date().toISOString(),
      };
    } else {
      logger.debug({ userId }, 'No old memories found to surface. Skipping notification.');
      return;
    }
  } else {
    // Pick random candidate
    const randomIndex = Math.floor(Math.random() * memories.length);
    selectedMemory = memories[randomIndex];
  }

  // 3. Format payload details
  const formattedDate = new Date(selectedMemory.created_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const title = `Memory from ${formattedDate}`;
  let body = selectedMemory.chunk_text;
  if (body.length > 100) {
    body = body.substring(0, 97) + '...';
  }

  logger.info(
    { userId, memoryId: selectedMemory.id, title },
    'Sending surfaced memory push notification via Expo API'
  );

  // 4. Post to Expo Push Service (uses native fetch)
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000); // 10s timeout
  try {
    const response = await fetch('https://exp.host/push/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        to: pushToken,
        title,
        body,
        data: { memoryId: selectedMemory.id },
      }),
      signal: controller.signal,
    });

    const responseJson = await response.json();

    if (!response.ok) {
      logger.error(
        { responseJson, userId },
        'Expo Push API returned non-OK response status'
      );
      return;
    }

    // Inspect Expo ticket status
    const ticket = responseJson.data;
    if (ticket && ticket.status === 'error') {
      logger.error(
        { ticketDetails: ticket.details, userId },
        `Expo Push dispatch error: ${ticket.message}`
      );
    } else {
      logger.info({ userId, ticketId: ticket?.id }, 'Expo Push notification dispatched successfully');
    }
  } catch (apiError) {
    if (apiError.name === 'AbortError') {
      logger.error({ userId }, 'Failed to call Expo Push API: Request timed out after 10s');
    } else {
      logger.error({ err: apiError.message, userId }, 'Failed to call Expo Push API');
    }
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Generate an AI-curated Brain Brief digest for a single user.
 * Uses recent memories + one archive memory as context, then asks Gemini
 * to compose a 30-word morning insight.
 *
 * @param {string} userId
 * @returns {Promise<{ title: string, body: string, memoryId: string|null }>}
 */
async function generateBrainBrief(userId) {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  // Fetch up to 5 recent memories (last 7 days)
  const { data: recentMemories } = await supabase
    .from('embeddings')
    .select('id, chunk_text, created_at')
    .eq('user_id', userId)
    .gte('created_at', sevenDaysAgo.toISOString())
    .order('created_at', { ascending: false })
    .limit(5);

  // Fetch one archive memory (older than 30 days)
  const { data: archiveMemories } = await supabase
    .from('embeddings')
    .select('id, chunk_text, created_at')
    .eq('user_id', userId)
    .lt('created_at', thirtyDaysAgo.toISOString())
    .order('created_at', { ascending: false })
    .limit(20);

  const archiveMemory = archiveMemories && archiveMemories.length > 0
    ? archiveMemories[Math.floor(Math.random() * archiveMemories.length)]
    : null;

  const hasRecent = recentMemories && recentMemories.length > 0;
  const primaryMemoryId = archiveMemory?.id || recentMemories?.[0]?.id || null;

  if (!hasRecent && !archiveMemory) {
    return {
      title: '☀️ Morning Brain Brief',
      body: 'Your brain is ready. Add some memories today and I will start curating your daily brief.',
      memoryId: null,
    };
  }

  // Build prompt context
  let contextParts = [];
  if (hasRecent) {
    const recentSnippets = recentMemories
      .slice(0, 3)
      .map((m) => `• ${m.chunk_text.substring(0, 120)}`)
      .join('\n');
    contextParts.push(`RECENT MEMORIES (last 7 days):\n${recentSnippets}`);
  }
  if (archiveMemory) {
    const archiveDate = new Date(archiveMemory.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    contextParts.push(`ARCHIVE MEMORY (from ${archiveDate}):\n• ${archiveMemory.chunk_text.substring(0, 150)}`);
  }

  const prompt = `You are writing a daily brain brief — a one-sentence morning insight for someone reviewing their personal notes. It should feel like a thoughtful friend surfacing a connection or reminder.\n\nWrite EXACTLY one sentence (max 30 words). No quotes, no em-dashes. Start with what's most interesting.\n\nCONTEXT FROM USER'S BRAIN:\n${contextParts.join('\n\n')}`;

  try {
    const model = getModel();
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 80, temperature: 0.7 },
    });
    const briefText = result.response.text().trim().replace(/^["']|["']$/g, '');
    return {
      title: '☀️ Morning Brain Brief',
      body: briefText,
      memoryId: primaryMemoryId,
    };
  } catch (geminiErr) {
    logger.warn({ err: geminiErr.message, userId }, 'Gemini brief generation failed, using fallback');
    // Fallback: use archive memory preview or recent snippet
    const fallbackMemory = archiveMemory || recentMemories[0];
    const dateStr = new Date(fallbackMemory.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return {
      title: `☀️ From your brain — ${dateStr}`,
      body: fallbackMemory.chunk_text.substring(0, 100),
      memoryId: fallbackMemory.id,
    };
  }
}

/**
 * Daily Brain Brief cron job.
 * Fetches all users with push tokens, generates an AI brain brief, and dispatches.
 * Runs daily at 8:00 AM.
 */
async function dailyBrainBriefJob() {
  logger.info('Running daily Brain Brief cron job');

  try {
    const { data: users, error } = await supabase
      .from('users')
      .select('id')
      .not('push_token', 'is', null);

    if (error) {
      logger.error({ err: error.message }, 'Failed to fetch users for daily brief');
      return;
    }

    if (!users || users.length === 0) {
      logger.info('No push tokens found. Skipping daily Brain Brief.');
      return;
    }

    logger.info({ count: users.length }, 'Dispatching daily Brain Brief notifications');

    for (const user of users) {
      try {
        // Fetch push token
        const { data: userData } = await supabase
          .from('users')
          .select('push_token')
          .eq('id', user.id)
          .single();

        if (!userData?.push_token) continue;

        const { title, body, memoryId } = await generateBrainBrief(user.id);

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 10000);
        try {
          const resp = await fetch('https://exp.host/push/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({
              to: userData.push_token,
              title,
              body,
              data: { memoryId, type: 'brain_brief' },
              sound: 'default',
            }),
            signal: controller.signal,
          });
          const respJson = await resp.json();
          const ticket = respJson.data;
          if (ticket?.status === 'error') {
            logger.error({ ticketDetails: ticket.details, userId: user.id }, 'Expo push error for brain brief');
          } else {
            logger.info({ userId: user.id, ticketId: ticket?.id }, 'Brain Brief dispatched');
          }
        } finally {
          clearTimeout(timer);
        }
      } catch (userErr) {
        logger.error({ err: userErr.message, userId: user.id }, 'Error dispatching Brain Brief for user');
      }
      // 200ms throttle
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  } catch (jobErr) {
    logger.error({ err: jobErr.message }, 'Fatal error in daily Brain Brief cron job');
  }
}

/**
 * Legacy weekly random memory job (kept for backward compat / manual trigger).
 */
async function weeklyJob() {
  return dailyBrainBriefJob();
}

/**
 * Initializes and schedules the daily Brain Brief cron task.
 * Runs every day at 8:00 AM server time.
 */
function startCronJob() {
  // Daily at 8:00 AM
  cron.schedule('0 8 * * *', () => {
    dailyBrainBriefJob();
  });
  logger.info('Scheduled daily Brain Brief cron task (every day at 8:00 AM)');
}

module.exports = {
  savePushToken,
  sendMemoryNotification,
  generateBrainBrief,
  dailyBrainBriefJob,
  weeklyJob,
  startCronJob,
};
