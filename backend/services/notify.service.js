const cron = require('node-cron');
const { supabase } = require('../config/db');
const logger = require('../utils/logger');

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
 * Periodic cron task that surfaces memories to all registered users.
 * Runs sequential dispatches with a 100ms throttle interval to avoid rate limiting.
 */
async function weeklyJob() {
  logger.info('Running scheduled weekly memory surfacing cron job');

  try {
    // Find all users who have active push tokens
    const { data: users, error } = await supabase
      .from('users')
      .select('id')
      .not('push_token', 'is', null);

    if (error) {
      logger.error({ err: error.message }, 'Failed to fetch users with push tokens during cron job');
      return;
    }

    if (!users || users.length === 0) {
      logger.info('No registered push tokens found. Skipping weekly job execution.');
      return;
    }

    logger.info({ count: users.length }, `Dispatching surfacing notifications to ${users.length} users`);

    for (const user of users) {
      try {
        await sendMemoryNotification(user.id);
      } catch (err) {
        logger.error({ err: err.message, userId: user.id }, 'Error during scheduled notification dispatch');
      }
      // 100ms throttle delay between users
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  } catch (jobError) {
    logger.error({ err: jobError.message }, 'Fatal error executing weekly notification cron job');
  }
}

/**
 * Initializes and schedules the background weekly memory surfacing task.
 * Scheduled to run every Monday at 9:00 AM ('0 9 * * 1').
 */
function startCronJob() {
  // Cron schedule: minute (0), hour (9), day-of-month (*), month (*), day-of-week (1 = Monday)
  cron.schedule('0 9 * * 1', () => {
    weeklyJob();
  });
  logger.info('Scheduled weekly memory surfacing cron task (Mondays at 9:00 AM)');
}

module.exports = {
  savePushToken,
  sendMemoryNotification,
  weeklyJob,
  startCronJob,
};
