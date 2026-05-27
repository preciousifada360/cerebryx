# Antigravity Test Checklists — Cerebryx

> Use these when the daily plan says **ANTIGRAVITY**.
> Every item must pass before moving to the next step. Do not carry broken code forward.

---

## The Rule

If a checklist item fails:
1. Read the error message carefully
2. Ask Claude: "Why would this fail?" (architecture question)
3. Ask Gemini: "Fix this error: [paste full error message and relevant code]"
4. Re-run the failing check
5. Only move forward when all items pass

---

## DAY-01 — Project Scaffold

```
[ ] Run: cd backend && npm install — no errors
[ ] Run: cd mobile && npm install — no errors

[ ] Verify server.js is complete (from GEMINI-00):
    node -e "require('./backend/server.js')"
    → Must NOT crash on require — if it does, a dependency or import path is wrong

[ ] Verify errorHandler.js exists at /backend/middleware/errorHandler.js (from GEMINI-29)
    → Must export a function with 4 parameters: (err, req, res, next)

[ ] Verify notFound.js exists at /backend/middleware/notFound.js (from GEMINI-29)
    → Must export a function that returns 404 JSON

[ ] Start backend: cd backend && npm run dev
    → Must log: "Cerebryx backend running on port 3000"
    → Must log: "Supabase connected successfully"
    → Must NOT crash

[ ] Test health endpoint: curl http://localhost:3000/health
    → Must return: {"status":"ok","timestamp":"...","uptime":...}

[ ] Test 404 handler: curl http://localhost:3000/nonexistent-route
    → Must return 404: {"error":"Route not found","code":"NOT_FOUND"}
    → Must NOT return HTML (the default Express 404 page)

[ ] Run: npx expo start — mobile app launches without crashing
[ ] Verify: .env file exists in /backend but does NOT appear in git status
[ ] Verify: .gitignore covers .env, node_modules, .expo
[ ] Verify: theme.js exists at /mobile/src/config/theme.js and exports a theme object
[ ] Verify: theme.js has colors, typography, spacing, borderRadius, shadows
[ ] Open theme.js and confirm primary color is NOT #007AFF (must be a custom indigo/teal)
[ ] Commit: git add -A && git commit -m "Day 1: server.js + middleware + scaffold + theme"
```

---

## DAY-02 — Database Setup

```
[ ] In Supabase SQL Editor: SELECT * FROM pg_extension WHERE extname = 'vector';
    → Must return exactly 1 row. If 0 rows: run CREATE EXTENSION IF NOT EXISTS vector; first

[ ] Run all SQL from 03_DATABASE_SCHEMA.md in order (Steps 1–8)

[ ] Verify tables exist:
    SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';
    → Must see: users, sessions, messages, embeddings

[ ] Verify vector column:
    SELECT column_name, udt_name FROM information_schema.columns WHERE table_name = 'embeddings';
    → chunk_text: text, vector: must show "vector"

[ ] Verify SQL functions exist:
    SELECT routine_name FROM information_schema.routines WHERE routine_schema = 'public';
    → Must see: search_memories, increment_retrieval_count

[ ] Test db.js connection: cd backend && node -e "require('./config/db').testConnection()"
    → Must log: "Supabase connected successfully"

[ ] Commit: git add -A && git commit -m "Day 2: database schema + Supabase connection"
```

---

## DAY-03 — Authentication

```
[ ] Start backend: cd backend && npm run dev
    → Must start without errors, should log: "Server running on port 3000"

[ ] Test register (replace with your own email):
    curl -X POST http://localhost:3000/auth/register \
      -H "Content-Type: application/json" \
      -d '{"email":"test@example.com","password":"testpass123"}'
    → Must return 201 with { user: {...}, accessToken: "...", refreshToken: "..." }

[ ] Test duplicate register (same email):
    → Must return 409, NOT 500

[ ] Test login:
    curl -X POST http://localhost:3000/auth/login \
      -H "Content-Type: application/json" \
      -d '{"email":"test@example.com","password":"testpass123"}'
    → Must return 200 with tokens

[ ] Test wrong password:
    → Must return 401 (not 500, not 403)

[ ] Test token refresh:
    curl -X POST http://localhost:3000/auth/refresh \
      -H "Content-Type: application/json" \
      -d '{"refreshToken":"[paste refresh token from login]"}'
    → Must return new accessToken

[ ] Start mobile: cd mobile && npx expo start
[ ] Open on physical device using Expo Go (NOT just emulator)
[ ] Test Register screen: create a real account end-to-end
[ ] Test Login screen: log in with the account
[ ] Verify: after login, navigates to the app (even if it's blank)
[ ] Open Expo DevTools → confirm no red errors in console

[ ] Commit: git add -A && git commit -m "Day 3: auth working end-to-end"
```

---

## DAY-04 — Onboarding + Navigation

```
[ ] Fresh install (clear app data OR use a second phone/simulator):
    → App must show onboarding screens, NOT login screen

[ ] Swipe through all 3 onboarding slides manually
    → Each slide must show correct icon, title, and subtitle

[ ] Tap "Skip" on onboarding slide 1
    → Must jump directly to SeedBrainScreen

[ ] On SeedBrainScreen: placeholder text must be visible in the input

[ ] Submit seed text: type something and tap "Save to my brain"
    → If backend is running: must succeed and navigate to app
    → If backend is not yet integrated: can show error, but must not crash

[ ] Close and reopen the app
    → Must show Login screen, NOT onboarding (onboarding_complete flag is set)

[ ] After logging in: must see 4 tabs (Home, Chat, Upload, Settings)
[ ] Tap each tab: must navigate without crash

[ ] Test on physical device (mandatory — not just emulator):
    → Check keyboard behaviour: input must be visible above keyboard
    → Check safe area: content must not overlap notch or home indicator
    → Check tab bar: must not overlap content

[ ] HomeScreen tests (GEMINI-28):
    → Open Home tab after logging in — must NOT show a blank placeholder
    → Greeting must match time of day ("Good morning" / "Good afternoon" / "Good evening")
    → Memory count subheader must show a number (0 if no memories yet)
    → "Ask anything" bar must be tappable — confirm it navigates to Chat tab
    → "Upload notes" and "Voice note" quick action cards must both be visible and tappable
    → If no memories: empty state card must appear in Recent Memories section (not a crash)

[ ] Confirm useFocusEffect works:
    → Upload a note, navigate to Home — count must update without a full app restart

[ ] Pull-to-refresh works on HomeScreen

[ ] Commit: git add -A && git commit -m "Day 4: onboarding + navigation + HomeScreen"
```

---

## DAY-05 — Chat API + Rate Limiting

```
[ ] Start backend, confirm /health returns 200:
    curl http://localhost:3000/health
    → { "status": "ok", "timestamp": "...", "uptime": ... }

[ ] Test /chat without auth:
    curl -X POST http://localhost:3000/chat \
      -H "Content-Type: application/json" \
      -d '{"message":"hello"}'
    → Must return 401

[ ] Get a valid token (login first), then test /chat with auth:
    curl -X POST http://localhost:3000/chat \
      -H "Content-Type: application/json" \
      -H "Authorization: Bearer YOUR_TOKEN" \
      -d '{"message":"hello"}'
    → Must return 200 with { message: "...", sources: [] }

[ ] Check Supabase: open messages table in Table Editor
    → A new row must exist with your message

[ ] Test GET /messages:
    curl http://localhost:3000/messages \
      -H "Authorization: Bearer YOUR_TOKEN"
    → Must return your messages array

[ ] Test rate limiting — run this 25 times fast:
    for i in $(seq 1 25); do
      curl -s -o /dev/null -w "%{http_code}\n" \
        -X POST http://localhost:3000/chat \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer YOUR_TOKEN" \
        -d '{"message":"test"}'
    done
    → First 20 must return 200, requests 21-25 must return 429

[ ] Create a second test account, confirm GET /messages does NOT return first account's messages

[ ] Commit: git add -A && git commit -m "Day 5: chat API + rate limiting"
```

---

## DAY-06 — Embeddings System

```
[ ] Confirm OPENAI_API_KEY is set in .env

[ ] Test the embedding service:
    cd backend && node -e "
      require('dotenv').config();
      const { generateEmbedding } = require('./services/embedding.service');
      generateEmbedding('This is a test').then(v => {
        console.log('Vector length:', v.length);
        console.log('First 3 values:', v.slice(0, 3));
      }).catch(console.error);
    "
    → Must log: Vector length: 1536
    → Must NOT log any error

[ ] Test processAndStoreText:
    cd backend && node -e "
      require('dotenv').config();
      const { processAndStoreText } = require('./services/embedding.service');
      processAndStoreText('USER-ID-FROM-SUPABASE', 'This is my first memory. I want to remember this forever.', { sourceLabel: 'test' })
        .then(console.log).catch(console.error);
    "
    → Must return: { stored: 1, skipped: 0 }

[ ] Open Supabase Table Editor → embeddings table
    → Must see 1 row with: user_id, chunk_text, chunk_hash, and a non-null vector column
    → The vector column should show a long array like [0.023, -0.014, ...]

[ ] Test deduplication: run the same processAndStoreText command again
    → Must return: { stored: 0, skipped: 1 } (not stored twice)

[ ] Confirm vector dimension in Supabase:
    SELECT array_length(vector::float[], 1) FROM embeddings LIMIT 1;
    → Must return: 1536

[ ] Commit: git add -A && git commit -m "Day 6: embeddings system"
```

---

## DAY-07 — Semantic Search

```
[ ] First, seed some test memories for TWO different users:
    - Create User A and User B via /auth/register
    - Store 5+ memories for User A (use processAndStoreText with User A's ID)
    - Store 5+ memories for User B (different content)

[ ] Test search as User A:
    cd backend && node -e "
      require('dotenv').config();
      const { searchMemories } = require('./services/search.service');
      searchMemories('USER-A-ID', 'something you stored for user A')
        .then(r => { console.log('Results:', r.results.length); console.log(r.results[0]); })
        .catch(console.error);
    "
    → Must return results that belong to User A only

[ ] CRITICAL — test user isolation:
    cd backend && node -e "
      require('dotenv').config();
      const { searchMemories } = require('./services/search.service');
      searchMemories('USER-A-ID', 'something only stored for user B')
        .then(r => console.log('Results for A searching B content:', r.results.length))
        .catch(console.error);
    "
    → Must return: Results: 0 (User A cannot find User B's memories)

[ ] Test with a real natural language query:
    If you stored "Call Sarah tomorrow about the proposal"
    Search: "sarah"
    → Must return that memory in results

[ ] Test similarity threshold:
    Search for something completely unrelated to anything stored
    → Must return: Results: 0 (filtered by 0.75 threshold)

[ ] Verify retrieval_count increments:
    Run search twice for the same content
    → Check Supabase embeddings table: retrieval_count should be 2

[ ] Commit: git add -A && git commit -m "Day 7: semantic search user-scoped"
```

---

## DAY-08 — AI Response Engine

```
[ ] Confirm GEMINI_API_KEY is set in .env

[ ] Test generateResponse end to end:
    cd backend && node -e "
      require('dotenv').config();
      const { generateResponse } = require('./services/ai.service');
      generateResponse('USER-A-ID', 'What did I store about [something you actually stored]?')
        .then(r => {
          console.log('Message:', r.message);
          console.log('Sources count:', r.sources.length);
          console.log('First source snippet:', r.sources[0]?.snippet);
        }).catch(console.error);
    "
    → Message must reference content from stored memories (not hallucinated)
    → Sources must be non-empty

[ ] Test "I don't know" behaviour:
    generateResponse('USER-A-ID', 'What is the capital of Mars?')
    → Must contain "don't have that in your memories" (not a made-up answer)

[ ] Test via the API:
    curl -X POST http://localhost:3000/chat \
      -H "Authorization: Bearer USER-A-TOKEN" \
      -H "Content-Type: application/json" \
      -d '{"message":"What did I say about [something stored]?"}'
    → Response must include sources array with at least 1 source

[ ] Check Supabase messages table:
    → Both user message and assistant message rows must be stored
    → Assistant message must have sources JSONB column populated

[ ] Commit: git add -A && git commit -m "Day 8: AI response engine + citations"
```

---

## DAY-09 — Streaming Chat + Mobile UI

```
[ ] Test SSE stream from command line:
    curl -X POST http://localhost:3000/chat \
      -H "Authorization: Bearer YOUR_TOKEN" \
      -H "Content-Type: application/json" \
      -H "Accept: text/event-stream" \
      -d '{"message":"What do I know about [something stored]?"}' \
      --no-buffer
    → Should see streaming: data: {"type":"token","text":"..."}
    → Final line: data: {"type":"done","sources":[...]}

[ ] Test SSE disconnection: start a request, press Ctrl+C midway
    → Backend should log that the client disconnected and stop generating

[ ] Mobile test — open Chat screen on physical device:
    → Must show EmptyState when no messages
    → Type a message and send
    → Must see TypingIndicator appear (3 animated dots)
    → TypingIndicator must disappear when tokens start arriving
    → Text must appear token by token (streaming)
    → After response: "Based on X memories" row must appear below AI bubble
    → Tap the sources row: must expand and show memory snippets

[ ] Test error state: turn off backend, send a message
    → Must show an error state in the chat (not crash the app)

[ ] Scroll behaviour: send 10+ messages
    → List must auto-scroll to newest message
    → User can scroll up to read older messages without being snapped back down

[ ] Test on physical device (mandatory):
    → Keyboard must not cover the input bar
    → Messages must be readable in both light and dark areas

[ ] Offline handling tests (GEMINI-30 — requires physical device):
    → Enable Airplane Mode on device
    → Open Chat — offline banner must slide in from top (amber/warning colour)
    → Send button must be greyed out and disabled
    → Tap the disabled send button — nothing must happen (no crash, no spinner)
    → Disable Airplane Mode
    → "Back online" toast must appear within 3 seconds
    → Send button must re-enable
    → Send a message — must work normally again

[ ] Test 503 handling (simulate Render cold start):
    → Stop the backend server
    → Send a message from the mobile app
    → Must show: "Cerebryx is starting up. Please wait 30 seconds and try again."
    → Must NOT show a raw error object or crash

[ ] Commit: git add -A && git commit -m "Day 9: streaming chat + offline handling"
```

---

## DAY-10 — Ingestion + Timeline

```
[ ] Test /upload endpoint:
    curl -X POST http://localhost:3000/upload \
      -H "Authorization: Bearer YOUR_TOKEN" \
      -H "Content-Type: application/json" \
      -d '{"text":"Team sync notes from Monday. Sarah is leading the design sprint. The launch was pushed to Q3. Budget approved for $5000 in tooling. Need to decide which tools by end of month.", "sourceLabel": "meeting notes"}'
    → Must return { stored: X, skipped: 0 }
    → X should be > 0

[ ] Verify in Supabase embeddings table:
    → New rows should appear with source_label: "meeting notes"

[ ] Test via mobile Upload screen on physical device:
    → Paste the same notes into the text area
    → Tap "Save to brain"
    → Must show loading state while processing
    → Must show success toast with stored count
    → Input must clear after success

[ ] Test Chat: ask about something from the uploaded notes
    → AI must answer using the uploaded content, not hallucinate

[ ] Open Timeline screen:
    → Must show all stored memories
    → Must be grouped by date (Today / Yesterday / etc.)
    → Must show total count in the header

[ ] Tap a memory card:
    → Must open the full memory modal
    → Must show the complete chunk text (scrollable)
    → "Ask about this →" must navigate to Chat with the text pre-filled

[ ] Pull-to-refresh on Timeline:
    → Must reload and show updated list

[ ] Test empty state: create a brand new account, open Timeline
    → Must show empty state with CTA, not a blank screen or error

[ ] Commit: git add -A && git commit -m "Day 10: ingestion + memory timeline"
```

---

## DAY-11 — Voice Input + Retrieval Quality

```
[ ] Test voice input on physical device (emulator cannot test mic):
    → Open Chat screen
    → Press and hold the voice button
    → Speak clearly: "Remind me to call Sarah about the proposal"
    → Release button
    → "Transcribing..." indicator must appear
    → Transcribed text must fill the chat input within 3-5 seconds

[ ] Test voice input error handling:
    → Deny microphone permission in phone settings, try to record
    → Must show a clear message explaining the permission is needed (not crash)

[ ] Test voice in Upload screen:
    → Tap voice button, speak, release
    → Transcript must APPEND to any existing text (not replace it)

[ ] Test retrieval improvements:
    Store content about "Sarah and the proposal"
    
    Test 1 — exact match:
    Query: "Sarah proposal"
    → Must return the relevant memory

    Test 2 — low relevance filtering:
    Query: something completely unrelated to all stored content
    → Must return 0 results (not garbage results)

    Test 3 — deduplication:
    Store the same note twice
    → Should be skipped (dedup check)
    → If somehow both stored, they should not BOTH appear in search results

[ ] Check search logging in backend console:
    → Should see: query time, results before filtering, results after filtering

[ ] Commit: git add -A && git commit -m "Day 11: voice input + retrieval improvements"
```

---

## DAY-12 — UI Polish + Settings

```
[ ] Dark mode test (physical device required):
    → Go to phone Settings → Display → Dark Mode → Enable
    → Every screen in the app must update automatically
    → Backgrounds must be dark (#0F0F12 range, not pure black)
    → Text must be readable (light colored)
    → Borders and dividers must be visible but subtle
    → Primary colors must still be distinguishable on dark backgrounds

[ ] Empty state test (new account):
    → Chat: must show empty state with icon, headline, subtitle, and CTA button
    → Timeline: must show empty state
    → Tap the CTA: must navigate to Upload

[ ] Micro-interactions test on physical device:
    → Send a chat message: must feel a light vibration (haptic)
    → Press the send button: must scale down and spring back
    → New chat bubbles: must slide in smoothly (not snap in abruptly)

[ ] Settings screen test:
    → Email address displayed correctly
    → Memory count shows the correct number
    → "Export my data" — tap it:
      → Must trigger the system share sheet with a .txt containing your memories
    → "Clear all memories" — tap it:
      → Must show confirmation dialog
      → Confirm: Timeline must show 0 memories after
    → "Delete account" — tap it:
      → Must require typing DELETE
      → On confirm: must log out and return to onboarding

[ ] Test all screens in dark mode — look for:
    → Any white/light backgrounds that did not update
    → Any text that is unreadable (too low contrast)
    → Any hardcoded colors (should have all come from theme.js)

[ ] Physical device keyboard test across all text inputs:
    → Inputs must be visible above the keyboard
    → No content must be hidden behind keyboard

[ ] Commit: git add -A && git commit -m "Day 12: UI polish + dark mode + settings"
```

---

## DAY-13 — Notifications + Logging + Deploy

```
[ ] Test push notification setup (physical device):
    → Open app fresh on a real device
    → Permission dialog must appear: "Cerebryx wants to send notifications"
    → Allow it
    → Check Supabase users table: push_token column must be populated for your user

[ ] Test push notification:
    curl -X POST http://localhost:3000/notify/test \
      -H "Authorization: Bearer YOUR_TOKEN"
    → Must return { success: true } or similar
    → Within 30 seconds: a push notification must appear on the physical device
    → Tap the notification: must open the app

[ ] Test logging:
    → Send a request to any endpoint
    → Check backend console: must see JSON log lines with method, url, statusCode, responseTime
    → Trigger an error (bad request): must see error logged with stack trace
    → Log must NOT include raw passwords or full JWT tokens

[ ] Backend deployment to Render:
    → Push code to GitHub
    → Connect repo to Render, create Web Service
    → Set all environment variables in Render dashboard (from 04_ENV_TEMPLATE.md production list)
    → Wait for deployment to complete

[ ] Test live Render URL:
    curl https://your-app.onrender.com/health
    → Must return: { "status": "ok", ... }

[ ] Test full flow against live backend:
    → Update mobile EXPO_PUBLIC_API_BASE_URL to Render URL
    → Restart mobile app
    → Register new account against live backend
    → Send a chat message
    → Upload a note
    → Open Timeline
    → All must work against the live Render URL

[ ] Commit: git add -A && git commit -m "Day 13: backend deployed + notifications + logging"
```

---

## DAY-14 — Final Build + Live Test

```
PRE-BUILD CHECKLIST:
[ ] app.json: name is "Cerebryx" (not "cerebryx" or default)
[ ] app.json: version is "1.0.0"
[ ] app.json: bundleIdentifier is set (iOS) e.g. com.yourname.cerebryx
[ ] app.json: package is set (Android) e.g. com.yourname.cerebryx
[ ] assets/icon.png: must be 1024x1024 PNG (your custom icon, not Expo default)
[ ] assets/splash.png: must exist
[ ] mobile .env: EXPO_PUBLIC_API_BASE_URL points to live Render URL (not localhost)
[ ] All permissions declared in app.json

SHARE SHEET TEST:
[ ] Open Safari or any app on your phone
[ ] Select some text → Share → find Cerebryx in share sheet
[ ] Tap Cerebryx
[ ] Must see: "Saving to your brain..." toast
[ ] Must see: "Saved! X memories added" confirmation
[ ] Open Timeline in app: new memories must appear

EAS BUILD:
[ ] Run: eas build --platform android --profile preview
[ ] Wait for build to complete (usually 10-20 minutes)
[ ] Download the APK from the Expo dashboard
[ ] Install on Android device: enable "Install unknown apps" if prompted

END-TO-END LIVE TEST (on the final APK):
[ ] Register a fresh account
[ ] Complete onboarding, add seed memory
[ ] Upload notes via Upload screen
[ ] Ask questions in Chat: confirm streaming, citations, and correct answers
[ ] Share text from another app into Cerebryx
[ ] Open Timeline: confirm memories appear grouped
[ ] Test voice input in Chat
[ ] Switch phone to dark mode: confirm app updates
[ ] Go to Settings: confirm memory count is correct
[ ] Export data: confirm share sheet opens with text
[ ] Receive or trigger a push notification

SHARING:
[ ] Share the APK download link with 2-3 test users
[ ] Note their feedback

FINAL COMMIT:
[ ] git add -A && git commit -m "Day 14: MVP complete — v1.0.0"
[ ] git tag v1.0.0
[ ] git push origin main --tags
```
