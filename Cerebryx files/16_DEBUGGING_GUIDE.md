# Debugging Prompt Pack — Cerebryx

> Use this file whenever something breaks. Find the error type, paste the matching prompt.
> These are designed to get you unstuck fast without losing your build momentum.

---

## How to Use This File

1. Something breaks
2. Read the full error message — do not skip this
3. Find the matching section below
4. Paste the prompt into **Claude** (for architecture/logic errors) or **Gemini** (for code fixes)
5. Apply the fix in Antigravity
6. Re-run the failing checklist item before moving on

**Rule:** Never paste a broken file into Gemini and say "fix it" without describing the error.
Always include: the full error message + the file where the error occurs.

---

## Section 1 — Backend Startup Errors

### Error: `Cannot find module '...'`

**Paste into Gemini:**
```
My Node.js backend fails to start with this error:
[PASTE FULL ERROR MESSAGE]

The file that is failing to import is: [FILE NAME]
Here is the file trying to import it: [PASTE THE FILE]

Fix the import path or install the missing package.
Tell me exactly what command to run and what to change.
```

---

### Error: `EADDRINUSE — port already in use`

**Paste into Gemini:**
```
My backend fails with: Error: listen EADDRINUSE :::3000

Fix: either kill the process using port 3000 or change the port.
Give me the terminal command to find and kill the process on port 3000 for both Mac and Windows.
```

---

### Error: Environment variable is undefined

**Paste into Gemini:**
```
My backend is crashing because an environment variable is undefined.
Error: [PASTE ERROR]

Here is my server.js startup code: [PASTE server.js top section]
Here is my .env file structure (no real values): [PASTE .env.example]

Find why the variable is not being loaded and fix it.
Confirm dotenv is loaded before any other imports.
```

---

### Error: Supabase connection fails on startup

**Paste into Claude:**
```
My Node.js app fails to connect to Supabase on startup with:
[PASTE ERROR]

My db.js file: [PASTE db.js]
My .env variables set: SUPABASE_URL, SUPABASE_ANON_KEY

What are the most likely causes? Walk me through diagnosing this step by step.
```

---

## Section 2 — Authentication Errors

### Error: JWT verify fails / "invalid signature"

**Paste into Claude:**
```
My JWT verification is failing with "invalid signature" or "jwt malformed".
Error: [PASTE ERROR]

This means one of:
1. The token was signed with a different secret than what is being used to verify
2. The token was corrupted in transit or storage
3. The secret changed after the token was issued

Walk me through diagnosing which of these is happening.
My auth middleware: [PASTE auth.js]
```

---

### Error: "jwt expired" on every request

**Paste into Gemini:**
```
My API returns "jwt expired" on every authenticated request, even immediately after login.

My auth middleware: [PASTE auth.js]
My login response token generation: [PASTE relevant section of auth.service.js]
JWT_ACCESS_EXPIRES value in .env: [PASTE VALUE]

Either the expiry is set wrong or the client is not refreshing the token.
Diagnose and fix the token refresh flow.
```

---

### Error: Mobile can't log in — network request fails

**Paste into Gemini:**
```
My React Native app fails to reach the backend login endpoint.
Error in mobile console: [PASTE ERROR]

Mobile API base URL: [PASTE EXPO_PUBLIC_API_BASE_URL value]
Backend is running at: [PASTE where backend is running]

Common causes: localhost vs local IP, Expo tunnel not running, CORS.
Diagnose this and tell me exactly what to change.
```

---

### Error: expo-secure-store returns null after login

**Paste into Gemini:**
```
After login, my app stores the JWT in expo-secure-store but retrieves null on the next screen.

My storage.js: [PASTE storage.js]
Where I save the token: [PASTE the saveTokens call]
Where I read the token: [PASTE the getAccessToken call]

Find why the stored value is not persisting and fix it.
Note: expo-secure-store operations are async — confirm await is used correctly everywhere.
```

---

## Section 3 — Database Errors

### Error: pgvector operator `<=>` not found

**Paste into Claude:**
```
My Supabase query fails with: operator does not exist: vector <=> unknown

This means one of:
1. pgvector extension is not enabled
2. The vector column type is wrong
3. The query vector is not being passed as the right type

My search query: [PASTE the query]
My embeddings table schema: [PASTE the CREATE TABLE statement]

Walk me through diagnosing and fixing this.
```

**Quick fix to try first:**
```sql
-- Run in Supabase SQL Editor
SELECT * FROM pg_extension WHERE extname = 'vector';
-- If no rows: run CREATE EXTENSION IF NOT EXISTS vector;

-- Check the column type
SELECT column_name, udt_name FROM information_schema.columns 
WHERE table_name = 'embeddings';
-- vector column should show udt_name = 'vector'
```

---

### Error: Duplicate key violation on embeddings insert

**Paste into Gemini:**
```
My embedding insert fails with: duplicate key value violates unique constraint "idx_embeddings_user_chunk_hash"

This is expected behaviour — it means the deduplication hash check is working.
But the error is not being caught gracefully.

My storeEmbedding function: [PASTE the function]

Fix this to catch the duplicate key error specifically and return { stored: 0, skipped: 1 }
instead of throwing an error.
```

---

### Error: Vector dimension mismatch

**Paste into Claude:**
```
My pgvector insert fails with: expected X dimensions, not Y

This is a critical error — it means the embedding model output dimension
does not match the vector(1536) column definition.

Current embedding model I am using: [STATE MODEL NAME]
Dimensions that model produces: [STATE DIMENSIONS]
Column definition in my schema: vector(1536)

Tell me how to fix this without losing existing data.
Note: if the model is wrong, I may need to change models.
If the column is wrong, tell me how to alter it safely.
```

---

## Section 4 — AI / Embedding API Errors

### Error: OpenAI API key invalid or quota exceeded

**Paste into Gemini:**
```
My OpenAI embedding call fails with:
[PASTE ERROR — likely 401 Unauthorized or 429 Too Many Requests]

Add proper error handling to my generateEmbedding function so that:
- 401 errors throw a clear message: "OpenAI API key is invalid or missing"
- 429 errors retry up to 3 times with exponential backoff (1s, 2s, 4s)
- Other errors are logged with the full error object before rethrowing

Current function: [PASTE generateEmbedding function]
```

---

### Error: Gemini API returns empty or truncated response

**Paste into Claude:**
```
My Gemini API call sometimes returns an empty response or cuts off mid-sentence.

My current API call: [PASTE ai.service.js generateResponse function]
Model used: gemini-3.1-flash-lite-preview
Max tokens set: [PASTE VALUE]

What causes Gemini to return empty or truncated responses?
How should I handle this case gracefully so the user sees a useful error message?
```

---

### Error: SSE stream closes immediately / no tokens received

**Paste into Claude:**
```
My Server-Sent Events stream for Gemini streaming closes immediately.
The mobile client connects but receives no tokens.

My streaming endpoint: [PASTE the /chat SSE route]
My generateResponseStream function: [PASTE it]

Walk me through the most common causes of SSE streams failing silently.
What should I check first?
```

**Paste into Gemini after Claude diagnoses:**
```
Fix my SSE streaming endpoint based on this diagnosis: [PASTE CLAUDE'S FINDINGS]

My current streaming code: [PASTE CODE]

Ensure:
1. Response headers are set correctly before any data is written
2. The stream is flushed after each write (res.flush() if using compression)
3. The connection is kept alive (heartbeat every 15s if no tokens)
4. Errors during streaming are caught and sent as error events before closing
```

---

## Section 5 — Mobile / React Native Errors

### Error: Invariant Violation — text strings must be rendered in `<Text>`

**Paste into Gemini:**
```
My React Native app crashes with:
Invariant Violation: Text strings must be rendered within a <Text> component.

This is almost always a JSX rendering issue.

Here is the component that is crashing: [PASTE THE COMPONENT]

Find where a string is being rendered outside a <Text> tag and fix it.
Common causes: conditional rendering returning a string, object being rendered directly.
```

---

### Error: useContext returns undefined / Cannot read properties of undefined

**Paste into Gemini:**
```
My React Native component fails with:
Cannot read properties of undefined (reading '...')
This is coming from a useContext call.

The context being used: [PASTE CONTEXT NAME]
The component with the error: [PASTE COMPONENT]
My App.js wrapper: [PASTE App.js]

The component is probably not wrapped in the Provider.
Fix the Provider wrapping in App.js.
```

---

### Error: expo-secure-store is not available / native module not found

**Paste into Gemini:**
```
My Expo app crashes with an error about expo-secure-store not being available.
Error: [PASTE ERROR]

This usually means the package is not installed or the Expo SDK version is incompatible.

My package.json: [PASTE relevant section]
My Expo version: [PASTE]

Fix the installation. Run: npx expo install expo-secure-store
Then tell me if any code changes are needed.
```

---

### Error: Network request failed on physical device (works on emulator)

**Paste into Gemini:**
```
My React Native app can reach the backend on the emulator but fails on a real device.
Error: Network request failed

My current API base URL: [PASTE EXPO_PUBLIC_API_BASE_URL]
Backend running on: [PASTE — local machine, Render, etc.]

If the URL is a local IP (192.168.x.x): the phone and laptop must be on the same WiFi network.
If using localhost: this NEVER works on a real device — must use local IP or Expo tunnel.

Diagnose and fix the URL configuration.
Tell me how to find my machine's local IP on Mac / Windows.
```

---

## Section 6 — Deployment Errors

### Error: Render deploy fails — build error

**Paste into Gemini:**
```
My Render deployment is failing during the build step.
Build log error: [PASTE THE FULL RENDER BUILD LOG ERROR]

My package.json: [PASTE]
My server.js: [PASTE top 30 lines]

Find what is causing the build to fail and fix it.
Common causes: missing dependency, wrong Node version, import syntax error.
```

---

### Error: Render deploy succeeds but app returns 502

**Paste into Claude:**
```
My Render deployment succeeds (build passes) but all requests return 502 Bad Gateway.

Render logs show: [PASTE RENDER RUNTIME LOGS]
My server.js startup: [PASTE]

Walk me through diagnosing a 502 on Render.
Most common cause: the app is crashing on startup due to a missing env variable.
```

---

### Error: EAS Build fails — Android

**Paste into Gemini:**
```
My EAS Build for Android is failing.
Build error: [PASTE FULL ERROR FROM expo.dev/builds]

My app.json android section: [PASTE]
My eas.json: [PASTE]

Fix the build configuration.
Common causes: missing package name, wrong bundleIdentifier format, missing permissions.
```

---

## Section 7 — Performance Issues

### Issue: Embeddings taking too long (> 5 seconds per message)

**Paste into Claude:**
```
My embedding pipeline is too slow. Each message takes 5+ seconds to embed and store.

Current flow: user sends message → generate embedding → store → return response
The embedding generation takes most of the time.

Should I:
1. Make embedding async (return response immediately, embed in background)
2. Batch embeddings
3. Use a faster/cheaper embedding model
4. Cache frequent queries

What is the best approach for an MVP with this architecture?
My current chat endpoint: [PASTE /chat route]
```

---

### Issue: pgvector search returning irrelevant results

**Paste into Claude:**
```
My semantic search is returning irrelevant or low-quality results.

Example: I search for "Sarah meeting" and get results about completely unrelated topics.

My current search function: [PASTE search.service.js searchMemories function]
Current similarity threshold: [PASTE SEARCH_MIN_SIMILARITY value]
Number of results I am getting back: [NUMBER]
Total embeddings in DB for this user: [NUMBER]

What is most likely causing poor search quality?
Walk me through the diagnostic steps.
```

---

### Issue: App is slow / janky on older phones

**Paste into Claude:**
```
My React Native app runs smoothly on newer phones but is janky on older Android devices.

Symptoms: [DESCRIBE — e.g. slow list scroll, laggy animations, slow tab switching]
Animations library used: react-native-reanimated
List component: FlatList

What are the most impactful performance improvements for React Native lists and animations
on low-end Android devices? Give me the top 3 changes ranked by impact.
```

---

## Section 8 — The "I'm Completely Stuck" Prompt

Use this when you don't know what is wrong and the error makes no sense.

**Paste into Claude:**
```
I am completely stuck. Here is everything I know:

What I was trying to do: [DESCRIBE THE FEATURE]
What I expected to happen: [DESCRIBE]
What actually happened: [DESCRIBE]
Full error message: [PASTE]
File where error occurs: [FILE NAME]
Relevant code: [PASTE THE RELEVANT SECTION — not the whole file]
What I have already tried: [LIST ATTEMPTS]
Stack: React Native (Expo) + Node.js/Express + Supabase + pgvector + OpenAI + Gemini

Walk me through diagnosing this step by step.
Do not give me the solution immediately — help me understand what is happening first.
```

---

## Quick Reference — Error → Tool

| Error type | Use |
|-----------|-----|
| Architecture doesn't make sense | Claude |
| Wrong design decision | Claude |
| Security concern | Claude |
| Syntax error in code | Gemini |
| Package not working | Gemini |
| API integration failing | Gemini |
| Performance issue (what to do) | Claude |
| Performance issue (implement fix) | Gemini |
| Completely stuck | Claude first, then Gemini |
| Deployment failing | Gemini (for code), Render docs (for config) |
