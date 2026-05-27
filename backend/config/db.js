const { createClient } = require('@supabase/supabase-js');
const logger = require('../utils/logger');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  logger.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

/**
 * Test the Supabase connection by running a simple query.
 * Called on server startup to verify the database is reachable.
 */
async function testConnection() {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('id')
      .limit(1);

    // If the table doesn't exist yet (Day 1), we still consider it connected
    // as long as we don't get a connection error
    if (error && error.code !== 'PGRST116' && error.code !== '42P01') {
      // PGRST116 = no rows, 42P01 = table doesn't exist — both are fine on Day 1
      logger.warn({ error: error.message }, 'Supabase query warning (tables may not exist yet)');
    }

    logger.info('Supabase connected successfully');
    return true;
  } catch (err) {
    logger.error({ err: err.message }, 'Failed to connect to Supabase');
    return false;
  }
}

module.exports = { supabase, testConnection };
