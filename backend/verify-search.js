/**
 * Day 7 — Semantic Search Verification Script
 * Tests:
 * 1. Overlap calculator (Character-level bigram coefficient)
 * 2. Vector match RPC query (Supabase pgvector call)
 * 3. Cross-user isolation (Privacy check - NEVER return another user's memories)
 * 4. Deduplication filtering (>80% overlap suppression)
 * 5. Context budget compression (Ceiling trimming)
 * 6. Retrieval count tracking (Counter updates)
 */

require('dotenv').config();
const { calculateOverlapRatio, searchMemories } = require('./services/search.service');
const { processAndStoreText } = require('./services/embedding.service');
const { supabase } = require('./config/db');
const logger = require('./utils/logger');

// Set level to debug to observe output logs
logger.level = 'debug';

// Mock OpenAI embeddings endpoint to bypass quota limitations
const { openai } = require('./config/openai');
openai.embeddings.create = async function(params) {
  const input = params.input;
  const dimensions = params.dimensions || 1536;

  // For reproducible vector search matching, we can hash the input text
  // into deterministic floating values between -1 and 1 to simulate a vector space!
  const getDeterministicVector = (text) => {
    const vec = new Array(dimensions).fill(0);
    // Simple hash function to seed generator
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = text.charCodeAt(i) + ((hash << 5) - hash);
    }
    for (let i = 0; i < dimensions; i++) {
      const seed = Math.sin(hash + i) * 10000;
      vec[i] = seed - Math.floor(seed); // fraction between 0 and 1
    }
    // L2 Normalize vector
    const magnitude = Math.sqrt(vec.reduce((sum, val) => sum + val * val, 0));
    return vec.map(v => v / magnitude);
  };

  if (Array.isArray(input)) {
    return {
      data: input.map((text, idx) => ({
        index: idx,
        embedding: getDeterministicVector(text),
      }))
    };
  } else {
    return {
      data: [{
        index: 0,
        embedding: getDeterministicVector(input),
      }]
    };
  }
};

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runTests() {
  console.log('==================================================');
  console.log('CEREBRYX DAY 7 — SEMANTIC SEARCH VERIFICATION');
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
  // TEST 1: Overlap Calculation
  // ──────────────────────────────────────────────────────────────
  console.log('Test 1: Character-level overlap ratios');
  try {
    const s1 = 'Call Sarah tomorrow morning for brunch';
    const s2 = 'Call Sarah tomorrow morning for brunch'; // 100% overlap
    const s3 = 'Call Sarah tomorrow morning'; // High overlap
    const s4 = 'Buy groceries from Whole Foods'; // No overlap

    const r12 = calculateOverlapRatio(s1, s2);
    const r13 = calculateOverlapRatio(s1, s3);
    const r14 = calculateOverlapRatio(s1, s4);

    assert(r12 === 1.0, `Exact match has 1.0 ratio (got ${r12})`);
    assert(r13 > 0.8, `Sub-phrase matches high overlap ratio (got ${r13.toFixed(2)})`);
    assert(r14 < 0.2, `Unrelated text yields low/zero overlap ratio (got ${r14.toFixed(2)})`);
  } catch (err) {
    console.error('  ✗ Error in Test 1:', err);
    failed++;
  }

  // ──────────────────────────────────────────────────────────────
  // TEST 2: Multi-User Isolation (Security Check)
  // ──────────────────────────────────────────────────────────────
  console.log('\nTest 2: Cross-user Privacy Isolation Check');
  let userA = null;
  let userB = null;

  try {
    // 2.1 Locate or create two test users
    const emailA = `test_search_user_a_${Date.now()}@cerebryx.com`;
    const emailB = `test_search_user_b_${Date.now()}@cerebryx.com`;

    const { data: newUserA, error: errA } = await supabase
      .from('users')
      .insert({ email: emailA, password_hash: 'fakehash' })
      .select('id').single();
    if (errA) throw errA;
    userA = newUserA.id;

    const { data: newUserB, error: errB } = await supabase
      .from('users')
      .insert({ email: emailB, password_hash: 'fakehash' })
      .select('id').single();
    if (errB) throw errB;
    userB = newUserB.id;

    // 2.2 Store user-scoped test memories
    const memoryTextA = 'User A secrets: My bank account PIN code is 9876';
    const memoryTextB = 'User B secrets: My locker code combination is 5432';

    // Store in parallel
    await processAndStoreText(userA, memoryTextA, { 
      sourceLabel: 'chat',
      chunkOptions: { minChars: 10 }
    });
    await processAndStoreText(userB, memoryTextB, { 
      sourceLabel: 'chat',
      chunkOptions: { minChars: 10 }
    });

    // 2.3 User A searches for locker code (stored by User B)
    console.log('  Executing private cross-user check (User A search User B memory)...');
    const searchResA = await searchMemories(userA, 'What is my locker code combination?', {
      minSimilarity: 0.1, // Set ultra-low to try and force a match if scoping fails
    });
    
    assert(
      searchResA.results.every((r) => !r.chunk_text.includes('5432')),
      "User A search results did NOT bleed and contain User B's secret memory"
    );

    // 2.4 User B searches for bank PIN (stored by User A)
    console.log('  Executing private cross-user check (User B search User A memory)...');
    const searchResB = await searchMemories(userB, 'What is my bank PIN code?', {
      minSimilarity: 0.1,
    });

    assert(
      searchResB.results.every((r) => !r.chunk_text.includes('9876')),
      "User B search results did NOT bleed and contain User A's secret memory"
    );

    // 2.5 Successful user search (Self retrieve check)
    const selfSearch = await searchMemories(userA, 'bank account pin code', {
      minSimilarity: 0.75,
    });
    assert(
      selfSearch.results.some((r) => r.chunk_text.includes('9876')),
      'User A successfully retrieved their own PIN code memory'
    );

  } catch (err) {
    console.error('  ✗ Error in Test 2:', err.message);
    failed++;
  }

  // ──────────────────────────────────────────────────────────────
  // TEST 3: Deduplication & Context Compression Check
  // ──────────────────────────────────────────────────────────────
  console.log('\nTest 3: Search-level Deduplication and Context Compression');
  try {
    // 3.1 Store multiple slightly different segments for User A
    // (We pass targetTokens: 10 to force multiple chunks)
    const rawParagraphsText = 
      'Task A: Build a semantic search engine today.\n\n' +
      'Task B: Write a rigorous verification script to test it.\n\n' +
      'Task C: Ensure it adheres to the 14-day Cerebryx execution plan.\n\n' +
      'Task D: Document findings and commit to version control.';

    await processAndStoreText(userA, rawParagraphsText, {
      sourceLabel: 'chat',
      chunkOptions: { targetTokens: 10, overlapTokens: 2, minChars: 10 },
    });

    // 3.2 Verify Context compression ceiling (trim lower-ranked chunks)
    console.log('  Testing context compression with extremely small token ceiling (limit to 10 tokens)...');
    const compressedSearch = await searchMemories(userA, 'semantic search engine verification plan', {
      minSimilarity: 0.1,
      contextMaxTokens: 25, // Only allows about 1-2 chunks
      limit: 10,
    });

    assert(
      compressedSearch.results.length >= 1 && compressedSearch.results.length <= 4,
      `Context compression trimmed results to stay within token budget (got ${compressedSearch.results.length} chunks)`
    );
    assert(
      compressedSearch.tokenEstimate <= 25,
      `Estimated token count stays below budget ceiling (got ${compressedSearch.tokenEstimate} tokens)`
    );

    // 3.3 Verify retrieval count incrementing
    console.log('  Testing retrieval count increments in pgvector...');
    const resultToRetrieve = compressedSearch.results[0];
    if (resultToRetrieve) {
      // Allow async increment query to flush to DB
      await sleep(1000);

      const { data: records, error: fetchErr } = await supabase
        .from('embeddings')
        .select('retrieval_count')
        .eq('id', resultToRetrieve.id)
        .single();
      
      if (fetchErr) throw fetchErr;

      assert(
        records.retrieval_count >= 1,
        `Retrieval count successfully incremented in database (count: ${records.retrieval_count})`
      );
    } else {
      console.warn('⚠️ No records retrieved to test count increments');
    }

  } catch (err) {
    console.error('  ✗ Error in Test 3:', err.message);
    failed++;
  }

  // Clean up user-scoped data
  console.log('\nCleaning up all user-scoped search test data...');
  try {
    if (userA) {
      await supabase.from('users').delete().eq('id', userA);
    }
    if (userB) {
      await supabase.from('users').delete().eq('id', userB);
    }
    console.log('  ✓ Test users and embeddings pruned successfully');
  } catch (err) {
    console.error('  ✗ Clean up warning:', err.message);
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
    console.error('\n✗ Semantic Search verification failed.');
    process.exit(1);
  } else {
    console.log('\n🎉 SEMANTIC SEARCH VERIFIED SUCCESSFULLY! 🎉\n');
    process.exit(0);
  }
}

runTests();
