# Gemini Prompts — Cerebryx

> Use these when the daily plan says **GEMINI**. Paste each prompt exactly as written.
> Replace text in [SQUARE BRACKETS] with the indicated content before pasting.

---

## GEMINI-00 — Backend Server Setup (Day 1)

> **Run this FIRST on Day 1 — before GEMINI-01.** Creates a complete, production-structured server.js with all middleware wired in the correct order. This is the backbone every other backend file plugs into.

```
Create a complete production-ready server.js for the Cerebryx Node.js Express backend.

The server must:
1. Load dotenv first (before any other imports): require('dotenv').config()
2. Import and configure:
   - express
   - cors (allow all origins for MVP: app.use(cors()))
   - express.json() with limit '10mb'
   - pino-http for request logging (import logger from ./utils/logger.js)
   - All route files
   - Rate limiter (imported from ./middleware/rateLimiter.js, applied to specific routes)
   - Global error handler (last middleware, imported from ./middleware/errorHandler.js)
   - 404 handler (imported from ./middleware/notFound.js)

3. Middleware order (CRITICAL — order matters in Express):
   1. cors()
   2. express.json({ limit: '10mb' })
   3. pinoHttp logger
   4. Routes (each with its prefix)
   5. notFound handler (catch-all for unknown routes — BEFORE errorHandler)
   6. errorHandler (must be absolutely last)

4. Routes to mount:
   - /health        → ./routes/health.routes.js
   - /auth          → ./routes/auth.routes.js
   - /chat          → ./routes/chat.routes.js (with rateLimiter applied to POST only)
   - /upload        → ./routes/upload.routes.js (with rateLimiter applied to POST only)
   - /memories      → ./routes/memory.routes.js
   - /account       → ./routes/account.routes.js
   - /notify        → ./routes/notify.routes.js
   - /subscription  → ./routes/subscription.routes.js

5. Start listening on process.env.PORT || 3000
6. On startup: log "Cerebryx backend running on port X", call testConnection() from ./config/db.js
7. Handle process-level errors:
   process.on('uncaughtException', (err) => { logger.error(err, 'Uncaught exception'); process.exit(1); })
   process.on('unhandledRejection', (reason) => { logger.error(reason, 'Unhandled rejection'); process.exit(1); })

Output the complete, working server.js file — nothing placeholder, nothing left to fill in.
```

---

## GEMINI-01 — Project Scaffold (Day 1)

```
Create a complete monorepo scaffold for a React Native Expo app + Node.js Express backend.

Project name: cerebryx

Folder structure needed:
/cerebryx
  /backend
    server.js
    package.json
    .env.example
    /config (db.js, openai.js, gemini.js)
    /middleware (auth.js, rateLimiter.js, errorHandler.js)
    /routes (auth.routes.js, chat.routes.js, upload.routes.js, health.routes.js)
    /services (auth.service.js, embedding.service.js, search.service.js, ai.service.js)
    /utils (chunker.js, hasher.js, logger.js)
  /mobile
    App.js
    app.json
    package.json
    .env.example
    /src
      /config (theme.js, api.js, constants.js)
      /context (ThemeContext.js, AuthContext.js)
      /navigation (RootNavigator.js, AuthNavigator.js, AppNavigator.js)
      /screens (placeholder files for all screens)
      /components (placeholder files for all components)
      /hooks (placeholder files for all hooks)
      /utils (storage.js, formatting.js, permissions.js)
  /docs
  .gitignore

Output:
1. The complete folder tree
2. Content of package.json for backend (include: express, @supabase/supabase-js, openai, @google/generative-ai, jsonwebtoken, bcrypt, express-rate-limit, pino, pino-http, node-cron, dotenv)
3. Content of package.json for mobile (include: Expo ~53.0.0, react-navigation stack + tabs, expo-secure-store, expo-notifications, expo-haptics, expo-av, expo-share-intent, react-native-reanimated, axios)
4. Content of app.json for Expo (name: Cerebryx, orientation: portrait, placeholder icon paths)
5. Content of .gitignore covering .env, node_modules, .expo, build artifacts
6. Content of each .env.example file with all variable names but no values
7. A working server.js that starts Express on PORT from .env with a basic health check at GET /health
8. A working App.js that renders a single "Loading..." text (navigation added later)

Make all files complete and ready to use — no placeholders in the code itself, only in .env.example.
```

---

## GEMINI-29 — Error Handler + 404 Middleware (Day 1)

> These two middleware files were referenced throughout the backend but never had a dedicated build prompt. Add them on Day 1 immediately after GEMINI-00 so server.js can import them.

```
Create two middleware files for the Cerebryx Node.js Express backend:

File 1: /backend/middleware/errorHandler.js

Global Express error handler. This MUST be the LAST middleware registered in server.js.

Requirements:
- Function signature must be: (err, req, res, next) — exactly 4 parameters
  (Express identifies error handlers by the 4-parameter signature)
- Import and use the Pino logger from ../utils/logger.js
- Log every error with: logger.error({ err, reqId: req.id }, 'Request error')
- NEVER expose stack traces in API responses — log them, never send them

Map error types to HTTP responses:

  Supabase/PostgreSQL errors (err.code starts with 'PGRST' or '23'):
    → 500: { error: "Database error. Please try again.", code: "DB_ERROR" }

  JWT invalid (err.name === 'JsonWebTokenError'):
    → 401: { error: "Unauthorized", code: "INVALID_TOKEN" }

  JWT expired (err.name === 'TokenExpiredError'):
    → 401: { error: "Session expired. Please log in again.", code: "TOKEN_EXPIRED" }

  Validation error (err.type === 'validation'):
    → 400: { error: err.message, code: "VALIDATION_ERROR" }

  Rate limit — already handled by express-rate-limit before reaching here, skip

  Payment required (err.type === 'payment_required'):
    → 402: { error: err.message, code: "UPGRADE_REQUIRED" }

  Default / unknown:
    → 500: { error: "Something went wrong. Please try again.", code: "SERVER_ERROR" }

File 2: /backend/middleware/notFound.js

Catches any request to a route that does not exist.
- Mount in server.js AFTER all real routes, BEFORE errorHandler
- Returns: 404 with { error: "Route not found", code: "NOT_FOUND" }

Both files must be complete and ready to import into server.js.
```

---

## GEMINI-02 — Design System (Day 1)

```
Create a complete design system for a React Native mobile app called "Cerebryx."

The app is a Cerebryx. The visual vibe should feel:
calm, intelligent, trustworthy, and slightly premium.
Reference: Notion meets Arc browser. NOT generic blue tech.

Create a file called theme.js that exports a single theme object with:

COLORS:
- primary: a deep indigo or warm dark teal (NOT #007AFF blue) — give me a specific hex
- primaryDark: darker shade of primary for pressed states
- accent: a warm amber or soft gold as a highlight color
- background: main screen background (light mode)
- surface: card/component background (slightly off white)
- surfaceElevated: slightly elevated surface (for modals, sheets)
- textPrimary: main text color
- textSecondary: secondary/muted text
- textTertiary: placeholder and disabled text
- border: subtle border color
- borderStrong: more visible border
- error: red for errors
- success: green for success states
- warning: amber for warnings
- info: blue for informational states

TYPOGRAPHY:
- xs: 11
- sm: 13
- md: 15
- lg: 17
- xl: 20
- xxl: 24
- display: 28
- All with corresponding lineHeight values

SPACING:
- xs: 4
- sm: 8
- md: 12
- lg: 16
- xl: 24
- xxl: 32
- xxxl: 48

BORDER RADIUS:
- sm: 6
- md: 10
- lg: 16
- xl: 24
- full: 9999

SHADOWS (React Native shadow props):
- sm: subtle shadow for cards
- md: medium shadow for modals
- lg: strong shadow for bottom sheets

Also export a separate darkTheme object that overrides all color values for dark mode.
Dark mode: use #0F0F12 as the darkest background (not pure black), with appropriately
lightened surface and text colors.

Every color in the app will come from this file. Nothing should hardcode a color value.
```

---

## GEMINI-03 — Database Schema Implementation (Day 2)

```
Write the complete SQL schema for a cerebryx AI app to run in Supabase.

Based on this design: [PASTE CLAUDE-02 OUTPUT HERE]

Requirements:
- PostgreSQL with pgvector extension (already enabled)
- Vector dimension: exactly 1536 (for OpenAI text-embedding-3-small — never change this)
- All tables must use UUID primary keys with gen_random_uuid()
- All tables need created_at TIMESTAMPTZ with DEFAULT now()
- The embeddings table must have: user_id, message_id (nullable), chunk_text, chunk_hash (for dedup), vector(1536), retrieval_count (integer default 0), source_label (text nullable)
- CASCADE DELETE: deleting a user must delete all their data automatically

Output the complete SQL in this order:
1. CREATE EXTENSION IF NOT EXISTS vector;
2. CREATE TABLE users
3. CREATE TABLE sessions
4. CREATE TABLE messages
5. CREATE TABLE embeddings
6. All CREATE INDEX statements
7. CREATE OR REPLACE FUNCTION search_memories(...)
8. CREATE OR REPLACE FUNCTION increment_retrieval_count(...)
9. Trigger for updated_at on users table

Make it ready to paste directly into Supabase SQL Editor and run.
```

---

## GEMINI-04 — Supabase DB Connection (Day 2)

```
Write a Node.js Supabase client configuration file.

File: /backend/config/db.js

Requirements:
- Use @supabase/supabase-js v2
- Load SUPABASE_URL and SUPABASE_ANON_KEY from process.env (dotenv already loaded in server.js)
- Export a single named supabase client: export { supabase }
- Include a test function: testConnection() that queries a simple SELECT 1 and logs success or failure
- Add error handling if env vars are missing — throw a clear error on startup

Also write /backend/config/openai.js:
- Initialize OpenAI client with OPENAI_API_KEY from env
- Export the client

And /backend/config/gemini.js:
- Initialize Google Generative AI with GEMINI_API_KEY from env
- Export a function getModel() that returns the gemini-3.1-flash-lite-preview model instance

All three files should be complete and ready to import.
```

---

## GEMINI-05 — Backend Authentication (Day 3)

```
Build a complete JWT authentication system for a Node.js Express app.

Files to create:
- /backend/routes/auth.routes.js
- /backend/services/auth.service.js
- /backend/middleware/auth.js

Requirements:

POST /auth/register:
- Accept: { email, password }
- Validate: email format, password minimum 8 characters
- Hash password with bcrypt (12 rounds)
- Insert user into Supabase users table
- Return: { user: { id, email, created_at }, accessToken, refreshToken }
- Error on duplicate email: return 409 with clear message

POST /auth/login:
- Accept: { email, password }
- Fetch user by email from Supabase
- Compare password with bcrypt
- Generate accessToken (JWT, 15min expiry) and refreshToken (JWT, 7 days)
- Store refreshToken in Supabase sessions table with expires_at
- Return: { user: { id, email }, accessToken, refreshToken }
- Error on wrong credentials: return 401 (do NOT reveal whether email or password was wrong)

POST /auth/refresh:
- Accept: { refreshToken } in request body
- Verify refreshToken JWT signature
- Check it exists in Supabase sessions table and is not expired
- Delete the old session, generate a new refreshToken (rotation)
- Return: { accessToken, refreshToken }

POST /auth/logout:
- Require auth middleware
- Delete the user's current session from Supabase
- Return: { message: "Logged out" }

Auth Middleware (/backend/middleware/auth.js):
- Extract Bearer token from Authorization header
- Verify JWT with JWT_SECRET from env
- Attach decoded { userId } to req.user
- Return 401 if missing, 401 if invalid, 401 if expired

Environment variables used: JWT_SECRET, JWT_ACCESS_EXPIRES, JWT_REFRESH_EXPIRES, loaded from process.env.
Import supabase from /config/db.js.

Make all code complete, with proper error handling and consistent JSON error responses.
```

---

## GEMINI-06 — Mobile Auth Screens (Day 3)

```
Create React Native Expo Login and Register screens for a JWT authentication flow.

Files to create:
- /mobile/src/screens/auth/LoginScreen.js
- /mobile/src/screens/auth/RegisterScreen.js
- /mobile/src/utils/storage.js (expo-secure-store wrappers)
- /mobile/src/hooks/useAuth.js

Design requirements:
- Use theme.js tokens for ALL colors, spacing, and typography — nothing hardcoded
- Match the calm, premium aesthetic of the design system
- Keyboard avoiding behaviour (KeyboardAvoidingView)
- Inputs: email (keyboardType email-address, autoCapitalize none), password (secureTextEntry)

LoginScreen behaviour:
- Fields: email, password
- Submit button: shows ActivityIndicator while loading, disabled during request
- On success: store accessToken and refreshToken using expo-secure-store, navigate to App
- On error: show inline error message below the form (not an alert)
- Link to RegisterScreen at the bottom

RegisterScreen behaviour:
- Fields: email, password, confirm password
- Validate passwords match before submitting
- Same loading/error pattern as Login
- On success: same storage + navigation as Login
- Link back to LoginScreen

storage.js — export these functions:
- saveTokens(accessToken, refreshToken)
- getAccessToken()
- getRefreshToken()
- clearTokens()

useAuth.js — export:
- { user, isLoading, login, register, logout }

Make all components complete and working.
```

---

## GEMINI-07 — Onboarding Flow (Day 4)

```
Build a React Native Expo onboarding flow for a Cerebryx.

Files to create:
- /mobile/src/screens/onboarding/OnboardingScreen.js
- /mobile/src/screens/onboarding/SeedBrainScreen.js

OnboardingScreen requirements:
- 3 horizontally swipeable slides using a FlatList with pagingEnabled
- A dot indicator at the bottom showing current position
- A "Skip" button top-right that jumps to SeedBrainScreen
- A "Next" button that advances slides (becomes "Get Started" on the last slide)
- Use only built-in React Native components and theme.js tokens for all styling

Slide content:
1. Title: "Meet Cerebryx" | Subtitle: "Everything you think, say, or discover — remembered forever." | Icon: 🧠
2. Title: "Just ask" | Subtitle: "Search your memory using natural language. No folders, no tags." | Icon: 💬
3. Title: "Start small" | Subtitle: "Paste a few notes to get started. Your brain grows with you." | Icon: ✨

SeedBrainScreen requirements:
- Headline: "Add your first memory"
- Subtitle: "Paste anything — meeting notes, ideas, things you want to remember."
- Large multi-line TextInput (minHeight 160, placeholder with a realistic example:
  "Example: Weekly sync with the team. Key decisions: launch pushed to Q3, Sarah leading design sprint. Budget approved for new tools.")
- "Save to my brain →" CTA button
- "Skip for now" text link below the button
- On submit: call POST /upload with the text + JWT, show loading state, navigate to App on success
- On skip: navigate to App

Both screens: save a flag to expo-secure-store (key: "onboarding_complete", value: "true") when the user
completes or skips onboarding. The RootNavigator uses this flag to decide whether to show onboarding.

Use theme.js tokens for all styling.
```

---

## GEMINI-08 — App Navigation + Skeleton (Day 4)

```
Create the complete React Native navigation structure for a cerebryx AI app.

Files to create:
- /mobile/src/navigation/RootNavigator.js
- /mobile/src/navigation/AuthNavigator.js
- /mobile/src/navigation/AppNavigator.js
- /mobile/src/config/api.js
- /mobile/src/components/ui/Button.js
- /mobile/src/components/ui/TextInput.js
- /mobile/src/components/ui/LoadingSpinner.js
- /mobile/src/context/AuthContext.js

RootNavigator.js:
- On mount: check expo-secure-store for "onboarding_complete" and "access_token"
- If no onboarding_complete: show AuthNavigator starting at Onboarding
- If onboarding_complete but no token: show AuthNavigator starting at Login
- If token exists: show AppNavigator
- Show a blank loading screen during the check (no flash)

AuthNavigator.js:
- Stack navigator containing: OnboardingScreen, SeedBrainScreen, LoginScreen, RegisterScreen

AppNavigator.js:
- Bottom tab navigator with 4 tabs:
  - Home (icon: house) → HomeScreen placeholder
  - Chat (icon: message-circle) → ChatScreen placeholder
  - Upload (icon: upload) → UploadScreen placeholder
  - Settings (icon: settings) → SettingsScreen placeholder
- Tab bar styling using theme.js colors (active tab uses primary color)
- Use @expo/vector-icons for tab icons

api.js (Axios instance):
- Base URL from EXPO_PUBLIC_API_BASE_URL environment variable
- Request interceptor: automatically add "Authorization: Bearer {token}" header by reading token from expo-secure-store
- Response interceptor: if 401 received, attempt token refresh using refreshToken, retry original request, if refresh also fails clear tokens and navigate to Login

Button.js:
- Props: label, onPress, loading (bool), disabled (bool), variant ('primary' | 'secondary' | 'ghost')
- Uses react-native-reanimated for a spring scale animation on press
- Uses expo-haptics for a light haptic on press
- All styling from theme.js

TextInput.js:
- Props: label, error, ...standard TextInput props
- Shows label above input, error message below if error prop provided
- All styling from theme.js

LoadingSpinner.js:
- Centered ActivityIndicator with optional message prop

AuthContext.js:
- Provides: { user, isAuthenticated, login(tokens), logout() }

Make all files complete and working together.
```

---

## GEMINI-28 — HomeScreen (Day 4)

> The HomeScreen is the first thing users see after logging in. It must immediately show them the value of Cerebryx — how much is stored, what to ask next, and quick access to add more.

```
Build the HomeScreen for the Cerebryx React Native app.

File: /mobile/src/screens/home/HomeScreen.js

The HomeScreen is a dashboard that shows the user's brain at a glance and drives them toward the two most valuable actions: asking a question and adding a memory.

Layout (top to bottom):

1. Header section:
   - Greeting based on time of day:
     Before 12pm → "Good morning"
     12pm–5pm → "Good afternoon"
     After 5pm → "Good evening"
   - Subheader: "Your brain has X memories"
     Fetch total count via GET /memories (use the total field from the response)
   - Style: large, confident typography using theme.display and theme.textPrimary

2. Quick Ask bar:
   - Label above: "Ask anything"
   - A styled Pressable (not a real TextInput) that looks like a search/chat bar
   - Placeholder text: "What did I say about..."
   - Right-side arrow icon
   - Tapping navigates to the Chat tab AND focuses the ChatInput automatically
     (use navigation.navigate + an optional param: { focusInput: true })
   - Apply theme.shadows.sm and theme.borderRadius.lg

3. Recent Memories section:
   - Section header row: "Recent memories" (left) + "See all →" tappable link (right, accent color)
   - "See all →" navigates to the Timeline tab
   - Fetch last 3 memories: GET /memories?limit=3&sort=recent
   - Render as 3 MemoryCard components (import from components/memory/MemoryCard.js)
   - If no memories exist: render a single card with dashed border:
     "Nothing stored yet" + "Add your first memory →" CTA (navigates to Upload tab)

4. Quick Actions row (two equal cards side by side):
   Card 1: Upload icon + "Upload notes" label → navigates to Upload tab
   Card 2: Microphone icon + "Voice note" label → navigates to Upload tab with param { openVoice: true }
   Style: surface background, theme.shadows.sm, theme.borderRadius.lg, equal flex width

Behaviour:
- Use useFocusEffect (from @react-navigation/native) to refresh memory count and recent
  memories every time the screen comes into focus — not just on mount
  (essential: count must update after user uploads and navigates back to Home)
- Pull-to-refresh (RefreshControl on the ScrollView) reloads all data
- Show skeleton loaders (grey animated placeholder boxes) while data is loading
  so the screen never looks broken during fetch

All styling exclusively from theme.js tokens — no hardcoded colors, sizes, or spacing.
```

---

## GEMINI-09 — Chat API + Rate Limiting (Day 5)

```
Build the chat API endpoints for a Node.js Express backend.

Files to create:
- /backend/routes/chat.routes.js
- /backend/middleware/rateLimiter.js

POST /chat (auth required):
- Validate JWT via auth middleware — req.user.userId is available
- Accept: { message: string }
- Validate: message must be non-empty string, max 2000 characters
- Save message to Supabase messages table: { user_id: req.user.userId, role: 'user', content: message }
- For now return a placeholder: { message: "I'm learning about your memories. Check back soon.", sources: [] }
- (The real AI response will be wired in on Day 8)
- Error handling: 400 for invalid input, 500 for DB errors

GET /messages (auth required):
- Return the last 50 messages for req.user.userId only
- Query: SELECT * FROM messages WHERE user_id = $userId ORDER BY created_at DESC LIMIT 50
- NEVER return messages from other users — always filter by user_id
- Return: { messages: [...] }

Rate limiter (/backend/middleware/rateLimiter.js):
- Use express-rate-limit
- Window: RATE_LIMIT_WINDOW_MS from env (default 60000 = 1 minute)
- Max requests: RATE_LIMIT_MAX_REQUESTS from env (default 20)
- Key by: userId extracted from JWT (req.user.userId) — not by IP
- On limit exceeded: return 429 with { error: "Too many requests. Please wait a moment.", retryAfter: seconds }
- Apply only to POST /chat route

/backend/routes/health.routes.js:
- GET /health — no auth required
- Returns: { status: "ok", timestamp: new Date().toISOString(), uptime: process.uptime() }

Make sure the rate limiter runs AFTER the auth middleware (so req.user is available for keying).
All error responses use consistent format: { error: "message" }
```

---

## GEMINI-10 — Embeddings System (Day 6)

```
Build a complete embeddings system for a Node.js backend.

Files to create:
- /backend/services/embedding.service.js
- /backend/utils/chunker.js
- /backend/utils/hasher.js
- /backend/utils/tokenCounter.js

Chunking strategy to implement in chunker.js:
[PASTE CLAUDE-04 OUTPUT HERE — the exact chunking parameters Claude recommended]

chunker.js — export chunkText(text, options):
- Implement the chunking strategy above exactly
- Handle edge cases: text shorter than minimum, text with no sentence boundaries
- Return: array of chunk strings

hasher.js — export chunkHash(userId, chunkText):
- SHA256 hash of userId + chunkText (use Node.js built-in crypto module)
- Return: hex string
- Used to detect duplicate chunks per user

tokenCounter.js — export approximateTokenCount(text):
- Approximate: 1 token ≈ 4 characters for English text
- Return: integer estimate
- Used to stay within embedding API limits

embedding.service.js — export these functions:

generateEmbedding(text):
- Call OpenAI text-embedding-3-small
- Model: process.env.OPENAI_EMBEDDING_MODEL
- Dimensions: 1536
- Return: number[] (the vector)
- Handle API errors with clear error messages

processAndStoreText(userId, text, options = {}):
- options: { messageId, sourceLabel }
- Clean text: trim whitespace, remove zero-width chars
- Chunk text using chunker.js
- For each chunk:
  - Compute hash using hasher.js
  - Check if hash already exists in Supabase for this userId (dedup check)
  - If already exists: skip
  - If new: generateEmbedding(chunk), insert into embeddings table
- Return: { stored: number, skipped: number }

The embeddings table insert must include: user_id, message_id, chunk_text, chunk_hash, vector, source_label.

Import supabase from /config/db.js and openaiClient from /config/openai.js.
Load env vars from process.env.
Include retry logic for OpenAI API calls (max 3 retries with exponential backoff).
```

---

## GEMINI-11 — Semantic Search (Day 7)

```
Build a semantic search service using Supabase + pgvector.

Files to create/update:
- /backend/services/search.service.js

The search_memories SQL function is already created in Supabase (from the schema setup).
This service calls it and post-processes the results.

Export this main function: searchMemories(userId, queryText):

Step 1 — Generate query embedding:
- Call OpenAI text-embedding-3-small with the queryText
- Get back a 1536-dimension vector

Step 2 — Call Supabase search function:
- Call the search_memories(userId, queryVector, limit=10, minSimilarity=0.75) SQL function via Supabase RPC
- Retrieve raw results: [{ id, chunk_text, similarity, created_at, retrieval_count }]

Step 3 — Deduplicate results:
- Remove chunks where chunk_text overlaps >80% with a higher-ranked result
- Use a simple character-level comparison for overlap detection

Step 4 — Compress context:
- Target total context size: CONTEXT_MAX_TOKENS from env (default 2000 tokens)
- Use approximateTokenCount to estimate sizes
- Trim lowest-similarity results first to fit within budget

Step 5 — Increment retrieval count:
- Call increment_retrieval_count Supabase RPC with the IDs of returned results

Step 6 — Return:
{
  results: [{ id, chunk_text, similarity, created_at }],
  totalFound: number,
  tokenEstimate: number
}

CRITICAL: The search_memories SQL function already has WHERE user_id = p_user_id.
This service must pass userId to every call. Never search without a userId.

Import supabase from /config/db.js and openaiClient from /config/openai.js.
```

---

## GEMINI-12 — AI Response Engine (Day 8)

```
Build the AI response service using the Gemini API.

Files to create/update:
- /backend/services/ai.service.js
- Update /backend/routes/chat.routes.js to use the real AI response

ai.service.js — export generateResponse(userId, userQuery):

Step 1: Call searchMemories(userId, userQuery) from search.service.js
Step 2: Build the prompt:

System message:
"You are the Cerebryx AI. Your user has given you their personal memories and notes.
Answer their question using ONLY the information in the provided memory context.
Rules:
- If the answer is clearly in the memories: answer directly and concisely
- If you are uncertain based on the memories: say so explicitly
- If the answer is not in the memories at all: respond with exactly: I don't have that in your memories yet.
- Never add information from outside the provided context
- Never make up dates, names, numbers, or facts
- Be warm and personal — this is their own information you're helping them recall
- Keep answers concise — no padding, no restating the question"

Context block format:
[Memory 1 — {date}]
{chunk_text}

[Memory 2 — {date}]
{chunk_text}

(up to 5 memories, ordered by similarity)

User question: {userQuery}

Step 3: Call Gemini API (non-streaming for now, streaming added in Day 9)
- Model: process.env.GEMINI_MODEL
- Max output tokens: 1000

Step 4: Return:
{
  message: string (Gemini's response),
  sources: [{ id, snippet (first 100 chars of chunk_text), date_stored, similarity_score }]
}

Update /backend/routes/chat.routes.js POST /chat:
- Replace the placeholder response with a call to generateResponse(userId, message)
- Save the assistant response to Supabase messages table with sources stored as JSONB

Import supabase, searchService, and geminiClient.
```

---

## GEMINI-13 — Streaming AI Responses (Day 9)

```
Add Server-Sent Events streaming to the AI response pipeline.

Update these files:
- /backend/services/ai.service.js — add streaming version
- /backend/routes/chat.routes.js — convert POST /chat to SSE

In ai.service.js, add: generateResponseStream(userId, userQuery, res):
- Same Steps 1-2 as before (search + build prompt)
- Step 3: Switch to Gemini streaming API (generateContentStream)
- Stream setup:
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*'
  })
- For each streamed token chunk: res.write("data: " + JSON.stringify({ type: "token", text: chunk }) + "\n\n")
- After all tokens: res.write("data: " + JSON.stringify({ type: "done", sources: [...] }) + "\n\n")
- On error: res.write("data: " + JSON.stringify({ type: "error", message: "..." }) + "\n\n")
- res.end() to close the stream

Update POST /chat to use generateResponseStream instead of generateResponse.
Save the full assembled message to the database after streaming completes.

Also make these improvements:
- Handle SSE connection drops (req.on('close', ...)) — stop generation if client disconnects
- Add timeout: if no tokens arrive within 15 seconds, send an error event
```

---

## GEMINI-14 — Mobile Chat UI (Day 9)

```
Build the complete chat screen for the React Native mobile app.

Files to create:
- /mobile/src/screens/chat/ChatScreen.js
- /mobile/src/components/chat/MessageBubble.js
- /mobile/src/components/chat/TypingIndicator.js
- /mobile/src/components/chat/SourcesAccordion.js
- /mobile/src/components/chat/ChatInput.js
- /mobile/src/hooks/useChat.js

useChat.js:
- Manages chat state: messages array, isStreaming boolean, inputText
- sendMessage(text): connects to the /chat SSE endpoint using fetch with ReadableStream
  - Parses event-stream format: reads "data: {json}\n\n" chunks
  - On type "token": appends text to the last AI message bubble in real time
  - On type "done": sets sources on the last AI message, marks streaming complete
  - On type "error": shows error state
- loadHistory(): fetches GET /messages and populates initial messages array
- Message object shape: { id, role ('user'|'assistant'), content, sources, isStreaming, timestamp }

ChatScreen.js:
- FlatList of MessageBubble components (inverted for bottom-to-top display)
- TypingIndicator shown when isStreaming is true and no tokens received yet
- ChatInput at the bottom
- KeyboardAvoidingView to handle keyboard
- Load history on mount
- Auto-scroll to bottom on new message
- EmptyState component when messages array is empty

MessageBubble.js:
- User messages: right-aligned, primary color background, white text
- AI messages: left-aligned, surface color background, textPrimary color
- Rounded corners (theme.borderRadius.lg), appropriate padding
- Timestamp shown below bubble in textTertiary, formatted as "3:45 PM"
- Animate in: translate Y from +16 to 0 with opacity 0 to 1 over 200ms (react-native-reanimated)
- If message has sources: show SourcesAccordion below it

TypingIndicator.js:
- 3 dots that animate in sequence using react-native-reanimated
- Each dot fades in (opacity 0 to 1) with a 200ms stagger between dots, then repeats
- Show inside an AI message bubble (left-aligned, same styling)

SourcesAccordion.js:
- Collapsed by default: shows "Based on X memories ▸"
- Tap to expand: shows list of source cards
- Each card: snippet (first 80 chars), formatted date, similarity percentage
- Tap a card: navigate to Chat with that memory pre-filled as the query

ChatInput.js:
- Text input + Send button on the right + VoiceInputButton on the left
- Send button: disabled when input is empty or isStreaming
- expo-haptics light impact when send is pressed
- Send button springs scale to 0.9 on press (react-native-reanimated)
- Clears input and adds optimistic user message bubble immediately on send

All styling from theme.js tokens. Make all files complete.
```

---

## GEMINI-30 — Offline / Network Error Handling (Day 9)

> Without this, users see a cryptic "Network request failed" error when offline. This turns that into a graceful, designed experience.

```
Add network-aware error handling to the Cerebryx React Native app.

Files to update:
- /mobile/src/config/api.js
- /mobile/src/hooks/useChat.js
- /mobile/src/screens/chat/ChatScreen.js

Install first:
npx expo install @react-native-community/netinfo

In api.js — add a response error interceptor (in addition to existing auth interceptor):

Step 1 — Detect network failure:
if (!error.response && (error.message === 'Network Error' || error.code === 'ECONNABORTED')) {
  throw { type: 'network', message: 'No internet connection. Check your connection and try again.' }
}

Step 2 — Detect Render cold start (503 Service Unavailable):
if (error.response?.status === 503) {
  throw { type: 'server_unavailable', message: 'Cerebryx is starting up. Please wait 30 seconds and try again.' }
}

Step 3 — Pass all other errors through unchanged

In useChat.js:
- Add isOffline state (boolean)
- Subscribe to NetInfo: NetInfo.addEventListener(state => setIsOffline(!state.isConnected))
- In sendMessage: if isOffline, do not call API — instead show a toast: "You are offline"
- Unsubscribe from NetInfo on unmount (return the unsubscribe function from useEffect)
- Expose isOffline from the hook

In ChatScreen.js:
- Import isOffline from useChat
- When isOffline is true:
  - Show a slim banner at the TOP of the screen (above the message list, below the header):
    Background: theme.colors.warning, text: "You're offline — reconnect to send messages"
    Height: 36, centered text, typography.sm
  - Grey out (opacity 0.4) and disable the send button in ChatInput
  - The banner animates in/out smoothly using Reanimated (slide from top, 200ms)
- When connection is restored:
  - Hide the banner
  - Show a brief "Back online" success Toast (2 seconds)
  - Re-enable the send button

Keep the implementation simple — detect and communicate, do not queue messages for retry.
```

---

## GEMINI-15 — Memory Ingestion System (Day 10)

```
Build the text ingestion pipeline for the backend.

Files to create:
- /backend/services/ingest.service.js
- /backend/routes/upload.routes.js

Text cleaning pipeline to implement (from Claude's recommendations):
[PASTE CLAUDE-06 OUTPUT HERE — the exact cleaning pipeline Claude described]

ingest.service.js — export ingestText(userId, rawText, sourceLabel):

Step 1 — Clean the text:
Implement the pipeline from above exactly:
- Strip HTML tags (use a simple regex, not a library)
- Normalise whitespace (multiple spaces → single space, multiple newlines → max 2)
- Remove zero-width characters (\u200B, \u200C, \u200D, \uFEFF)
- Strip common chat noise: "image omitted", "[Photo]", "This message was deleted"
- Preserve: emojis, punctuation, numbers, names (they carry meaning)

Step 2 — Reject if too short:
- If cleaned text is less than 50 characters after cleaning, return early with reason

Step 3 — Call processAndStoreText from embedding.service.js:
- Pass userId, cleaned text, and sourceLabel

Step 4 — Return: { stored: number, skipped: number, sourceLabel }

POST /upload (auth required):
- Accept: { text: string, sourceLabel?: string }
- Validate: text must be a non-empty string, max 50,000 characters
- Default sourceLabel: "manual upload"
- Call ingestText(userId, text, sourceLabel)
- Return: { message: "Saved X memories.", stored: number, skipped: number }

Also create /mobile/src/screens/upload/UploadScreen.js:
- Large multi-line text input (ScrollView wrapper, grows up to full screen height)
- Character counter: "X / 50,000"
- "Save to brain" button (primary)
- Loading state during upload
- On success: show "Saved! X chunks stored" toast for 3 seconds, then clear input
- On error: show error message inline

All styling from theme.js tokens. Import the axios api instance.
```

---

## GEMINI-16 — Memory Timeline Screen (Day 10)

```
Build the Memory Timeline screen for the React Native app.

Files to create:
- /mobile/src/screens/timeline/TimelineScreen.js
- /mobile/src/components/memory/MemoryCard.js
- /mobile/src/components/memory/MemoryModal.js

Backend endpoint needed — add to /backend/routes/memory.routes.js:

GET /memories (auth required):
- Fetch all embeddings for req.user.userId from Supabase
- Return fields: id, chunk_text, created_at, retrieval_count, source_label
- Order by created_at DESC
- Return: { memories: [...], total: number }

TimelineScreen.js:
- Header: "Your Brain" | subtitle: "X memories stored" (fetched count)
- SectionList grouped by date section:
  - "Today", "Yesterday", "This Week", "This Month", "Older"
  - Each section header styled in textSecondary with the label
- Each item: MemoryCard component
- EmptyState if no memories: icon + "Your brain is empty" + "Add your first note" button navigating to Upload
- Pull-to-refresh

MemoryCard.js:
- Shows: first 120 characters of chunk_text (truncated with "...")
- Footer row: date (formatted "Apr 12"), source_label badge, retrieval count ("Retrieved X times")
- Tapping the card opens MemoryModal
- Long pressing the card shows a "Copy" and "Delete" action (delete calls DELETE /memories/:id)

MemoryModal.js:
- Bottom sheet modal (use React Native's Modal with slide animation)
- Shows full chunk_text (scrollable)
- Footer actions:
  - "Ask about this →" button: closes modal, navigates to Chat screen with chunk_text pre-filled as the input
  - "Delete memory" in danger color
- Shows metadata: date stored, source_label, retrieval count

Backend DELETE /memories/:id:
- auth required
- Verify the embedding belongs to req.user.userId before deleting (never skip this check)
- Delete from embeddings table

All styling from theme.js tokens.
```

---

## GEMINI-17 — Voice Input (Day 11)

```
Add voice input to the React Native app using expo-av and the device speech recognition API.

Files to create:
- /mobile/src/components/voice/VoiceInputButton.js
- /mobile/src/hooks/useVoice.js

useVoice.js:
- Uses expo-av for recording audio
- Sends audio to a transcription service OR uses the device's native speech recognition
- Preferred approach: use the @react-native-voice/voice package for on-device speech recognition (no API cost)
- If @react-native-voice/voice is not available, use expo-av to record and send to OpenAI Whisper API at POST /transcribe
- Export: { isRecording, isTranscribing, transcript, startRecording, stopRecording, error }

VoiceInputButton.js props: { onTranscript: (text) => void, style }

Visual states:
- Idle: microphone icon, subtle border
- Recording: animated red pulsing dot + microphone icon, "Recording..." label
- Transcribing: spinner + "Transcribing..." label
- Error: show error briefly then reset to idle

Behaviour:
- Press and hold to record (TouchableOpacity onPressIn/onPressOut)
- Release triggers transcription
- onTranscript called with the transcribed text once ready
- Request microphone permission on first use — if denied, show a clear explanation

Add VoiceInputButton to:
1. ChatInput.js — left of the text input, calls onTranscript to fill the text input
2. UploadScreen.js — below the text area, appends transcript to existing text

If using OpenAI Whisper backend:
Create POST /transcribe (auth required) in /backend/routes/upload.routes.js:
- Accept audio file as multipart form data
- Call OpenAI audio transcription API
- Return: { transcript: string }

All styling from theme.js tokens.
```

---

## GEMINI-18 — Retrieval Quality Improvements (Day 11)

```
Improve the semantic search quality in the search service.

File to update: /backend/services/search.service.js

Implement these improvements recommended by Claude:
[PASTE CLAUDE-07 OUTPUT HERE — paste the top recommendations Claude gave]

Current searchMemories function: [PASTE YOUR CURRENT search.service.js HERE]

Implement each improvement Claude recommended. For each change:
- Add a comment explaining what it does and why
- Preserve the existing user_id scoping — never remove the userId filter
- Preserve the return format: { results, totalFound, tokenEstimate }

After implementing, also add:
- A similarity score threshold check that is configurable via SEARCH_MIN_SIMILARITY env var
- Logging of search performance: how many results before filtering, how many after, token estimate
  (use the logger from /utils/logger.js)

Make the improvements clean and well-commented.
```

---

## GEMINI-19 — Dark Mode (Day 12)

```
Add dark mode support to the React Native app.

Files to create/update:
- /mobile/src/context/ThemeContext.js
- Update /mobile/App.js to wrap with ThemeProvider
- Update theme.js to include darkTheme (if not already done)

ThemeContext.js:
- Uses React.createContext and useContext
- On mount: reads system color scheme using useColorScheme() from react-native
- Provides the correct theme object (lightTheme or darkTheme from theme.js) to all children
- Provides: { theme, isDark }
- Updates automatically when system theme changes (useEffect on colorScheme)

useTheme.js hook (in /mobile/src/hooks/):
- Simple hook: const { theme, isDark } = useContext(ThemeContext)
- All screens should use this hook to access colors

darkTheme additions to theme.js:
- background: #0F0F12
- surface: #1A1A1F
- surfaceElevated: #252529
- textPrimary: #F0F0F2
- textSecondary: #A0A0A8
- textTertiary: #606068
- border: #2A2A30
- borderStrong: #404048
- All other colors (primary, accent, error, success, warning): kept same or adjusted for dark visibility

Update App.js:
- Wrap the entire navigator in ThemeProvider
- The navigator and all screens automatically get the right theme via useTheme()

Important: Do NOT update individual screen files — if they already use theme.js tokens via useTheme(),
dark mode will work automatically.
```

---

## GEMINI-20 — Empty States (Day 12)

```
Create empty state components and integrate them into all relevant screens.

Files to create/update:
- /mobile/src/components/ui/EmptyState.js
- Update ChatScreen.js to use EmptyState
- Update TimelineScreen.js to use EmptyState

EmptyState.js props:
- icon: emoji string (e.g. "🧠")
- title: string
- subtitle: string
- ctaLabel?: string
- onCta?: () => void

Styling:
- Centered vertically and horizontally in its container
- Icon: large (56px) centered
- Title: typography.lg, textPrimary, bold, centered, marginTop spacing.lg
- Subtitle: typography.md, textSecondary, centered, maxWidth 260, marginTop spacing.sm
- CTA button: primary variant Button component, marginTop spacing.xl, only shown if ctaLabel + onCta provided

Use the EmptyState in:

ChatScreen — show when messages array is empty:
- icon: "💬"
- title: "Ask your brain anything"
- subtitle: "Add some notes first so your brain has something to remember."
- ctaLabel: "Add my first memory"
- onCta: navigate to Upload tab

TimelineScreen — show when memories array is empty:
- icon: "🧠"
- title: "Your brain is empty"
- subtitle: "Start by uploading some notes, or just have a conversation."
- ctaLabel: "Add your first memory"
- onCta: navigate to Upload tab

Also update UploadScreen.js:
- Add pre-filled placeholder to the text input that shows a realistic example and disappears on focus:
  "Example: Weekly team sync. Sarah taking lead on design sprint. Launch pushed to Q3. Budget approved for new tools — need to decide which ones by end of month."
```

---

## GEMINI-21 — Micro-interactions and UI Polish (Day 12)

```
Add micro-interactions and UI polish to the React Native app.

Files to update:
- /mobile/src/components/ui/Button.js — spring animation
- /mobile/src/components/chat/MessageBubble.js — entrance animation
- /mobile/src/components/chat/ChatInput.js — send button polish

Button.js improvements:
- On press: scale from 1 to 0.92 using react-native-reanimated spring (stiffness: 300, damping: 20)
- On release: spring back to 1
- expo-haptics: Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light) on press
- For success actions (upload complete): Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
- Keep all existing props and functionality

MessageBubble.js entrance animation:
- Use react-native-reanimated entering animation
- Translate from { translateY: 16, opacity: 0 } to { translateY: 0, opacity: 1 }
- Duration: 200ms, easing: Easing.out(Easing.quad)
- Apply only to new messages added after initial load (not history)

ChatInput.js improvements:
- Send button: FadeIn/FadeOut based on whether input has text
- When input is empty: send button opacity 0.4, disabled
- When input has text: send button opacity 1, active
- The transition should animate smoothly (LayoutAnimation or Reanimated)

General UI improvements:
- Chat bubbles: add subtle shadow (shadowColor: textPrimary, shadowOpacity: 0.06, elevation: 2)
- Message timestamps: ensure they render in textTertiary at typography.xs
- Tab bar: add a thin top border (borderTopWidth: 0.5, borderTopColor: border) for visual separation
- Status bar: use expo-status-bar, set style to "light" on dark screens, "dark" on light screens

Keep all animations subtle — this should feel native and refined, not like a game.
```

---

## GEMINI-22 — Settings Screen (Day 12)

```
Build the Settings screen and account management backend endpoints.

Files to create:
- /mobile/src/screens/settings/SettingsScreen.js
- /backend/routes/account.routes.js

SettingsScreen.js sections:

ACCOUNT section:
- Row: user's email address (fetched from AuthContext or decoded from JWT, non-tappable)
- Row: "Log out" (tappable, calls logout from AuthContext, clears expo-secure-store tokens)

MY BRAIN section:
- Row: "Total memories" — fetches GET /memories and shows the count
- Row: "Last memory added" — shows the created_at of the most recent embedding, formatted as "3 days ago"
- Row: "Export my data" (tappable) — calls GET /account/export, receives plain text, triggers share sheet with the text

DATA section:
- Row: "Clear all memories" (amber text) — shows a confirmation Alert ("Are you sure? This cannot be undone."), on confirm calls DELETE /account/memories
- Row: "Delete account" (red text) — shows a two-step confirmation:
  Step 1: Alert explaining this is permanent
  Step 2: Modal with a TextInput requiring the user to type "DELETE" exactly
  On confirmed: calls DELETE /account, clears tokens, navigates to onboarding

ABOUT section:
- Row: App version (from expo-constants)
- Row: "Data privacy" — shows a brief text about storage: "Your memories are stored securely on Supabase. They are only used to answer your questions."

Backend endpoints in /backend/routes/account.routes.js:

DELETE /account/memories (auth required):
- Deletes ALL embeddings WHERE user_id = req.user.userId
- Returns: { deleted: number }

DELETE /account (auth required):
- Deletes user from users table (CASCADE handles the rest)
- Returns: { message: "Account deleted" }

GET /account/export (auth required):
- Fetches all embeddings for user: chunk_text, created_at, source_label
- Formats as plain text: each memory separated by --- and prefixed with its date
- Returns as text/plain with Content-Disposition: attachment header

All styling from theme.js tokens.
```

---

## GEMINI-23 — Logging + Audit Fixes (Day 13)

```
Add structured logging to the Node.js backend and fix production issues.

Files to create/update:
- /backend/utils/logger.js
- Update /backend/server.js to use Pino HTTP logging
- Update /backend/middleware/errorHandler.js
- Fix these specific issues found in the audit: [PASTE CLAUDE-08 FINDINGS HERE]

logger.js:
- Initialize Pino with:
  - level: process.env.LOG_LEVEL || 'info'
  - In development: pretty-print using pino-pretty if available
  - In production: JSON output (default Pino format)
- Export the logger instance as default

server.js updates:
- Add pino-http middleware (logs every request: method, url, statusCode, responseTime, userId if available)
- Apply BEFORE routes so all requests are logged

errorHandler.js (global Express error handler):
- Log all errors using the Pino logger with stack trace
- Never expose stack traces in API responses
- Consistent error response format: { error: "Human readable message", code: "ERROR_CODE" }
- Handle these specific error types:
  - Supabase errors → 500 with generic "Database error"
  - JWT errors → 401 with "Unauthorized"
  - Rate limit errors → already handled by express-rate-limit
  - Validation errors → 400 with the validation message
  - Unknown errors → 500 with "Something went wrong"

Add performance logging in:
- embedding.service.js: log how long each OpenAI embedding call takes
- search.service.js: log query time and number of results before/after filtering
- ai.service.js: log Gemini response time

Fix each issue from Claude's audit exactly as recommended.
Make sure all existing tests and flows still work after the fixes.
```

---

## GEMINI-24 — Push Notifications (Day 13)

```
Add weekly memory surfacing push notifications to the app.

Files to create:
- /backend/services/notify.service.js
- /backend/routes/notify.routes.js
- Update /mobile/App.js for push token registration

notify.service.js:

savePushToken(userId, token):
- Update users table: SET push_token = token WHERE id = userId

sendMemoryNotification(userId):
- Fetch a random embedding for userId where created_at < (now - 30 days)
- If no old memories exist: skip silently
- Build notification: title = "Memory from [formatted date]", body = first 100 chars of chunk_text
- Send via Expo Push API: POST https://exp.host/push/send
- Body: { to: pushToken, title, body, data: { memoryId: id } }
- Log success or failure

weeklyJob():
- Use node-cron schedule: '0 9 * * 1' (every Monday at 9am)
- Fetch all users with a non-null push_token
- For each user: call sendMemoryNotification(userId) with 100ms delay between users (avoid overwhelming Expo)

Start the cron job in server.js on startup.

notify.routes.js:
- POST /notify/register (auth required): saves push token from request body { token }
- POST /notify/test (auth required): immediately sends a test notification to the authenticated user (for testing only)

App.js mobile updates:
- On app launch (useEffect): request notification permission using expo-notifications
- If granted: get Expo push token (Notifications.getExpoPushTokenAsync())
- POST to /notify/register with the token and the user's JWT
- If permission denied: do not ask again (check permission status first)
- Handle notification tap: if app receives a notification tap, navigate to the relevant memory
```

---

## GEMINI-25 — Backend Deployment Prep (Day 13)

```
Prepare the Node.js Express backend for production deployment on Render.com.

Create a complete step-by-step deployment guide (include this in a DEPLOYMENT.md file in /docs):

PART 1 — Code preparation:
1. Ensure GET /health endpoint exists and returns { status: "ok", timestamp, uptime }
2. Ensure package.json has "start": "node server.js" in scripts
3. Ensure the app binds to process.env.PORT (Render sets this automatically)
4. Ensure all secrets are loaded from environment variables (no hardcoded values anywhere)
5. Add a simple Render config file: render.yaml (optional but useful)

PART 2 — Render deployment steps:
1. Connect GitHub repo to Render
2. Create a new "Web Service"
3. Build command: npm install
4. Start command: node server.js
5. Health check path: /health
6. List every environment variable to add in Render dashboard (all from .env.example)
7. How to verify the deployment is working

PART 3 — Supabase production setup:
1. Confirm pgvector extension is enabled in the production Supabase project
2. Run the vector search index SQL (Step 5 in DATABASE_SCHEMA.md) now that there is data
3. Note the production SUPABASE_URL and SUPABASE_ANON_KEY

PART 4 — Post-deployment verification:
1. curl the /health endpoint on the live Render URL
2. Test POST /auth/register via Postman against the live URL
3. Test POST /chat against the live URL
4. Update EXPO_PUBLIC_API_BASE_URL in mobile .env to the Render URL

Also update server.js:
- Add cors middleware to allow requests from the Expo app
- Ensure JSON body parser is configured with a reasonable limit (10mb for text uploads)
```

---

## GEMINI-26 — Share Sheet Integration (Day 14)

```
Add share sheet support to the React Native Expo app.

Files to update:
- /mobile/App.js
- /mobile/src/components/ui/Toast.js (create this)
- /mobile/src/screens/upload/UploadScreen.js

Toast.js component:
- Props: message, type ('success' | 'error' | 'info'), visible, onHide
- Appears at the top of the screen (below status bar)
- Slides in from top with a spring animation (react-native-reanimated)
- Auto-hides after 3 seconds
- Colors from theme.js based on type
- Used throughout the app for brief confirmations

App.js share intent integration using expo-share-intent:
- Use the useShareIntent hook from expo-share-intent
- When a share intent is received with text content:
  1. Show a Toast: "Saving to your brain..."
  2. POST to /upload with { text: sharedText, sourceLabel: "share sheet" }
  3. On success: show Toast: "Saved! X memories added" (use stored count from response)
  4. On error: show Toast: "Failed to save. Try again."
- Handle the case where the user is not logged in: show Toast "Please log in first" and navigate to Login
- Handle the share intent even if the app was launched FROM the share (not just when already open)

Update app.json to configure share intent (expo-share-intent plugin configuration):
- shareIntentOptions: { mimeTypes: ["text/plain"], excludedActivityTypes: [] }

The user should be able to:
1. Select any text on their phone
2. Tap Share
3. Select the Cerebryx app
4. See a confirmation appear and disappear — all without opening the app fully
```

---

## GEMINI-27 — Mobile Production Build (Day 14)

```
Write complete step-by-step instructions for building the React Native Expo app for production.

Output this as a MOBILE_BUILD.md file in /docs.

Cover:

PART 1 — Pre-build checklist:
- [ ] app.json has correct name, version ("1.0.0"), bundleIdentifier, and package name
- [ ] EXPO_PUBLIC_API_BASE_URL points to the live Render backend URL (not localhost)
- [ ] assets/icon.png is 1024x1024 PNG (not placeholder)
- [ ] assets/splash.png is present
- [ ] All permissions declared in app.json plugins

PART 2 — EAS Build setup:
1. Install EAS CLI: npm install -g eas-cli
2. Log in: eas login
3. Configure project: eas build:configure (creates eas.json)
4. The eas.json preview profile to use:
{
  "build": {
    "preview": {
      "android": {
        "buildType": "apk"
      }
    }
  }
}

PART 3 — Building the Android APK:
1. Command: eas build --platform android --profile preview
2. Where to find the download link when complete
3. How to install the APK on an Android device (enable "Install unknown apps")
4. How to share the APK download link with test users

PART 4 — End-to-end live test checklist:
- [ ] Install APK on a real device
- [ ] Register a brand new account
- [ ] Complete onboarding and add a first memory in SeedBrainScreen
- [ ] Ask a question in Chat — confirm AI responds using the memory
- [ ] Upload a note in Upload screen — confirm it is stored
- [ ] Open Timeline — confirm memories appear grouped by date
- [ ] Share text from another app — confirm Toast appears and memory is saved
- [ ] Test voice input in Chat
- [ ] Toggle dark mode in phone settings — confirm app updates
- [ ] Test Settings: export data, confirm the .txt contains your memories
- [ ] Check /health on Render — confirm backend is live

PART 5 — iOS (optional, if you have a Mac + Apple Developer account):
1. eas build --platform ios --profile preview
2. Brief notes on TestFlight distribution
```
