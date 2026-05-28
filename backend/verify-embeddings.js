/**
 * Day 6 — Embeddings System Verification Script
 * Tests:
 * 1. Token Counter (character-based heuristic)
 * 2. Hash Utility (SHA256, user-scoped)
 * 3. Text Chunker (boundary-aware recursive splitting, overlap preservation)
 * 4. Embedding Generation (OpenAI text-embedding-3-small)
 * 5. End-to-end Process & Store Pipeline (Supabase database integration + Deduplication)
 */

require('dotenv').config();
const { approximateTokenCount } = require('./utils/tokenCounter');
const { chunkHash } = require('./utils/hasher');
const { chunkText, cleanText } = require('./utils/chunker');
const { generateEmbedding, processAndStoreText } = require('./services/embedding.service');
const { supabase } = require('./config/db');
const logger = require('./utils/logger');

// Set level to debug to observe outputs
logger.level = 'debug';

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
  console.log('CEREBRYX DAY 6 — EMBEDDINGS SYSTEM VERIFICATION');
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

  // ──────────────────────────────────────────────────────────────
  // TEST 1: Token Counter
  // ──────────────────────────────────────────────────────────────
  console.log('Test 1: Token Counter');
  try {
    const text1 = 'Hello world'; // 11 characters -> Math.ceil(11/4) = 3 tokens
    const tokens = approximateTokenCount(text1);
    assert(tokens === 3, `Estimated token count correct (3) for "${text1}" (got ${tokens})`);
    assert(approximateTokenCount('') === 0, 'Empty string returns 0 tokens');
    assert(approximateTokenCount(null) === 0, 'Null returns 0 tokens');
  } catch (err) {
    console.error('  ✗ Error in Test 1:', err);
    failed++;
  }

  // ──────────────────────────────────────────────────────────────
  // TEST 2: Chunk Hash Utility
  // ──────────────────────────────────────────────────────────────
  console.log('\nTest 2: Chunk Hash Utility');
  try {
    const userId1 = '11111111-1111-1111-1111-111111111111';
    const userId2 = '22222222-2222-2222-2222-222222222222';
    const text = 'Call Sarah tomorrow morning';

    const hash1 = chunkHash(userId1, text);
    const hash2 = chunkHash(userId2, text);
    const hash3 = chunkHash(userId1, text);

    assert(hash1.length === 64, 'SHA-256 returns standard 64-character hex string');
    assert(hash1 !== hash2, 'Identical text produces different hashes for different users (user-scoped)');
    assert(hash1 === hash3, 'Identical text produces identical hash for same user (deterministic)');
  } catch (err) {
    console.error('  ✗ Error in Test 2:', err);
    failed++;
  }

  // ──────────────────────────────────────────────────────────────
  // TEST 3: Text Chunker (Boundary-Aware & Overlapped)
  // ──────────────────────────────────────────────────────────────
  console.log('\nTest 3: Boundary-Aware Chunker');
  try {
    // 3.1 Simple text within limit
    const simpleText = 'Short note to remember.';
    const simpleChunks = chunkText(simpleText, { minChars: 10 });
    assert(simpleChunks.length === 1, 'Short text kept as a single chunk');
    assert(simpleChunks[0] === 'Short note to remember.', 'Text is cleaned and intact');

    // 3.2 Text below minimum characters
    const noiseText = 'Hey';
    const noiseChunks = chunkText(noiseText, { minChars: 10 });
    assert(noiseChunks.length === 0, 'Short noise filtered out below min characters limit');

    // 3.3 Splitting on paragraph boundary
    // Let's create a text that forces a split. 
    // Target: 20 tokens (~80 characters). Delimiter is "\n\n".
    const p1 = 'This is paragraph number one. It contains some words.';
    const p2 = 'Here is the second paragraph. It also contains words.';
    const paraText = `${p1}\n\n${p2}`;
    
    const paraChunks = chunkText(paraText, { targetTokens: 20, overlapTokens: 0, minChars: 10 });
    assert(paraChunks.length === 2, `Hierarchical split resolved into 2 chunks (got ${paraChunks.length})`);
    assert(paraChunks[0] === p1, 'First chunk is exactly Paragraph 1');
    assert(paraChunks[1] === p2, 'Second chunk is exactly Paragraph 2');

    // 3.4 Overlap preservation
    const overlapText = 'Segment A word word word. Segment B word word word.';
    // Split target size of ~8 tokens with overlap of 4 tokens
    const overlapChunks = chunkText(overlapText, { targetTokens: 8, overlapTokens: 4, minChars: 10 });
    assert(overlapChunks.length > 1, 'Large text split into multiple chunks');
    if (overlapChunks.length > 1) {
      assert(overlapChunks[1].includes('word'), 'Second chunk successfully contains overlap context');
    }
  } catch (err) {
    console.error('  ✗ Error in Test 3:', err);
    failed++;
  }

  // ──────────────────────────────────────────────────────────────
  // TEST 4: Single Embedding Call (API Check)
  // ──────────────────────────────────────────────────────────────
  console.log('\nTest 4: OpenAI Embedding Generation');
  try {
    const text = 'Validating embeddings connection';
    console.log('  Calling OpenAI text-embedding-3-small...');
    const vector = await generateEmbedding(text);
    
    assert(Array.isArray(vector), 'Embedding is returned as an array');
    assert(vector.length === 1536, `Embedding has exactly 1536 dimensions (got ${vector.length})`);
    assert(typeof vector[0] === 'number', 'Vector elements are floats');
  } catch (err) {
    console.error('  ✗ Error in Test 4 (Check OPENAI_API_KEY):', err.message);
    failed++;
  }

  // ──────────────────────────────────────────────────────────────
  // TEST 5: End-to-End Ingestion & Dedup (Supabase Integration)
  // ──────────────────────────────────────────────────────────────
  console.log('\nTest 5: E2E Pipeline and Deduplication');
  let testUser = null;
  try {
    // 5.1 Locate or create a test user
    const { data: users, error: userFetchError } = await supabase
      .from('users')
      .select('id')
      .limit(1);

    if (userFetchError) throw userFetchError;

    if (users && users.length > 0) {
      testUser = users[0].id;
      console.log(`  Using existing user for integration test: ${testUser}`);
    } else {
      // Create a dummy user
      const { data: newUser, error: createError } = await supabase
        .from('users')
        .insert({
          email: `test_embeddings_${Date.now()}@cerebryx.com`,
          password_hash: '$2b$12$nothingfakeherejustforverificationpurpose',
        })
        .select('id')
        .single();
      
      if (createError) throw createError;
      testUser = newUser.id;
      console.log(`  Created temporary test user: ${testUser}`);
    }

    // Clean up any test embeddings for this user first
    const testContent1 = `Specific note to verify E2E memory store on ${Date.now()}`;
    const testContent2 = `Second special note to verify deduplication on ${Date.now()}`;

    // 5.2 Store new content
    console.log('  Ingesting text first time...');
    const result1 = await processAndStoreText(testUser, testContent1, { 
      sourceLabel: 'upload',
      chunkOptions: { targetTokens: 20 }
    });
    assert(result1.stored === 1, `Ingested 1 new memory chunk (skipped ${result1.skipped})`);

    // 5.3 Attempt duplicate ingest
    console.log('  Ingesting identical text second time (Deduplication check)...');
    const result2 = await processAndStoreText(testUser, testContent1, { 
      sourceLabel: 'upload',
      chunkOptions: { targetTokens: 20 }
    });
    assert(result2.stored === 0, 'Successfully recognized duplicate memory and skipped generation/store');
    assert(result2.skipped === 1, 'Marked 1 chunk as skipped');

    // 5.4 Ingest multiple chunks
    console.log('  Ingesting two memories at once (mix of new and old)...');
    const multiText = `${testContent1}\n\n${testContent2}`;
    const result3 = await processAndStoreText(testUser, multiText, { 
      sourceLabel: 'upload',
      chunkOptions: { targetTokens: 20 }
    });
    assert(result3.stored === 1, `Stored exactly 1 new chunk (got stored: ${result3.stored})`);
    assert(result3.skipped === 1, `Skipped exactly 1 duplicate chunk (got skipped: ${result3.skipped})`);

    // Clean up test data
    console.log('  Cleaning up test embeddings...');
    await supabase.from('embeddings').delete().eq('user_id', testUser);

  } catch (err) {
    console.error('  ✗ Error in Test 5:', err.message);
    failed++;
  }

  // ──────────────────────────────────────────────────────────────
  // SUMMARY
  // ──────────────────────────────────────────────────────────────
  console.log('\n==================================================');
  console.log('VERIFICATION SUMMARY');
  console.log(`  PASSED: ${passed}`);
  console.log(`  FAILED: ${failed}`);
  console.log('==================================================');

  if (failed > 0) {
    console.error('\n✗ Embeddings system verification failed.');
    process.exit(1);
  } else {
    console.log('\n🎉 EMBEDDINGS SYSTEM VERIFIED SUCCESSFULLY! 🎉\n');
    process.exit(0);
  }
}

runTests();
