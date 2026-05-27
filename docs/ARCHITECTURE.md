# System Architecture — Cerebryx

> See the full documentation in `/Cerebryx files/02_ARCHITECTURE.md`

## Overview

A mobile-first personal AI memory system. Users store notes, conversations, and documents. The app converts everything into vector embeddings, enabling semantic search. When a user asks a question, the system retrieves relevant memories and uses them as context for an AI response — grounded in the user's own data, not hallucinated.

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

## Component Map

- **Mobile:** React Native + Expo 52, React Navigation, Reanimated, Axios
- **Backend:** Node.js 20+, Express, JWT auth, Pino logging, SSE streaming
- **Database:** Supabase PostgreSQL + pgvector (ivfflat index)
- **AI:** OpenAI embeddings (1536 dims) + Gemini streaming chat
- **Hosting:** Render.com (backend) + Expo EAS Build (mobile)

## Security Model

Every request extracts `user_id` from JWT. ALL database queries filter by `user_id`. Users can only access their own data.
