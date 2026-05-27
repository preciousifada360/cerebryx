# Deployment Guide — Cerebryx

> Follow this on Days 13–14. Do backend first, mobile second. Never reverse the order.

---

## Pre-Deployment Checklist

Before touching Render or EAS Build, confirm all of these:

```
[ ] GET /health endpoint exists and returns { status: "ok", ... }
[ ] package.json has "start": "node server.js" in scripts
[ ] server.js binds to process.env.PORT (not a hardcoded port)
[ ] All secrets loaded from process.env — nothing hardcoded in code
[ ] .env is in .gitignore — never committed
[ ] All code committed to GitHub (git log should show Day 13 commit)
[ ] CORS is configured in server.js (allow requests from anywhere during MVP)
[ ] Body parser configured with limit: '10mb'
[ ] Pino logging is set up (you'll need logs to debug production issues)
```

---

## Part 1 — Backend Deployment (Render.com)

### Step 1 — Connect GitHub to Render

1. Go to https://render.com and log in
2. Click **New +** → **Web Service**
3. Click **Connect a repository** → connect your GitHub account
4. Select your `cerebryx` repository
5. If your backend is in `/backend` subfolder: set **Root Directory** to `backend`

### Step 2 — Configure the Web Service

| Setting | Value |
|---------|-------|
| Name | `cerebryx-api` (or anything you like) |
| Region | Choose closest to your users |
| Branch | `main` |
| Root Directory | `backend` |
| Runtime | `Node` |
| Build Command | `npm install` |
| Start Command | `node server.js` |
| Instance Type | `Free` (upgrade later as needed) |
| Health Check Path | `/health` |

### Step 3 — Set Environment Variables

In the Render dashboard → Environment → add each of these:

```
PORT                        = 3000
NODE_ENV                    = production
LOG_LEVEL                   = info
JWT_SECRET                  = [your 64-char random string]
JWT_ACCESS_EXPIRES          = 15m
JWT_REFRESH_EXPIRES         = 7d
SUPABASE_URL                = https://YOUR_PROJECT.supabase.co
SUPABASE_ANON_KEY           = [from Supabase dashboard]
SUPABASE_SERVICE_ROLE_KEY   = [from Supabase dashboard]
OPENAI_API_KEY              = [from platform.openai.com]
OPENAI_EMBEDDING_MODEL      = text-embedding-3-small
OPENAI_EMBEDDING_DIMENSIONS = 1536
GEMINI_API_KEY              = [from aistudio.google.com]
GEMINI_MODEL                = gemini-3.1-flash-lite-preview
RATE_LIMIT_WINDOW_MS        = 60000
RATE_LIMIT_MAX_REQUESTS     = 20
SEARCH_MIN_SIMILARITY       = 0.75
SEARCH_MAX_RESULTS          = 10
SEARCH_RETURN_RESULTS       = 5
CONTEXT_MAX_TOKENS          = 2000
CHUNK_TARGET_TOKENS         = 512
CHUNK_OVERLAP_TOKENS        = 64
CHUNK_MIN_CHARS             = 50
```

### Step 4 — Deploy

1. Click **Create Web Service**
2. Render will clone your repo, run `npm install`, then `node server.js`
3. Watch the logs in real time — look for your startup log message
4. Wait for status to show **Live** (usually 2-4 minutes)

### Step 5 — Verify Deployment

```bash
# Replace with your actual Render URL
curl https://your-app-name.onrender.com/health
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "2026-05-14T09:00:00.000Z",
  "uptime": 12.4
}
```

If you get a 502 or timeout: go to Render logs and read the error. Most common causes:
- Missing environment variable (app crashes on startup)
- Wrong start command
- Port binding issue (ensure you use `process.env.PORT`)

### Step 6 — Test Core Endpoints Against Live URL

```bash
# Test registration
curl -X POST https://your-app.onrender.com/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"deploy-test@example.com","password":"testpass123"}'
# Expect: 201 with tokens

# Test login
curl -X POST https://your-app.onrender.com/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"deploy-test@example.com","password":"testpass123"}'
# Save the accessToken from this response

# Test chat (replace YOUR_TOKEN)
curl -X POST https://your-app.onrender.com/chat \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"message":"hello"}'
# Expect: SSE stream with AI response
```

---

## Part 2 — Supabase Production Configuration

### Verify pgvector is enabled

```sql
SELECT * FROM pg_extension WHERE extname = 'vector';
-- Must return 1 row
```

### Create the vector search index (do this AFTER you have data)

```sql
-- Run this AFTER you have at least 100 rows in the embeddings table
-- This significantly speeds up similarity search
CREATE INDEX idx_embeddings_vector ON embeddings
USING ivfflat (vector vector_cosine_ops)
WITH (lists = 100);
```

### Verify your database is accessible from Render

1. In Supabase: Settings → Database → check that "Allow all" is enabled for connection pooling
2. Your SUPABASE_URL and SUPABASE_ANON_KEY are already configured for external access — no firewall changes needed

---

## Part 3 — Update Mobile for Production

### Update the API base URL

In `/mobile/.env`:
```env
# Change FROM:
EXPO_PUBLIC_API_BASE_URL=http://192.168.X.X:3000

# Change TO:
EXPO_PUBLIC_API_BASE_URL=https://your-app.onrender.com
```

### Test mobile against the live backend

1. Restart Expo: `npx expo start --clear`
2. Open on your physical device
3. Create a new account — this now creates a real user in your production Supabase
4. Send a message in Chat — this now calls your live Render backend
5. Confirm everything works before building the APK

---

## Part 4 — Mobile Build (EAS)

### Prerequisites

```bash
# Install EAS CLI globally
npm install -g eas-cli

# Log in to your Expo account
eas login

# Confirm you're logged in
eas whoami
```

### Configure EAS

In `/mobile`, run:
```bash
eas build:configure
```

This creates `eas.json`. Edit it to match:
```json
{
  "cli": {
    "version": ">= 7.0.0"
  },
  "build": {
    "preview": {
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "android": {
        "buildType": "app-bundle"
      },
      "ios": {}
    }
  },
  "submit": {
    "production": {}
  }
}
```

### Verify app.json before building

Open `/mobile/app.json` and confirm:
```json
{
  "expo": {
    "name": "Cerebryx",
    "slug": "cerebryx",
    "scheme": "cerebryx",
    "version": "1.0.0",
    "icon": "./assets/icon.png",
    "android": {
      "package": "com.yourname.cerebryx",
      "versionCode": 1
    },
    "ios": {
      "bundleIdentifier": "com.yourname.cerebryx",
      "buildNumber": "1"
    }
  }
}
```

Replace `yourname` with your actual name/brand.

### Build Android APK (Preview)

```bash
cd mobile
eas build --platform android --profile preview
```

This uploads your code to Expo's build servers. The build usually takes 10-20 minutes.

You will receive:
- A build ID
- A link to track progress at expo.dev/builds

When complete:
1. Download the `.apk` file from expo.dev/builds
2. Install on Android device:
   - Transfer APK to phone (AirDrop, cable, or Google Drive)
   - On phone: tap the APK file
   - Allow "Install unknown apps" if prompted in Settings
   - Install and open

### Build iOS (If You Have a Mac + Apple Developer Account)

```bash
eas build --platform ios --profile preview
```

This requires:
- An Apple Developer account ($99/year)
- A Mac (for Xcode signing)
- Or use EAS's managed signing (easiest option)

For sharing with testers: use TestFlight (Apple's official testing platform).

---

## Part 5 — Post-Deployment Monitoring

### Render Logs

In Render dashboard → your service → Logs:
- Watch for repeated errors
- Check for rate limit events (429s)
- Monitor response times (should be < 2s for most requests)

### Supabase Dashboard

Monitor:
- Database → API: request volume and error rates
- Database → Tables: row counts growing as users add memories
- Auth: user signup rate

### Setting Up Uptime Monitoring (Free)

Use UptimeRobot (free) to ping your `/health` endpoint every 5 minutes:
1. Go to https://uptimerobot.com
2. Create a monitor: HTTP(s), URL = `https://your-app.onrender.com/health`
3. Set check interval: 5 minutes
4. Add your email for alerts

**Important:** Render's free tier spins down after 15 minutes of inactivity.
UptimeRobot pinging every 5 minutes prevents spin-down.

---

## Troubleshooting Common Deployment Issues

### Backend shows 502 on Render

- Check Render logs for the exact error
- Most likely: missing env variable causing a startup crash
- Fix: add the missing variable in Render → Environment, then trigger a manual deploy

### Mobile app can't reach backend

- Confirm `EXPO_PUBLIC_API_BASE_URL` is set to the Render URL (not localhost)
- Confirm Render service is Live (not sleeping)
- Test the URL in a browser: `https://your-app.onrender.com/health`

### Embeddings not storing

- Confirm `OPENAI_API_KEY` is set in Render environment
- Check Render logs for OpenAI API errors
- Confirm the `embeddings` table exists in Supabase with the `vector(1536)` column

### Gemini not responding

- Confirm `GEMINI_API_KEY` is set in Render environment
- Confirm `GEMINI_MODEL` is exactly `gemini-3.1-flash-lite-preview`
- Check if Gemini API has usage limits on your account

### pgvector search returning wrong results

- Confirm the `search_memories` SQL function exists in Supabase
- Confirm all embeddings have a non-null `user_id`
- Re-run the vector search index SQL after data volume grows

### iOS build fails

- Ensure bundleIdentifier follows reverse domain format: `com.yourname.appname`
- Ensure you have accepted the latest Apple Developer agreements at developer.apple.com
- Check EAS build logs for specific Xcode errors
