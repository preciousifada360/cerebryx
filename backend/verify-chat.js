/**
 * Day 5 — Chat Endpoints & Rate Limiter Verification Script
 * Starts a local instance of the Express server and executes
 * E2E tests for message uploads, conversation history fetching,
 * token authorization checks, and custom rate limiters.
 */

require('dotenv').config();

// Mock OpenAI embeddings endpoint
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
    return { data: input.map((text, idx) => ({ index: idx, embedding: getDeterministicVector(text) })) };
  } else {
    return { data: [{ index: 0, embedding: getDeterministicVector(input) }] };
  }
};

// Mock Gemini model
const geminiModule = require('./config/gemini');
const dummyModel = {
  generateContent: async function(payload) {
    return { response: { text: () => "I don't have that in your memories yet." } };
  },
  generateContentStream: async function(payload) {
    const answerText = "I don't have that in your memories yet.";
    const words = answerText.split(' ');
    const stream = {
      [Symbol.asyncIterator]: async function* () {
        for (let i = 0; i < words.length; i++) {
          const isLast = i === words.length - 1;
          const word = words[i] + (isLast ? '' : ' ');
          yield { text: () => word };
          await new Promise(resolve => setTimeout(resolve, 5));
        }
      }
    };
    return { stream };
  }
};
geminiModule.getModel = function() {
  return dummyModel;
};

const app = require('./server');
const { supabase } = require('./config/db');

async function runTests() {
  console.log('=== Cerebryx Day 5 — Chat & Rate Limiting Verification ===\n');

  // Clean database test data
  console.log('Cleaning up previous test data...');
  await supabase.from('users').delete().eq('email', 'test-chat@cerebryx.ai');
  console.log('✓ Database clean\n');

  // Bind server to a dynamic free port
  const server = app.listen(0, async () => {
    const port = server.address().port;
    const baseUrl = `http://localhost:${port}`;
    console.log(`Test server listening on ${baseUrl}\n`);

    let passed = 0;
    let failed = 0;

    let accessToken = '';

    try {
      // -------------------------------------------------------------
      // Setup: Register & Login Test User
      // -------------------------------------------------------------
      const registerRes = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'test-chat@cerebryx.ai',
          password: 'password123',
        }),
      });

      const registerData = await registerRes.json();
      if (registerRes.status === 201 && registerData.accessToken) {
        accessToken = registerData.accessToken;
      } else {
        throw new Error('Failed to set up test user: ' + JSON.stringify(registerData));
      }

      // -------------------------------------------------------------
      // Test 1: Send Chat Message (Authorized)
      // -------------------------------------------------------------
      console.log('Test 1: Send Chat Message (Authorized)...');
      const chatRes = await fetch(`${baseUrl}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          message: 'Hello, this is a test seed memory.',
        }),
      });

      const bodyText = await chatRes.text();
      
      // Parse SSE frames
      const lines = bodyText.split('\n');
      let fullMessage = '';
      let sources = [];
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.substring(6).trim());
            if (data.type === 'token') {
              fullMessage += data.text;
            } else if (data.type === 'done') {
              sources = data.sources;
            }
          } catch (e) {}
        }
      }

      if (
        chatRes.status === 200 &&
        fullMessage === "I don't have that in your memories yet." &&
        Array.isArray(sources)
      ) {
        console.log('✓ Successfully sent chat and received streamed grounded response');
        passed++;
      } else {
        console.log('✗ Failed to send chat message:', chatRes.status, { fullMessage, sources });
        failed++;
      }

      // -------------------------------------------------------------
      // Test 2: Send Chat Message (Unauthorized)
      // -------------------------------------------------------------
      console.log('\nTest 2: Send Chat Message (Unauthorized)...');
      const unauthChatRes = await fetch(`${baseUrl}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: 'Hello, I have no token.',
        }),
      });

      const unauthChatData = await unauthChatRes.json();
      if (unauthChatRes.status === 401 && unauthChatData.code === 'TOKEN_MISSING') {
        console.log('✓ Blocked unauthorized request with 401 TOKEN_MISSING');
        passed++;
      } else {
        console.log('✗ Failed to block unauthorized request:', unauthChatRes.status, unauthChatData);
        failed++;
      }

      // -------------------------------------------------------------
      // Test 3: Send Chat Message (Validation Error — Empty)
      // -------------------------------------------------------------
      console.log('\nTest 3: Chat Input Validation (Empty Message)...');
      const emptyChatRes = await fetch(`${baseUrl}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          message: '   ',
        }),
      });

      const emptyChatData = await emptyChatRes.json();
      if (emptyChatRes.status === 400 && emptyChatData.error) {
        console.log('✓ Blocked empty message with 400 Bad Request');
        passed++;
      } else {
        console.log('✗ Failed to block empty message:', emptyChatRes.status, emptyChatData);
        failed++;
      }

      // -------------------------------------------------------------
      // Test 4: Retrieve Message History (E2E History check)
      // -------------------------------------------------------------
      console.log('\nTest 4: Retrieve Conversation History...');
      const historyRes = await fetch(`${baseUrl}/messages`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const historyData = await historyRes.json();
      if (
        historyRes.status === 200 &&
        Array.isArray(historyData.messages) &&
        historyData.messages.length >= 2
      ) {
        // Conversation thread must have user message followed by assistant message (latest first)
        const latest = historyData.messages[0]; // assistant placeholder
        const previous = historyData.messages[1]; // user text

        if (latest.role === 'assistant' && previous.role === 'user') {
          console.log('✓ Successfully retrieved full message history thread');
          passed++;
        } else {
          console.log('✗ Message history order mismatch:', historyData.messages);
          failed++;
        }
      } else {
        console.log('✗ Failed to retrieve message history:', historyRes.status, historyData);
        failed++;
      }

      // -------------------------------------------------------------
      // Test 5: Verify User Isolation in GET /messages
      // -------------------------------------------------------------
      console.log('\nTest 5: Verify User Isolation (Retrieving other history blocked)...');
      // Create a second user
      const registerRes2 = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'test-chat-2@cerebryx.ai',
          password: 'password123',
        }),
      });
      const registerData2 = await registerRes2.json();
      const accessToken2 = registerData2.accessToken;

      const historyRes2 = await fetch(`${baseUrl}/messages`, {
        headers: {
          Authorization: `Bearer ${accessToken2}`,
        },
      });
      const historyData2 = await historyRes2.json();

      // Second user history must be completely empty!
      if (historyRes2.status === 200 && historyData2.messages.length === 0) {
        console.log('✓ Confirmed user isolation — second user cannot read first user logs');
        passed++;
      } else {
        console.log('✗ Failed user isolation check:', historyRes2.status, historyData2);
        failed++;
      }

      // Clean up second user
      await supabase.from('users').delete().eq('email', 'test-chat-2@cerebryx.ai');

      // -------------------------------------------------------------
      // Test 6: Rate Limiting Throttling (Trigger 429)
      // -------------------------------------------------------------
      console.log('\nTest 6: User Throttling Rate Limiter (Trigger 429)...');
      // We will perform successive requests up to process.env.RATE_LIMIT_MAX_REQUESTS (default 20)
      // Let's fire 20 requests rapidly (which should pass or be throttled if max limit reached)
      // and expect the 21st to return 429.
      const limit = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 20;
      console.log(`Firing ${limit} requests quickly to trigger rate limit...`);

      let lastStatus = 0;
      let lastBody = null;

      for (let i = 0; i < limit + 1; i++) {
        const res = await fetch(`${baseUrl}/chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            message: `Rate limiting check request #${i}`,
          }),
        });
        
        lastStatus = res.status;
        if (res.status === 429) {
          lastBody = await res.json();
          break; // successfully caught
        } else {
          await res.text(); // consume SSE stream text
        }
      }

      if (lastStatus === 429 && lastBody.error && lastBody.retryAfter) {
        console.log(`✓ Throttler active. Caught 429 on request limit. Retry-after: ${lastBody.retryAfter}s`);
        passed++;
      } else {
        console.log('✗ Rate limiter failed to trigger 429:', lastStatus, lastBody);
        failed++;
      }

    } catch (err) {
      console.error('Unhandled test execution error:', err);
      failed++;
    } finally {
      // Clean up database test records
      console.log('\nCleaning up database test records...');
      await supabase.from('users').delete().eq('email', 'test-chat@cerebryx.ai');
      console.log('✓ Cleanup complete');

      // Close server
      console.log('Shutting down test server...');
      server.close(() => {
        console.log('Server offline');
        console.log(`\n=== Results: ${passed} passed, ${failed} failed ===`);
        if (failed === 0) {
          console.log('\n🎉 E2E Chat & Rate Limiting tests passed successfully!');
        } else {
          console.log('\n⚠️ Integration tests encountered errors.');
        }
        process.exit(failed > 0 ? 1 : 0);
      });
    }
  });
}

runTests().catch((err) => {
  console.error('Failed to run E2E chat test suite:', err);
  process.exit(1);
});
