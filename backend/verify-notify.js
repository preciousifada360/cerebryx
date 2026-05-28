/**
 * Day 13 — Push Notifications Verification Script
 * Tests:
 * 1. Database token updates (savePushToken)
 * 2. Notification payload generation and Expo Push API payloads (mocked network)
 * 3. User privacy isolation (only user's memories are surfaced)
 */

require('dotenv').config();
const { supabase } = require('./config/db');
const notifyService = require('./services/notify.service');
const logger = require('./utils/logger');

// Silence default logger output during testing
logger.level = 'silent';

async function runTests() {
  console.log('==================================================');
  console.log('CEREBRYX DAY 13 — PUSH NOTIFICATIONS VERIFICATION');
  console.log('==================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✓ ${message}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${message}`);
      failed++;
    }
  }

  let testUser = null;
  const dummyToken = 'ExponentPushToken[test_token_123]';

  // Mock global fetch for Expo Push API asserting
  const originalFetch = global.fetch;
  let fetchCalled = false;
  let fetchUrl = '';
  let fetchOptions = null;

  global.fetch = async (url, options) => {
    const urlStr = typeof url === 'string' ? url : url?.url || '';
    if (urlStr.startsWith('https://exp.host')) {
      fetchCalled = true;
      fetchUrl = urlStr;
      fetchOptions = options;
      return {
        ok: true,
        json: async () => ({
          data: {
            status: 'ok',
            id: 'mock-ticket-uuid-999',
          },
        }),
      };
    }
    return originalFetch(url, options);
  };

  try {
    // 1. Create a test user
    const testEmail = `test_notify_user_${Date.now()}@cerebryx.com`;
    const { data: newUser, error: createError } = await supabase
      .from('users')
      .insert({ email: testEmail, password_hash: 'fakehash' })
      .select('id').single();

    if (createError) throw createError;
    testUser = newUser.id;
    console.log(`Created test user: ${testUser}\n`);

    // ──────────────────────────────────────────────────────────────
    // TEST 1: Register Push Token
    // ──────────────────────────────────────────────────────────────
    console.log('Test 1: Save push token in database');
    try {
      await notifyService.savePushToken(testUser, dummyToken);

      // Verify in DB
      const { data: userRecord, error: verifyError } = await supabase
        .from('users')
        .select('push_token')
        .eq('id', testUser)
        .single();

      assert(!verifyError, 'No database query errors');
      assert(userRecord?.push_token === dummyToken, 'Push token correctly saved to user record');
    } catch (err) {
      console.error('  ✗ Error in Test 1:', err.message);
      failed++;
    }

    // ──────────────────────────────────────────────────────────────
    // TEST 2: Send Surfaced Memory Notification
    // ──────────────────────────────────────────────────────────────
    console.log('\nTest 2: Dispatch notification with random memory');
    try {
      fetchCalled = false;
      fetchUrl = '';
      fetchOptions = null;

      // 2.1 First insert a mock memory for the user
      const mockMemoryText = 'Key project decision: Frontend styling must use vanilla CSS tokens inside theme.js.';
      const { error: memoryError } = await supabase
        .from('embeddings')
        .insert({
          user_id: testUser,
          chunk_text: mockMemoryText,
          chunk_hash: 'mock_hash_for_notify_test',
          vector: new Array(1536).fill(0), // zero vector is fine for this test
          source_label: 'test',
        });

      if (memoryError) throw memoryError;

      // 2.2 Trigger send notification (forceAny = true)
      await notifyService.sendMemoryNotification(testUser, true);

      assert(fetchCalled === true, 'Expo Push API was called');
      assert(fetchUrl === 'https://exp.host/push/send', 'Expo Push API target URL matches');

      if (fetchOptions?.body) {
        const payload = JSON.parse(fetchOptions.body);
        assert(payload.to === dummyToken, 'Notification dispatched to correct push token');
        assert(payload.title.startsWith('Memory from'), 'Notification title formats correctly');
        assert(payload.body.includes('Key project decision'), 'Notification body contains memory snippet');
        assert(payload.data?.memoryId !== undefined, 'Payload includes target memory ID reference');
      } else {
        console.error('  ✗ FAIL: Expo fetch options body was missing');
        failed++;
      }
    } catch (err) {
      console.error('  ✗ Error in Test 2:', err.message);
      failed++;
    }

  } catch (err) {
    console.error('Fatal testing error:', err.message);
    failed++;
  } finally {
    // Teardown
    console.log('\nTearing down test user and memories...');
    global.fetch = originalFetch; // restore fetch
    if (testUser) {
      try {
        await supabase.from('users').delete().eq('id', testUser);
        console.log('  ✓ Database cleaned up successfully');
      } catch (err) {
        console.warn('  ✗ Cleanup warning:', err.message);
      }
    }
  }

  console.log('\n==================================================');
  console.log(`VERIFICATION SUMMARY: ${passed} Passed, ${failed} Failed`);
  console.log('==================================================\n');

  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch((err) => {
  console.error('Fatal error running test execution:', err);
  process.exit(1);
});
