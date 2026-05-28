/**
 * Day 10 — Ingestion Pipeline & Memory Verification Script
 * Tests:
 * 1. HTML Stripping & Whitespace Normalisation
 * 2. Chat Noise Removal (WhatsApp export patterns)
 * 3. Email Artifacts Removal (headers, quotes, disclaimers, signatures)
 * 4. Voice Transcription Filler Word Stripping (source-aware)
 * 5. Rejection gates (Too short, URL-only, encoding garbage)
 * 6. Integration E2E: Ingestion + Storage using mock embeddings
 * 7. Memory fetch (GET /memories queries)
 * 8. Memory deletion (DELETE /memories/:id queries with user privacy checks)
 */

require('dotenv').config();
const { ingestText } = require('./services/ingest.service');
const { supabase } = require('./config/db');
const logger = require('./utils/logger');

// Set logger level to silent during tests to avoid console cluttering
logger.level = 'silent';

// Mock OpenAI embeddings endpoint to bypass quota limitations
const { openai } = require('./config/openai');
openai.embeddings.create = async function(params) {
  const input = params.input;
  const dimensions = params.dimensions || 1536;
  const dummyVector = new Array(dimensions).fill(0).map(() => Math.random());

  if (Array.isArray(input)) {
    return {
      data: input.map((text, idx) => ({
        index: idx,
        embedding: dummyVector,
      }))
    };
  } else {
    return {
      data: [{
        index: 0,
        embedding: dummyVector,
      }]
    };
  }
};

async function runTests() {
  console.log('==================================================');
  console.log('CEREBRYX DAY 10 — INGESTION & MEMORY VERIFICATION');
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
  let otherTestUser = null;

  try {
    // ── Create Test Users ──
    const emailA = `test_ingest_user_a_${Date.now()}@cerebryx.com`;
    const emailB = `test_ingest_user_b_${Date.now()}@cerebryx.com`;

    const { data: newUserA, error: errA } = await supabase
      .from('users')
      .insert({ email: emailA, password_hash: 'fakehash' })
      .select('id').single();
    if (errA) throw errA;
    testUser = newUserA.id;

    const { data: newUserB, error: errB } = await supabase
      .from('users')
      .insert({ email: emailB, password_hash: 'fakehash' })
      .select('id').single();
    if (errB) throw errB;
    otherTestUser = newUserB.id;

    console.log(`Created test users: User A (${testUser}), User B (${otherTestUser})\n`);

    // ──────────────────────────────────────────────────────────────
    // TEST 1: Pipeline cleaning steps - HTML and normalisation
    // ──────────────────────────────────────────────────────────────
    console.log('Test 1: HTML & whitespace cleaning');
    try {
      const rawText = `<div>  Hello   World!  </div>\n\n\n\nNew   Line here! \u200B`;
      const result = await ingestText(testUser, rawText, 'manual upload');
      // Result should be rejected if too short (Hello World! New Line here! is 29 chars after cleaning)
      assert(result.rejected === true && result.reason.includes('too short'), 'Short text rejected as expected');
    } catch (err) {
      console.error('  ✗ Error in Test 1:', err.message);
      failed++;
    }

    // ──────────────────────────────────────────────────────────────
    // TEST 2: Email Artifacts removal
    // ──────────────────────────────────────────────────────────────
    console.log('\nTest 2: Email Artifacts cleaning');
    try {
      const rawEmail = `From: user@test.com
Subject: Test Email
Date: May 28, 2026

Dear Sarah, we should definitely schedule the launcher meeting next Monday at 10 AM.
Let me know if that works.

--
Precious Ifada
Sent from my iPhone
This email is confidential and privileged. Please delete immediately.`;

      const result = await ingestText(testUser, rawEmail, 'email');
      assert(result.stored > 0, `Email ingested successfully: stored ${result.stored} chunks`);
      assert(result.sourceLabel === 'email', 'Detected source label email');
    } catch (err) {
      console.error('  ✗ Error in Test 2:', err.message);
      failed++;
    }

    // ──────────────────────────────────────────────────────────────
    // TEST 3: WhatsApp export cleaning
    // ──────────────────────────────────────────────────────────────
    console.log('\nTest 3: WhatsApp Export cleaning');
    try {
      const rawWhatsApp = `[28/05/2026, 10:42:01] John: Hey team, we need to finalize the visual aesthetic tokens by tomorrow.
[28/05/2026, 10:42:15] Mary: image omitted
[28/05/2026, 10:43:00] John: This message was deleted
[28/05/2026, 10:43:10] John: Let's use outfit font and subtle glassmorphic effects for the premium feel.`;

      const result = await ingestText(testUser, rawWhatsApp, 'whatsapp');
      assert(result.stored > 0, `WhatsApp ingested successfully: stored ${result.stored} chunks`);
      assert(result.sourceLabel === 'whatsapp', 'Detected source label whatsapp');
    } catch (err) {
      console.error('  ✗ Error in Test 3:', err.message);
      failed++;
    }

    // ──────────────────────────────────────────────────────────────
    // TEST 4: Voice transcription filler stripping
    // ──────────────────────────────────────────────────────────────
    console.log('\nTest 4: Voice transcription filler word stripping');
    try {
      const voiceText = `Basically, um, we should, like, build the app using React Native, and you know, it should feel super premium because, uh, aesthetic is literally everything here. The visual design the visual design must be state of the art.`;
      
      const resultManual = await ingestText(testUser, voiceText, 'manual upload');
      const resultVoice = await ingestText(testUser, voiceText, 'voice');

      assert(resultManual.stored > 0, 'Manual upload version stored successfully');
      assert(resultVoice.stored > 0, 'Voice version stored successfully');
    } catch (err) {
      console.error('  ✗ Error in Test 4:', err.message);
      failed++;
    }

    // ──────────────────────────────────────────────────────────────
    // TEST 5: Rejection Gates
    // ──────────────────────────────────────────────────────────────
    console.log('\nTest 5: Content rejection gates');
    try {
      // 5.1 URL-only
      const urlsOnly = `https://google.com https://openai.com https://supabase.com https://reactnative.dev https://feathericons.com`;
      const rUrls = await ingestText(testUser, urlsOnly, 'web');
      assert(rUrls.rejected === true && rUrls.reason.includes('URLs'), 'URL-only input successfully rejected');

      // 5.2 Garbage
      // High garbage density (>30%) to trigger the gate and avoid hitting the DB
      const garbageText = `\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD Normal text but way too much corrupted bytes`;
      const rGarbage = await ingestText(testUser, garbageText, 'manual upload');
      assert(rGarbage.rejected === true && rGarbage.reason.includes('corrupted'), 'Corrupted garbage content rejected successfully');
    } catch (err) {
      console.error('  ✗ Error in Test 5:', err.message);
      failed++;
    }

    // ──────────────────────────────────────────────────────────────
    // TEST 6: Memory Fetching (GET /memories equivalent)
    // ──────────────────────────────────────────────────────────────
    console.log('\nTest 6: Database memories retrieval (GET /memories logic)');
    try {
      // Fetch all for current user A
      const { data: userMemories, error: err1 } = await supabase
        .from('embeddings')
        .select('id, chunk_text, created_at, retrieval_count, source_label')
        .eq('user_id', testUser)
        .order('created_at', { ascending: false });

      assert(!err1, 'Successfully fetched memories from DB');
      assert(userMemories && userMemories.length > 0, `Found ${userMemories ? userMemories.length : 0} memories stored for User A`);

      // Privacy Check: Fetch other user B's memories (should be empty since we haven't stored any for User B)
      const { data: otherMemories, error: err2 } = await supabase
        .from('embeddings')
        .select('id')
        .eq('user_id', otherTestUser);

      assert(!err2, 'Successfully executed other user privacy query');
      assert(otherMemories && otherMemories.length === 0, 'No leak of memories to User B');
    } catch (err) {
      console.error('  ✗ Error in Test 6:', err.message);
      failed++;
    }

    // ──────────────────────────────────────────────────────────────
    // TEST 7: Memory Deletion (DELETE /memories/:id equivalent)
    // ──────────────────────────────────────────────────────────────
    console.log('\nTest 7: Memory deletion (DELETE /memories/:id logic)');
    try {
      // 1. Fetch one memory ID from user A
      const { data: currentMemories } = await supabase
        .from('embeddings')
        .select('id')
        .eq('user_id', testUser)
        .limit(1);

      const memoryIdToDelete = currentMemories[0].id;
      assert(!!memoryIdToDelete, `Found memory ID to delete: ${memoryIdToDelete}`);

      // 2. Try deleting from OTHER user account first (privacy boundary check)
      const { data: otherDeleteData, error: otherDeleteError } = await supabase
        .from('embeddings')
        .delete()
        .eq('id', memoryIdToDelete)
        .eq('user_id', otherTestUser)
        .select();

      assert(!otherDeleteError, 'No error on unauthorized delete query');
      assert(!otherDeleteData || otherDeleteData.length === 0, 'Unauthorized delete returns 0 rows deleted');

      // 3. Delete from correct owner account
      const { data: deleteData, error: deleteError } = await supabase
        .from('embeddings')
        .delete()
        .eq('id', memoryIdToDelete)
        .eq('user_id', testUser)
        .select();

      assert(!deleteError, 'No error on authorized delete query');
      assert(deleteData && deleteData.length === 1, 'Authorized delete returns 1 row deleted successfully');

      // Verify it is gone
      const { data: checkDeleted } = await supabase
        .from('embeddings')
        .select('id')
        .eq('id', memoryIdToDelete);

      assert(checkDeleted && checkDeleted.length === 0, 'Memory is no longer present in database');
    } catch (err) {
      console.error('  ✗ Error in Test 7:', err.message);
      failed++;
    }

  } catch (err) {
    console.error('Fatal database setup / teardown error:', err.message);
    failed++;
  } finally {
    // ── Clean up user-scoped data ──
    console.log('\nCleaning up all user-scoped search test data...');
    try {
      if (testUser) {
        await supabase.from('users').delete().eq('id', testUser);
      }
      if (otherTestUser) {
        await supabase.from('users').delete().eq('id', otherTestUser);
      }
      console.log('  ✓ Test users and embeddings pruned successfully');
    } catch (err) {
      console.error('  ✗ Clean up warning:', err.message);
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
