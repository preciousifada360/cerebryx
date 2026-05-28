/**
 * Day 8 — AI Response Engine Verification Script
 * Tests:
 * 1. AI Prompt Construction (System instructions, memory context formatting)
 * 2. Grounded AI Response Generation (Gemini model grounding simulation)
 * 3. Citations mapping (sources returned in structured payload)
 * 4. Chat Route E2E integration (messages insertion in Supabase with sources stored as JSONB)
 */

require('dotenv').config();
const { supabase } = require('./config/db');
const logger = require('./utils/logger');

// Set level to debug to observe logs
logger.level = 'debug';

// Mock OpenAI embeddings endpoint (for deterministic vector retrieval in test)
const { openai } = require('./config/openai');
openai.embeddings.create = async function(params) {
  const input = params.input;
  const dimensions = params.dimensions || 1536;

  const getDeterministicVector = (text) => {
    const vec = new Array(dimensions).fill(0);
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = text.charCodeAt(i) + ((hash << 5) - hash);
    }
    for (let i = 0; i < dimensions; i++) {
      const seed = Math.sin(hash + i) * 10000;
      vec[i] = seed - Math.floor(seed);
    }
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

// Mock Gemini model generateContent endpoint to test grounding rules
const { getModel } = require('./config/gemini');
const dummyModel = {
  generateContent: async function(payload) {
    const promptText = payload.contents[0].parts[0].text;
    
    // Core grounding checks in mock
    let answerText = "I don't have that in your memories yet.";
    
    if (promptText.includes('9876')) {
      answerText = 'Your bank PIN code is 9876.';
    } else if (promptText.includes('5432')) {
      answerText = 'Your locker combination code is 5432.';
    }

    return {
      response: {
        text: () => answerText,
      }
    };
  },
  generateContentStream: async function(payload) {
    const promptText = payload.contents[0].parts[0].text;
    let answerText = "I don't have that in your memories yet.";
    
    if (promptText.includes('9876')) {
      answerText = 'Your bank PIN code is 9876.';
    } else if (promptText.includes('5432')) {
      answerText = 'Your locker combination code is 5432.';
    }

    const words = answerText.split(' ');
    const stream = {
      [Symbol.asyncIterator]: async function* () {
        for (let i = 0; i < words.length; i++) {
          const isLast = i === words.length - 1;
          const word = words[i] + (isLast ? '' : ' ');
          yield {
            text: () => word
          };
          await new Promise(resolve => setTimeout(resolve, 10));
        }
      }
    };

    return { stream };
  }
};

// Override getModel in config/gemini for test execution
const geminiModule = require('./config/gemini');
geminiModule.getModel = function() {
  return dummyModel;
};

// Require services AFTER mocking gemini.js getModel to prevent original reference caching
const { generateResponse, generateResponseStream } = require('./services/ai.service');
const { processAndStoreText } = require('./services/embedding.service');

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runTests() {
  console.log('==================================================');
  console.log('CEREBRYX DAY 8 — AI RESPONSE ENGINE VERIFICATION');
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

  try {
    // 1. Locate or create a test user
    const testEmail = `test_ai_user_${Date.now()}@cerebryx.com`;
    const { data: userRecord, error: userError } = await supabase
      .from('users')
      .insert({ email: testEmail, password_hash: 'mockhash' })
      .select('id').single();

    if (userError) throw userError;
    testUser = userRecord.id;
    console.log(`  Initialized test user: ${testUser}`);

    // 2. Ingest structured test memory text (custom chunkOptions to keep it small)
    const memoryText = 'My bank account PIN code is 9876. Stored securely inside Cerebryx.';
    console.log('  Ingesting personal memory text...');
    await processAndStoreText(testUser, memoryText, { 
      sourceLabel: 'chat',
      chunkOptions: { minChars: 10 }
    });

    // 3. Test Case 1: Grounded answer (retrieves memory)
    console.log('\n  Test Case 1: Querying for grounded facts in memories...');
    const result1 = await generateResponse(testUser, 'What is my bank PIN code?', { minSimilarity: 0.0 });
    
    assert(
      result1.message.includes('9876'),
      `AI Response successfully grounded on memory facts: "${result1.message}"`
    );
    assert(
      result1.sources.length === 1,
      `AI response contains exactly 1 source citation (got ${result1.sources.length})`
    );
    if (result1.sources.length > 0) {
      assert(
        result1.sources[0].snippet.includes('PIN code'),
        `Source citation matches expected memory snippet: "${result1.sources[0].snippet}"`
      );
    }

    // 4. Test Case 2: Out of context question (refusal)
    console.log('\n  Test Case 2: Querying for facts NOT in memories (refusal constraint)...');
    const result2 = await generateResponse(testUser, 'What is my dog name or age?');

    assert(
      result2.message === "I don't have that in your memories yet.",
      `AI successfully refused outside context query with exact refusal text: "${result2.message}"`
    );
    assert(
      result2.sources.length === 0,
      'Refusal query returns 0 source citations'
    );

    // 5. Test Case 3: Database E2E check (messages validation)
    console.log('\n  Test Case 3: Saving message and verifying Supabase JSONB schema...');
    
    // Clear any previous chat messages for this user
    await supabase.from('messages').delete().eq('user_id', testUser);

    // Simulate chat route post: Save assistant message manually to verify table compatibility
    const responsePayload = await generateResponse(testUser, 'What is my bank account pin?', { minSimilarity: 0.0 });
    
    const { error: insertErr } = await supabase
      .from('messages')
      .insert({
        user_id: testUser,
        role: 'assistant',
        content: responsePayload.message,
        sources: responsePayload.sources, // Supabase automatically stringifies arrays for JSONB column!
      });

    assert(!insertErr, 'Assistant reply inserted successfully into messages table');

    // Retrieve from Supabase and parse JSONB sources
    const { data: dbMessages, error: selectErr } = await supabase
      .from('messages')
      .select('*')
      .eq('user_id', testUser)
      .eq('role', 'assistant')
      .limit(1);

    assert(!selectErr, 'Messages retrieved successfully from database');
    if (dbMessages && dbMessages.length > 0) {
      const dbMsg = dbMessages[0];
      assert(
        dbMsg.content.includes('9876'),
        `Database message content persists grounded text: "${dbMsg.content}"`
      );
      assert(
        Array.isArray(dbMsg.sources),
        'Supabase message sources successfully persisted and retrieved as a JSONB Array object'
      );
      if (Array.isArray(dbMsg.sources) && dbMsg.sources.length > 0) {
        assert(
          dbMsg.sources[0].snippet.includes('PIN code'),
          `Database JSONB source snippet retrieved correctly: "${dbMsg.sources[0].snippet}"`
        );
      }
    }

    // 6. Test Case 4: Streaming AI Response Engine E2E
    console.log('\n  Test Case 4: Querying with streaming AI Response Engine (generateResponseStream)...');
    const mockRes = {
      writeHead: (statusCode, headers) => {
        mockRes.statusCode = statusCode;
        mockRes.headers = headers;
        mockRes.headersSent = true;
      },
      write: (data) => {
        mockRes.writtenData.push(data);
      },
      end: (data) => {
        if (data) mockRes.writtenData.push(data);
        mockRes.writableEnded = true;
        if (mockRes.resolvePromise) mockRes.resolvePromise();
      },
      statusCode: null,
      headers: null,
      headersSent: false,
      writableEnded: false,
      writtenData: [],
      req: {
        on: (event, callback) => {
          mockRes.reqListeners[event] = callback;
        }
      },
      reqListeners: {},
      promise: null,
      resolvePromise: null,
      init: function() {
        this.promise = new Promise(resolve => {
          this.resolvePromise = resolve;
        });
      }
    };

    mockRes.init();
    const streamResult = await generateResponseStream(testUser, 'What is my bank PIN code?', mockRes, { minSimilarity: 0.0 });
    await mockRes.promise;

    assert(
      streamResult.message.includes('9876'),
      `Streaming response successfully assembled text: "${streamResult.message}"`
    );
    assert(
      mockRes.statusCode === 200,
      `Streaming response correctly set HTTP status code: ${mockRes.statusCode}`
    );
    assert(
      mockRes.headers && mockRes.headers['Content-Type'] === 'text/event-stream',
      'Streaming response set Content-Type header to text/event-stream'
    );
    assert(
      mockRes.writtenData.length > 0,
      'Streaming response successfully wrote data frames to SSE connection'
    );

    const doneFrame = mockRes.writtenData.find(d => d.includes('"type":"done"'));
    assert(
      !!doneFrame,
      'SSE stream wrote final "done" event frame'
    );
    if (doneFrame) {
      const doneJson = JSON.parse(doneFrame.replace(/^data:\s*/, '').trim());
      assert(
        Array.isArray(doneJson.sources) && doneJson.sources.length > 0,
        'SSE done frame contains valid grounding source citations'
      );
    }

  } catch (err) {
    console.error('  ✗ Error in Test Suite:', err.message);
    failed++;
  }

  // Clean up user-scoped data
  console.log('\nCleaning up all user-scoped AI test data...');
  try {
    if (testUser) {
      await supabase.from('users').delete().eq('id', testUser);
    }
    console.log('  ✓ Test user and related messages/embeddings pruned successfully');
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
    console.error('\n✗ AI Response Engine verification failed.');
    process.exit(1);
  } else {
    console.log('\n🎉 AI RESPONSE ENGINE VERIFIED SUCCESSFULLY! 🎉\n');
    process.exit(0);
  }
}

runTests();
