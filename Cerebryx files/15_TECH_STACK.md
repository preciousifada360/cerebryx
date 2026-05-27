# Tech Stack Reference — Cerebryx

> Complete reference for every technology in the stack with versions, purpose, and key links.

---

## Stack Overview

```
┌─────────────────────────────────────────────────────────┐
│                    MOBILE (React Native)                  │
│  Expo ~51  ·  React Navigation  ·  Reanimated  ·  Axios │
└───────────────────────┬─────────────────────────────────┘
                        │ HTTPS + JWT
                        │ SSE (streaming)
┌───────────────────────▼─────────────────────────────────┐
│                  BACKEND (Node.js)                        │
│      Express  ·  Pino  ·  bcrypt  ·  node-cron           │
└──────┬──────────────┬───────────────┬────────────────────┘
       │              │               │
┌──────▼──────┐ ┌─────▼─────┐ ┌──────▼──────────────────┐
│  Supabase   │ │  OpenAI   │ │  Gemini API              │
│  Postgres   │ │  Embed    │ │  gemini-3.1-flash-lite   │
│  pgvector   │ │  3-small  │ │  -preview                │
└─────────────┘ └───────────┘ └─────────────────────────┘
```

---

## Frontend / Mobile

| Technology | Version | Purpose | Docs |
|-----------|---------|---------|------|
| React Native \| 0.76.x | Mobile app framework | reactnative.dev |
| Expo \| ~53.0.0 | Build tooling, device APIs | docs.expo.dev |
| React Navigation | 6.x | Screen navigation | reactnavigation.org |
| react-native-reanimated | 3.x | Smooth animations | docs.swmansion.com/react-native-reanimated |
| expo-secure-store | 13.x | Encrypted token storage | docs.expo.dev/versions/latest/sdk/securestore |
| expo-notifications | latest | Push notifications | docs.expo.dev/push-notifications/overview |
| expo-haptics | 13.x | Haptic feedback | docs.expo.dev/versions/latest/sdk/haptics |
| expo-av | 14.x | Audio recording | docs.expo.dev/versions/latest/sdk/av |
| expo-share-intent | 2.x | Receive shares from other apps | github.com/achorein/expo-share-intent |
| expo-web-browser | latest | Open Dodo Payments checkout in browser | docs.expo.dev/versions/latest/sdk/webbrowser |
| expo-linking | latest | Handle deep link return from payment | docs.expo.dev/versions/latest/sdk/linking |
| expo-constants | latest | App version, device info | docs.expo.dev/versions/latest/sdk/constants |
| expo-status-bar | latest | Status bar control | docs.expo.dev/versions/latest/sdk/status-bar |
| Axios | 1.x | HTTP client with interceptors | axios-http.com |
| EAS Build | latest | Cloud build service | docs.expo.dev/build/introduction |

---

## Backend

| Technology | Version | Purpose | Docs |
|-----------|---------|---------|------|
| Node.js | 20 LTS | Runtime | nodejs.org |
| Express | 4.x | HTTP server framework | expressjs.com |
| jsonwebtoken | 9.x | JWT sign and verify | github.com/auth0/node-jsonwebtoken |
| bcrypt | 5.x | Password hashing | github.com/kelektiv/node.bcrypt.js |
| express-rate-limit | 7.x | Rate limiting middleware | github.com/express-rate-limit/express-rate-limit |
| Pino | 8.x | Structured JSON logging | getpino.io |
| pino-http | 9.x | HTTP request logging | github.com/pinojs/pino-http |
| node-cron | 3.x | Scheduled jobs | github.com/node-cron/node-cron |
| dodopayments | latest | Payment processing SDK | docs.dodopayments.com |
| dotenv | 16.x | Load .env variables | github.com/motdotla/dotenv |
| Nodemon | 3.x | Dev auto-reload | nodemon.io |

---

## AI Services

| Service | Model | Purpose | Pricing | Docs |
|---------|-------|---------|---------|------|
| OpenAI Embeddings | text-embedding-3-small | Convert text to 1536-dim vectors | ~$0.02/1M tokens | platform.openai.com/docs/guides/embeddings |
| Gemini API | gemini-3.1-flash-lite-preview | AI chat responses (streaming) | Check aistudio.google.com | ai.google.dev |

### Why These Models

**OpenAI text-embedding-3-small:**
- Produces 1536-dimensional vectors
- Excellent quality-to-cost ratio
- Most widely documented with pgvector
- Consistent — upgrading to text-embedding-3-large later is easy (just re-embed)

**Gemini gemini-3.1-flash-lite-preview:**
- Fast response times (important for streaming UX)
- Cost-effective for per-query usage
- Supports streaming via `generateContentStream`
- Available in the free tier for development

---

## Database

| Technology | Version | Purpose | Docs |
|-----------|---------|---------|------|
| Supabase | Latest | Managed Postgres + pgvector + dashboard | supabase.com/docs |
| PostgreSQL | 15+ | Relational database (managed by Supabase) | postgresql.org |
| pgvector | 0.7+ | Vector similarity search extension | github.com/pgvector/pgvector |
| @supabase/supabase-js | 2.x | JavaScript client for Supabase | supabase.com/docs/reference/javascript |

### pgvector Index Types

| Index | When to Use | Trade-off |
|-------|-------------|-----------|
| No index | < 1,000 rows | Exact results, slow at scale |
| ivfflat | 1,000 – 1,000,000 rows | ~95% recall, fast — recommended for MVP |
| hnsw | > 1,000,000 rows | Better recall, higher memory usage |

---

## Hosting

| Service | Purpose | Cost | Docs |
|---------|---------|------|------|
| Render.com | Backend hosting | Free tier → $7/mo paid | render.com/docs |
| Supabase | Database hosting | Free tier → $25/mo paid | supabase.com/pricing |
| Expo EAS Build | Mobile build service | Free tier (limited builds/mo) | docs.expo.dev/build/introduction |
| Dodo Payments | Payment processing + subscriptions | Transaction fee only (no monthly fee) | dodopayments.com |

### Render Free Tier Limitations

- Spins down after 15 minutes of inactivity
- First request after sleep takes ~30 seconds (cold start)
- Fix: use UptimeRobot (free) to ping /health every 5 minutes
- When you have real users: upgrade to Render Starter ($7/month) — always-on

### Supabase Free Tier Limitations

- 500MB database storage
- 2GB bandwidth per month
- 50,000 monthly active users
- Sufficient for MVP and early growth

---

## Development Tools

| Tool | Purpose |
|------|---------|
| Expo Go | Test mobile app on device without building |
| Expo Tunnel | Expose localhost to mobile device (npx expo start --tunnel) |
| Postman | Test API endpoints |
| Supabase Table Editor | Inspect database contents visually |
| Supabase SQL Editor | Run raw SQL queries |
| Git + GitHub | Version control |
| UptimeRobot | Free uptime monitoring |
| Recraft.ai or Canva | Create app icon |

---

## Version Pinning Strategy

The package.json versions use `~` (patch-level updates only) or `^` (minor updates allowed).

**For production stability, pin exact versions before app store submission:**

```bash
# In /backend
npm shrinkwrap

# In /mobile
npx expo install --fix   # Ensures all packages are compatible with your Expo version
```

---

## Upgrade Path (Post-MVP)

| Current | Upgrade To | When |
|---------|-----------|------|
| Render free | Render Starter ($7/mo) | First paying user |
| Supabase free | Supabase Pro ($25/mo) | > 400MB database |
| ivfflat index | hnsw index | > 500,000 embeddings |
| gemini-3.1-flash-lite-preview | gemini-3.1-pro-preview | When response quality needs improving |
| text-embedding-3-small | text-embedding-3-large | When retrieval quality needs improving |
| No caching | Redis caching for frequent searches | > 1,000 active users |
| Single Render instance | Horizontal scaling | Sustained > 100 req/min |

---

## Useful Commands Reference

```bash
# ─── BACKEND ──────────────────────────────────────────────────
cd backend

# Start development server with hot reload
npm run dev

# Start production server
npm start

# Generate a secure JWT secret
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Test a specific service
node -e "require('dotenv').config(); const { generateEmbedding } = require('./services/embedding.service'); generateEmbedding('test').then(v => console.log(v.length))"

# ─── MOBILE ───────────────────────────────────────────────────
cd mobile

# Start Expo (default)
npx expo start

# Start with tunnel (for testing on real device when on different network)
npx expo start --tunnel

# Start with cache cleared
npx expo start --clear

# Build Android APK (preview)
eas build --platform android --profile preview

# Build Android AAB (production, for Play Store)
eas build --platform android --profile production

# Build iOS (production, for App Store)
eas build --platform ios --profile production

# Check your Expo account
eas whoami

# ─── DATABASE ─────────────────────────────────────────────────
# In Supabase SQL Editor:

-- Enable pgvector
CREATE EXTENSION IF NOT EXISTS vector;

-- Check table row counts
SELECT
  'users' as table_name, COUNT(*) FROM users
UNION ALL SELECT 'embeddings', COUNT(*) FROM embeddings
UNION ALL SELECT 'messages', COUNT(*) FROM messages;

-- Check vector dimensions
SELECT array_length(vector::float[], 1) FROM embeddings LIMIT 1;

-- Most retrieved memories (top 10)
SELECT chunk_text, retrieval_count, created_at
FROM embeddings
ORDER BY retrieval_count DESC
LIMIT 10;

# ─── GIT ──────────────────────────────────────────────────────
# Daily commit pattern
git add -A
git commit -m "Day X: description of what was completed"

# Create version tag
git tag v1.0.0
git push origin main --tags

# Check what's tracked (verify .env is NOT listed)
git ls-files
```
