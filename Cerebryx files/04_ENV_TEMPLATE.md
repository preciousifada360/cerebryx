# Environment Variables — Cerebryx

> Create a `.env` file in both `/backend` and `/mobile` using these templates.
> **NEVER commit `.env` to git. Verify `.gitignore` covers it before adding any real values.**

---

## Critical Rule

Your `.gitignore` must contain these lines before you create any `.env` file:

```
.env
.env.local
.env.production
.env.development
```

**Test it works:**
```bash
git status
# .env should NOT appear in the list
```

---

## Backend — `/backend/.env`

```env
# ─── SERVER ──────────────────────────────────────────────────
PORT=3000
NODE_ENV=development
LOG_LEVEL=debug

# ─── AUTH ────────────────────────────────────────────────────
# Generate with: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_SECRET=REPLACE_WITH_64_CHAR_RANDOM_STRING
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=7d

# ─── SUPABASE ────────────────────────────────────────────────
# Found in: Supabase dashboard > Settings > API
SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY

# ─── OPENAI ──────────────────────────────────────────────────
# Found in: platform.openai.com > API Keys
OPENAI_API_KEY=sk-YOUR_OPENAI_KEY
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
OPENAI_EMBEDDING_DIMENSIONS=1536

# ─── GEMINI ──────────────────────────────────────────────────
# Found in: aistudio.google.com > Get API Key
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
GEMINI_MODEL=gemini-3.1-flash-lite-preview

# ─── DODO PAYMENTS ───────────────────────────────────────────
# Found in: app.dodopayments.com > Settings > API
# Use key_test_ during development, key_live_ in production
DODO_API_KEY=key_test_YOUR_DODO_API_KEY
DODO_WEBHOOK_SECRET=YOUR_DODO_WEBHOOK_SECRET
DODO_PRODUCT_ID=pdt_YOUR_PRODUCT_ID
CEREBRYX_APP_SCHEME=cerebryx

# ─── RATE LIMITING ───────────────────────────────────────────
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=20

# ─── MEMORY SEARCH ───────────────────────────────────────────
SEARCH_MIN_SIMILARITY=0.75
SEARCH_MAX_RESULTS=10
SEARCH_RETURN_RESULTS=5
CONTEXT_MAX_TOKENS=2000

# ─── CHUNKING ────────────────────────────────────────────────
CHUNK_TARGET_TOKENS=512
CHUNK_OVERLAP_TOKENS=64
CHUNK_MIN_CHARS=50
```

---

## Mobile — `/mobile/.env`

> Expo uses a different env system. Variables must be prefixed with `EXPO_PUBLIC_` to be available in the app bundle.

```env
# ─── API ─────────────────────────────────────────────────────
# Development: your local machine IP (not localhost — mobile can't reach localhost)
# Find your IP: ipconfig (Windows) or ifconfig (Mac/Linux)
EXPO_PUBLIC_API_BASE_URL=http://192.168.X.X:3000

# Production (switch this for Render deployment):
# EXPO_PUBLIC_API_BASE_URL=https://your-app.onrender.com

# ─── APP CONFIG ──────────────────────────────────────────────
EXPO_PUBLIC_APP_NAME=Cerebryx
EXPO_PUBLIC_APP_VERSION=1.0.0
```

---

## Production Environment Variables (Render Dashboard)

When you deploy to Render on Day 13, set these in the Render dashboard under **Environment**:

| Variable | Value |
|----------|-------|
| `PORT` | `3000` |
| `NODE_ENV` | `production` |
| `LOG_LEVEL` | `info` |
| `JWT_SECRET` | Your 64-char random string |
| `JWT_ACCESS_EXPIRES` | `15m` |
| `JWT_REFRESH_EXPIRES` | `7d` |
| `SUPABASE_URL` | Your Supabase URL |
| `SUPABASE_ANON_KEY` | Your Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase service role key |
| `OPENAI_API_KEY` | Your OpenAI key |
| `OPENAI_EMBEDDING_MODEL` | `text-embedding-3-small` |
| `OPENAI_EMBEDDING_DIMENSIONS` | `1536` |
| `GEMINI_API_KEY` | Your Gemini key |
| `GEMINI_MODEL` | `gemini-3.1-flash-lite-preview` |
| `DODO_API_KEY` | Your Dodo live API key (`key_live_...`) |
| `DODO_WEBHOOK_SECRET` | Your Dodo webhook secret |
| `DODO_PRODUCT_ID` | Your Dodo product ID (`pdt_...`) |
| `CEREBRYX_APP_SCHEME` | `cerebryx` |
| `RATE_LIMIT_WINDOW_MS` | `60000` |
| `RATE_LIMIT_MAX_REQUESTS` | `20` |
| `SEARCH_MIN_SIMILARITY` | `0.75` |
| `SEARCH_MAX_RESULTS` | `10` |
| `SEARCH_RETURN_RESULTS` | `5` |
| `CONTEXT_MAX_TOKENS` | `2000` |
| `CHUNK_TARGET_TOKENS` | `512` |
| `CHUNK_OVERLAP_TOKENS` | `64` |
| `CHUNK_MIN_CHARS` | `50` |

---

## Generating a Secure JWT Secret

Run this in your terminal — copy the output as your `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

---

## `.env.example` — Commit This to Git

Create a `/backend/.env.example` file (with no real values) and commit it so other developers know which variables are required:

```env
PORT=3000
NODE_ENV=development
LOG_LEVEL=debug
JWT_SECRET=
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=7d
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
OPENAI_EMBEDDING_DIMENSIONS=1536
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.1-flash-lite-preview
DODO_API_KEY=
DODO_WEBHOOK_SECRET=
DODO_PRODUCT_ID=
CEREBRYX_APP_SCHEME=cerebryx

# ─── DODO PAYMENTS ───────────────────────────────────────────
# Found in: app.dodopayments.com > Settings > API
# Use key_test_ during development, key_live_ in production
DODO_API_KEY=key_test_YOUR_DODO_API_KEY
DODO_WEBHOOK_SECRET=YOUR_DODO_WEBHOOK_SECRET
DODO_PRODUCT_ID=pdt_YOUR_PRODUCT_ID
CEREBRYX_APP_SCHEME=cerebryx
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=20
SEARCH_MIN_SIMILARITY=0.75
SEARCH_MAX_RESULTS=10
SEARCH_RETURN_RESULTS=5
CONTEXT_MAX_TOKENS=2000
CHUNK_TARGET_TOKENS=512
CHUNK_OVERLAP_TOKENS=64
CHUNK_MIN_CHARS=50
```
