# Security Checklist — Cerebryx

> Review this on Day 5 (when building auth + API) and again on Day 13 (pre-deployment audit).
> Every item marked CRITICAL must pass before deployment.

---

## The Core Security Rule

> Every database query that touches user data must include `WHERE user_id = req.user.userId`

This single rule prevents the most common and most serious data leak in multi-user apps:
one user accessing another user's data. It must be enforced in every route, every service,
every database call — without exception.

---

## Authentication Security

### Passwords

```
[CRITICAL] Passwords are hashed with bcrypt before storage
[CRITICAL] bcrypt rounds: minimum 12 (higher = slower to crack)
[CRITICAL] Plain-text passwords never logged, never returned in API responses
[CRITICAL] Wrong password returns 401 with the same message as wrong email
           ("Invalid credentials" — never "Email not found" or "Wrong password")
[HIGH]     Password minimum length: 8 characters enforced on backend (not just frontend)
[HIGH]     No password maximum length (bcrypt handles any length safely)
```

### JWT Tokens

```
[CRITICAL] JWT_SECRET is a random 64-character string (never a word, never short)
[CRITICAL] JWT_SECRET stored in .env, never in code
[CRITICAL] Access tokens expire in 15 minutes
[CRITICAL] Refresh tokens expire in 7 days
[CRITICAL] Refresh tokens stored in Supabase sessions table (can be revoked)
[CRITICAL] Old refresh token invalidated when a new one is issued (rotation)
[HIGH]     Access tokens are stateless (cannot be revoked before expiry — this is expected)
[HIGH]     JWT payload contains only: userId, email, iat, exp — nothing sensitive
```

### Token Storage (Mobile)

```
[CRITICAL] Tokens stored in expo-secure-store (NOT AsyncStorage)
           Reason: AsyncStorage is unencrypted plain text on the device filesystem
           expo-secure-store uses the device's secure enclave (iOS Keychain / Android Keystore)
[HIGH]     Tokens cleared from storage on logout
[HIGH]     Tokens cleared from storage when account is deleted
```

---

## API Security

### Authentication Middleware

```
[CRITICAL] All routes except /auth/register, /auth/login, /auth/refresh, and /health
           must use the auth middleware
[CRITICAL] Auth middleware must be applied BEFORE rate limiter
           (so rate limiting keys on userId, not IP)
[CRITICAL] Missing Authorization header: return 401, not 403 or 500
[CRITICAL] Expired token: return 401 with hint to refresh
[CRITICAL] Malformed token: return 401, never throw an unhandled exception
```

### Rate Limiting

```
[CRITICAL] POST /chat is rate limited per userId (not per IP)
           IP-based limiting is trivially bypassed by changing networks
[HIGH]     POST /upload is rate limited per userId
[HIGH]     POST /auth/login is rate limited per IP (no userId available yet)
[HIGH]     POST /auth/register is rate limited per IP
[MEDIUM]   Rate limit headers returned in 429 response: X-RateLimit-Reset
```

### Input Validation

```
[CRITICAL] All user input validated before processing
[CRITICAL] message field in /chat: must be string, non-empty, max 2000 chars
[CRITICAL] text field in /upload: must be string, non-empty, max 50000 chars
[HIGH]     email field: must match email format regex
[HIGH]     Integer fields: validate they are actually integers (not strings)
[HIGH]     No field accepts HTML — strip it or reject it
[MEDIUM]   Request body size limit configured in Express: 10mb
```

### Data Isolation (Most Critical)

```
[CRITICAL] GET /messages — WHERE user_id = req.user.userId
[CRITICAL] POST /chat — saves message with user_id = req.user.userId
[CRITICAL] searchMemories — passes userId to every pgvector query
[CRITICAL] processAndStoreText — stores userId with every embedding
[CRITICAL] GET /memories — WHERE user_id = req.user.userId
[CRITICAL] DELETE /memories/:id — verify ownership before deleting:
           SELECT id FROM embeddings WHERE id = $id AND user_id = $userId
           If no row returned: 404 (never 403 — don't confirm the ID exists)
[CRITICAL] GET /account/export — only returns data WHERE user_id = req.user.userId
[CRITICAL] DELETE /account — only deletes WHERE id = req.user.userId
```

---

## Database Security

### Supabase Configuration

```
[CRITICAL] Supabase ANON_KEY used for normal queries (has RLS if enabled)
[CRITICAL] SUPABASE_SERVICE_ROLE_KEY kept in backend env only — never sent to mobile
           Service role key bypasses all RLS rules — treat it like a root password
[HIGH]     Supabase project has a strong password (auto-generated, leave it)
[HIGH]     Supabase database is not publicly accessible without the API key
```

### SQL Injection

```
[CRITICAL] Use Supabase client parameterised queries (never string concatenation)
           ✅ Safe: supabase.from('messages').select('*').eq('user_id', userId)
           ❌ Unsafe: db.query(`SELECT * FROM messages WHERE user_id = '${userId}'`)
[CRITICAL] User input never directly interpolated into SQL strings
[HIGH]     pgvector search uses the RPC function (parameterised) — not raw SQL from request
```

---

## API Keys and Secrets

```
[CRITICAL] .env is in .gitignore — verified before first commit
[CRITICAL] .env.example committed instead — with no real values
[CRITICAL] OpenAI API key never sent to or stored on mobile client
[CRITICAL] Gemini API key never sent to or stored on mobile client
[CRITICAL] Supabase service role key never sent to or stored on mobile client
[HIGH]     API keys rotated immediately if accidentally committed to Git
           (git history must be purged — use BFG Repo Cleaner)
[HIGH]     Production API keys different from development keys (separate accounts if possible)
[MEDIUM]   Render environment variables marked as secret (not displayed in logs)
```

---

## Network Security

```
[HIGH]     HTTPS enforced in production (Render handles this automatically)
[HIGH]     CORS configured in Express — for MVP allow all origins, restrict later
[HIGH]     SSE connections (streaming) handle client disconnect events
           (req.on('close', ...) — stop generation if client disconnects)
[MEDIUM]   Request timeout set — Express requests timeout after 30 seconds
[MEDIUM]   Response size limits considered — Gemini responses capped at 1000 tokens
```

---

## Error Handling

```
[CRITICAL] Stack traces never returned in API error responses
           (log them server-side with Pino, return only human-readable message)
[CRITICAL] Database errors return 500 with "Server error" — not the raw Supabase error
[HIGH]     Unhandled promise rejections caught globally (process.on('unhandledRejection'))
[HIGH]     Express global error handler middleware added (catches unhandled route errors)
[MEDIUM]   404 handler for unknown routes (return JSON, not Express default HTML)
```

---

## Mobile Security

```
[CRITICAL] expo-secure-store used for all sensitive data (tokens)
[HIGH]     No sensitive data in console.log statements in production builds
[HIGH]     API base URL from environment variable — never hardcoded in source
[HIGH]     Certificate pinning not required for MVP but consider for v2
[MEDIUM]   Screenshot prevention not required for MVP but consider for v2
           (some note-taking apps prevent screenshots of their content)
```

---

## Pre-Deployment Security Audit (Day 13)

Run through this full checklist before deploying to Render:

### Code review checklist

```
[ ] Search codebase for "console.log" — remove any that print tokens or passwords
[ ] Search codebase for hardcoded URLs (localhost) — must all use env vars
[ ] Search codebase for any API keys in strings — there should be none
[ ] Check every database query in /services — confirm user_id filter present
[ ] Check every route in /routes — confirm auth middleware applied to protected routes
[ ] Confirm rateLimiter is applied to /chat and /upload routes
[ ] Confirm errorHandler is the last middleware in server.js
```

### Quick security tests

```bash
# 1. Test unauthenticated access to protected route — must return 401
curl -X GET http://localhost:3000/memories
# Expected: { "error": "Unauthorized" }

# 2. Test with fake token — must return 401
curl -X GET http://localhost:3000/memories \
  -H "Authorization: Bearer faketoken123"
# Expected: { "error": "Unauthorized" }

# 3. Test SQL injection attempt in message — must not crash or behave differently
curl -X POST http://localhost:3000/chat \
  -H "Authorization: Bearer YOUR_VALID_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"message":"'; DROP TABLE messages; --"}'
# Expected: Normal 200 response — the input is treated as a string, not SQL

# 4. Test oversized input — must return 400
curl -X POST http://localhost:3000/chat \
  -H "Authorization: Bearer YOUR_VALID_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"message":"'"$(python3 -c "print('a'*3000)")"'"}'
# Expected: 400 { "error": "Message too long" }

# 5. Test rate limiting — must return 429 after 20 requests
for i in $(seq 1 25); do
  curl -s -o /dev/null -w "%{http_code}\n" \
    -X POST http://localhost:3000/chat \
    -H "Authorization: Bearer YOUR_VALID_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"message":"test"}'
done
# Expected: 20× 200, then 5× 429
```

---

## Incident Response (If Something Goes Wrong in Production)

### If API key is leaked (committed to Git)

1. Immediately rotate the leaked key (OpenAI, Gemini, Supabase — whatever was leaked)
2. The old key is now invalid — rotate it in the provider's dashboard first
3. Update the environment variable in Render
4. Purge the key from Git history using BFG Repo Cleaner: https://rtyley.github.io/bfg-repo-cleaner/
5. Force push the cleaned history

### If user data is exposed

1. Immediately identify which users were affected (Supabase logs)
2. Take the backend offline temporarily (Render → Suspend)
3. Fix the data isolation bug
4. Re-deploy and verify the fix with the security tests above
5. Notify affected users

### If backend is being abused (excessive API costs)

1. Check Render logs for the offending IP or userId
2. In Supabase: DELETE FROM users WHERE id = 'abusive-user-id' (CASCADE removes all their data)
3. Lower RATE_LIMIT_MAX_REQUESTS temporarily
4. Add IP-based blocking if needed (Render supports it)
