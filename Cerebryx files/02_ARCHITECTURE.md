# System Architecture — Cerebryx

> Give this entire file to Claude on Day 1 and ask it to review and refine before you begin building.

---

## Overview

A mobile-first personal AI memory system. Users store notes, conversations, and documents. The app converts everything into vector embeddings, enabling semantic search. When a user asks a question, the system retrieves relevant memories and uses them as context for an AI response — grounded in the user's own data, not hallucinated.

---

## High-Level Data Flow

```
User Input (text / voice)
        │
        ▼
  Mobile App (React Native / Expo)
        │  JWT-authenticated API call
        ▼
  Backend API (Node.js / Express)
        │
        ├─── Store raw message ──────────► Supabase (messages table)
        │
        ├─── Generate embedding ─────────► OpenAI text-embedding-3-small
        │         │
        │         └── Store vector ──────► Supabase (embeddings table / pgvector)
        │
        ├─── Semantic search ────────────► pgvector similarity query (user-scoped)
        │         │
        │         └── Top 5 chunks ──────► Retrieved memory context
        │
        └─── AI response ────────────────► Gemini API (gemini-3.1-flash-lite-preview)
                  │
                  └── Streamed reply ────► Mobile App (SSE streaming)
                        + source citations
```

---

## Component Map

### Mobile App (`/mobile`)
- **Framework:** React Native + Expo (managed workflow)
- **Navigation:** react-navigation (stack + tab)
- **Auth storage:** expo-secure-store (never AsyncStorage)
- **API client:** axios with JWT interceptor
- **Voice:** expo-av + device speech recognition
- **Notifications:** expo-notifications
- **Share sheet:** expo-share-intent
- **Animations:** react-native-reanimated
- **Haptics:** expo-haptics

### Backend API (`/backend`)
- **Runtime:** Node.js 20+
- **Framework:** Express.js
- **Auth:** JWT (jsonwebtoken) + bcrypt
- **Rate limiting:** express-rate-limit
- **Logging:** Pino
- **Scheduling:** node-cron
- **Streaming:** Server-Sent Events (SSE)

### Database (`Supabase`)
- **Engine:** PostgreSQL 15+
- **Extension:** pgvector (pre-installed on Supabase)
- **Vector index:** ivfflat (cosine distance)
- **Tables:** users, sessions, messages, embeddings

### AI Services
- **Embeddings:** OpenAI text-embedding-3-small (1536 dims)
- **Chat responses:** Gemini API (gemini-3.1-flash-lite-preview)
- **Streaming:** Gemini generateContentStream → SSE

### Hosting
- **Backend:** Render.com (free tier → paid as you scale)
- **Database:** Supabase (managed, auto-backups)
- **Mobile:** Expo EAS Build → APK (Android) / IPA (iOS)

---

## Security Architecture

```
Every request:
  1. Extract JWT from Authorization header
  2. Verify signature with JWT_SECRET
  3. Decode user_id from token payload
  4. ALL database queries filter by user_id

This means:
  - Users can only read their own data
  - Users can only search their own memories
  - Users can only delete their own account
  - No admin bypass in the app layer
```

---

## Memory Pipeline (Core Engine)

```
Input text
    │
    ▼
Clean text
  - Strip HTML tags
  - Normalise whitespace
  - Remove zero-width characters
    │
    ▼
Chunk text
  - Target: 512 tokens per chunk
  - Overlap: 64 tokens between chunks
  - Min chunk: 50 characters (skip shorter)
  - Strategy: sentence-boundary aware
    │
    ▼
Deduplicate
  - Hash each chunk
  - Skip if hash exists for this user
  - Skip if cosine similarity > 0.95 with existing chunk
    │
    ▼
Generate embeddings
  - OpenAI text-embedding-3-small
  - One API call per chunk
  - Batch where possible
    │
    ▼
Store in pgvector
  - embeddings table
  - Columns: id, user_id, message_id, chunk_text, vector, created_at, retrieval_count
    │
    ▼
Index updated
  - ivfflat index on vector column
  - WHERE user_id filters applied at query time
```

---

## Search Pipeline

```
User query
    │
    ▼
Generate query embedding (OpenAI)
    │
    ▼
pgvector similarity search
  WHERE user_id = $userId
  ORDER BY vector <=> query_vector
  LIMIT 10
    │
    ▼
Filter by similarity threshold
  - Keep only results with cosine similarity >= 0.75
    │
    ▼
Deduplicate results
  - Remove chunks with >80% text overlap
    │
    ▼
Compress context
  - Trim to fit within 2000 token budget
  - Prioritise highest similarity scores
    │
    ▼
Increment retrieval_count for returned chunks
    │
    ▼
Return top 5 chunks + metadata
  - chunk_text, created_at, similarity_score, id
```

---

## AI Response Pipeline

```
User query + retrieved memory chunks
    │
    ▼
Build prompt:
  System: "You are the Cerebryx AI. Answer ONLY using
           the provided memory context. If the answer is not in
           the memories, say: I don't have that in your memories yet.
           Never invent information. Be concise."
  Context: [numbered list of retrieved memory chunks]
  User: [the original query]
    │
    ▼
Gemini API call (streaming)
  Model: gemini-3.1-flash-lite-preview
  Stream: generateContentStream
    │
    ▼
SSE stream to mobile client
  - Token by token as they arrive
  - Final event includes source citations
    │
    ▼
Mobile renders:
  - Streaming text in chat bubble
  - Collapsible sources section below response
```

---

## Scalability Notes (Post-MVP)

| Concern | Current approach | Scale solution |
|---------|-----------------|----------------|
| Embedding cost | Per-request | Batch API calls |
| Search speed | ivfflat | hnsw index at >100k rows |
| Backend load | Single Render instance | Horizontal scaling |
| DB connections | Supabase pooler | PgBouncer enabled |
| Push notifications | Expo push service | Direct APNs/FCM |
