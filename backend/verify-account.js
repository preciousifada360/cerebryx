/**
 * Day 12 — Account Management Verification Script
 * Tests:
 * 1. Data Export (GET /account/export plain-text structure)
 * 2. Clear Memories (DELETE /account/memories database purges)
 * 3. Delete Account (DELETE /account cascading cascades check)
 */

require('dotenv').config();
const { supabase } = require('./config/db');
const logger = require('./utils/logger');
const { processAndStoreText } = require('./services/embedding.service');

// Set logger level to silent during tests to avoid console cluttering
logger.level = 'silent';

// Mock OpenAI embeddings endpoint to bypass quota limitations
const { openai } = require('./config/openai');
openai.embeddings.create = async function(params) {
  const dimensions = params.dimensions || 1536;
  const dummyVector = new Array(dimensions).fill(0).map(() => Math.random());
  return {
    data: [{
      index: 0,
      embedding: dummyVector,
    }]
  };
};

// Mock Express request/response helpers to test routes directly
const mockResponse = () => {
  const res = {};
  res.headers = {};
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data) => {
    res.body = data;
    return res;
  };
  res.send = (text) => {
    res.text = text;
    return res;
  };
  res.setHeader = (name, value) => {
    res.headers[name] = value;
    return res;
  };
  return res;
};

const mockNext = (err) => {
  if (err) {
    console.error('  ✗ Next called with error:', err.message);
  }
};

const accountRoutes = require('./routes/account.routes');

// Helper to simulate router invocation
async function callRoute(method, path, user, reqBody = {}, reqHeaders = {}) {
  const req = {
    method,
    path,
    user,
    body: reqBody,
    headers: reqHeaders,
  };
  const res = mockResponse();
  
  // Find appropriate handler from router stack
  const routeHandler = accountRoutes.stack.find((layer) => {
    return layer.route && 
      layer.route.path === path && 
      layer.route.methods[method.toLowerCase()];
  });

  if (!routeHandler) {
    throw new Error(`Route handler not found for ${method} ${path}`);
  }

  // Call the controller action (ignoring auth middleware since we pass req.user manually)
  const controller = routeHandler.route.stack[routeHandler.route.stack.length - 1].handle;
  await controller(req, res, mockNext);
  return res;
}

async function runTests() {
  console.log('==================================================');
  console.log('CEREBRYX DAY 12 — ACCOUNT MANAGEMENT VERIFICATION');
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
  let testUserEmail = `test_account_user_${Date.now()}@cerebryx.com`;

  try {
    // ── Create Test User ──
    const { data: newUser, error: errUser } = await supabase
      .from('users')
      .insert({ email: testUserEmail, password_hash: 'fakehash' })
      .select('id').single();
    if (errUser) throw errUser;
    testUser = newUser.id;

    console.log(`Created test user: ${testUserEmail} (${testUser})\n`);

    // Ingest some dummy memories first (must exceed chunker's 50-character minimum)
    await processAndStoreText(testUser, 'Project launch is pushed to Q3. Sarah is taking the lead on the design sprint now.', 'manual upload');
    await processAndStoreText(testUser, 'Meeting notes: we must decide the budget for developer tools next week by Friday.', 'meeting notes');

    const mockUserPayload = { userId: testUser, email: testUserEmail };

    // ──────────────────────────────────────────────────────────────
    // TEST 1: Plain Text Data Export
    // ──────────────────────────────────────────────────────────────
    console.log('Test 1: GET /account/export');
    try {
      const res = await callRoute('GET', '/export', mockUserPayload);

      assert(res.headers['Content-Type'] === 'text/plain', 'Returns text/plain Content-Type');
      assert(res.headers['Content-Disposition'].includes('attachment'), 'Includes attachment disposition header');
      assert(res.text && res.text.includes('Project launch is pushed to Q3'), 'Export contains first memory chunk');
      assert(res.text && res.text.includes('decide the budget for developer tools'), 'Export contains second memory chunk');
      assert(res.text && res.text.includes(testUserEmail), 'Export includes user email header details');
    } catch (err) {
      console.error('  ✗ Error in Test 1:', err.message);
      failed++;
    }

    // ──────────────────────────────────────────────────────────────
    // TEST 2: Clear Memories Purge
    // ──────────────────────────────────────────────────────────────
    console.log('\nTest 2: DELETE /account/memories');
    try {
      const res = await callRoute('DELETE', '/memories', mockUserPayload);

      assert(res.statusCode === 200, 'Returns 200 OK status');
      assert(res.body?.deleted === 2, `Reports correct cleared chunks (got ${res.body?.deleted})`);

      // Verify they are gone in database
      const { data: memories } = await supabase
        .from('embeddings')
        .select('id')
        .eq('user_id', testUser);

      assert(memories && memories.length === 0, 'Database query confirms zero memory chunks remain for user');
    } catch (err) {
      console.error('  ✗ Error in Test 2:', err.message);
      failed++;
    }

    // ──────────────────────────────────────────────────────────────
    // TEST 3: User Cascade Account Deletion
    // ──────────────────────────────────────────────────────────────
    console.log('\nTest 3: DELETE /account (perm delete cascading)');
    try {
      const res = await callRoute('DELETE', '/', mockUserPayload);

      assert(res.statusCode === 200, 'Returns 200 OK status');
      assert(res.body?.message.includes('deleted'), 'Response message confirms deletion');

      // Verify user is gone from users table
      const { data: userRecord } = await supabase
        .from('users')
        .select('id')
        .eq('id', testUser)
        .maybeSingle();

      assert(!userRecord, 'Database query confirms user record is fully deleted');
      
      // Mark as cleared so cleanup doesn't error out
      testUser = null;
    } catch (err) {
      console.error('  ✗ Error in Test 3:', err.message);
      failed++;
    }

  } catch (err) {
    console.error('Fatal database setup / teardown error:', err.message);
    failed++;
  } finally {
    // ── Clean up user-scoped data ──
    if (testUser) {
      console.log('\nCleaning up test user records...');
      try {
        await supabase.from('users').delete().eq('id', testUser);
        console.log('  ✓ Test user pruned successfully');
      } catch (err) {
        console.error('  ✗ Clean up warning:', err.message);
      }
    }
  }

  console.log('\n==================================================');
  console.log(`VERIFICATION SUMMARY: ${passed} Passed, ${failed} Failed`);
  console.log('==================================================\n');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests().catch((err) => {
  console.error('Fatal error running tests:', err);
  process.exit(1);
});
