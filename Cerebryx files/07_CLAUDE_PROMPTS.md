# Claude Prompts — Cerebryx

> Use these when the daily plan says **CLAUDE**. Paste each prompt exactly as written.
> Claude is used for thinking, designing, and auditing — never for generating code.

---

## CLAUDE-01 — System Architecture (Day 1)

```
Design a production-grade architecture for a mobile cerebryx AI app.

Stack:
- Frontend: React Native + Expo (managed workflow)
- Backend: Node.js + Express
- Database: Supabase (PostgreSQL + pgvector)
- Embeddings: OpenAI text-embedding-3-small (1536 dimensions — fixed, cannot change)
- AI responses: Gemini API (model: gemini-3.1-flash-lite-preview)
- Hosting: Render.com (backend), Expo EAS (mobile)

The app must:
- Store user conversations and notes as vector embeddings
- Support semantic search using pgvector similarity queries
- Return AI answers grounded in the user's own stored memories
- Stream AI responses token by token via Server-Sent Events
- Include citations showing which memories were used in each answer
- Scope ALL data strictly by user_id — no cross-user data access ever

Give me:
1. A text-form system architecture diagram showing all components and data flows
2. A complete list of all API endpoints with HTTP method, path, auth required (yes/no), and purpose
3. The data flow for a user sending a chat message end to end
4. The data flow for a user uploading a note end to end
5. Key scalability considerations for when the user base grows

Format this as a structured document I can save as ARCHITECTURE.md.
```

---

## CLAUDE-02 — Database Schema Design (Day 2)

```
Design a PostgreSQL schema for a cerebryx AI memory app using Supabase + pgvector.

Requirements:
- Tables: users, sessions, messages, embeddings
- Embeddings must use vector(1536) — for OpenAI text-embedding-3-small, dimension is fixed
- Every single query on the embeddings table must be filterable by user_id — design to enforce this
- The embeddings table needs a retrieval_count column (integer, default 0) that increments each time a chunk is returned in search results — this powers the memory timeline feature
- The embeddings table needs a chunk_hash column for deduplication (SHA256 of user_id + chunk_text)
- Deleting a user must cascade and delete all their sessions, messages, and embeddings automatically
- Include a source_label column in embeddings for labelling the origin of a memory (e.g. "voice note", "uploaded note", "chat")

Give me:
1. The complete SQL for all tables (ready to run in Supabase SQL Editor)
2. All indexes — including the ivfflat vector index for cosine distance search
3. A SQL function called search_memories(user_id, query_vector, limit, min_similarity) that returns ranked results filtered by user
4. A SQL function called increment_retrieval_count(ids[]) that batch-increments the counter
5. An explanation of why each design decision was made

This should be production-ready SQL I can run directly.
```

---

## CLAUDE-03 — Authentication System Design (Day 3)

```
Design a JWT authentication system for a Node.js Express app connected to Supabase.

Requirements:
- User registration with email + password
- Secure password storage using bcrypt
- JWT access tokens (short-lived: 15 minutes)
- JWT refresh tokens (longer-lived: 7 days, stored in Supabase sessions table)
- Auth middleware that extracts user_id from validated JWT for use in all protected routes
- Secure token storage on the React Native mobile client

Answer these specific questions:
1. How many bcrypt rounds should I use for password hashing, and why?
2. Why is expo-secure-store safer than AsyncStorage for token storage on mobile?
3. What should I return when the access token expires — error code, message?
4. How should I handle the refresh token rotation (invalidate old, issue new)?
5. What are the top 3 security risks in this auth system and how do I mitigate them?

Give me the complete flow diagram for: registration, login, authenticated request, and token refresh.
```

---

## CLAUDE-04 — Chunking Strategy for Embeddings (Day 6)

```
Design a text chunking strategy for a personal AI memory system using OpenAI text-embedding-3-small.

User inputs will range from:
- Single sentence notes ("Call Sarah tomorrow")
- Paragraphs of thoughts
- Long documents (meeting transcripts, pasted articles — up to 10,000 words)
- Messy copy-paste from WhatsApp, emails, browser tabs
- Voice transcriptions (often fragmented, with filler words)

I need a concrete chunking strategy. Answer:
1. What chunk size (in tokens) should I target, and why?
2. How much overlap between chunks, and why?
3. How do I handle inputs shorter than the minimum chunk size?
4. How do I handle very long documents — sliding window, recursive splitting, or something else?
5. Should I split on sentence boundaries, paragraph boundaries, or token count?
6. For voice transcriptions specifically, should I handle them differently?

Give me:
- Exact parameters (chunk size: X tokens, overlap: Y tokens, minimum: Z characters)
- The decision logic as pseudocode I can give to Gemini to implement
- Any pre-processing steps before chunking (cleaning, normalisation)

Be specific. I will paste your exact recommendations into a code generation prompt.
```

---

## CLAUDE-05 — AI Prompt Refinement (Day 8)

```
I have built an AI memory assistant that retrieves relevant memories using vector search,
then passes them to Gemini as context to answer user questions.

Here is my current prompt template:

[PASTE THE PROMPT TEMPLATE GEMINI GENERATED IN GEMINI-12 HERE]

Improve this prompt to:
1. Eliminate hallucination — the AI must ONLY use information from the provided memories,
   never supplement from its own training data
2. Handle uncertainty clearly — distinguish between "I don't have that memory"
   vs "I'm not sure based on what I have"
3. Handle partially relevant memories — when retrieved chunks are tangentially related
   but not a direct answer
4. Keep responses concise — no padding, no restating the question, no filler phrases
5. Preserve a warm, personal tone — this is a personal assistant, not a search engine

Also tell me:
- Should I include the similarity scores in the context provided to Gemini?
- Should I include the dates of the memories?
- What is the optimal way to format the context block to help Gemini understand it?

Return only the improved prompt template, ready to drop into my code.
```

---

## CLAUDE-06 — Ingestion Pipeline Design (Day 10)

```
Design a text cleaning and ingestion pipeline for a personal AI memory system.

Users will paste raw, messy real-world text including:
- WhatsApp conversation exports (with timestamps, names, emojis)
- Meeting notes (bullet points, incomplete sentences, acronyms)
- Browser tab copy-paste (includes nav text, ads, unrelated content)
- Email threads (quoted replies, signatures, disclaimers)
- Voice transcriptions (filler words: um, uh, like; run-on sentences)
- Personal journal entries (stream of consciousness, no structure)

I need a production-ready cleaning pipeline. Tell me:
1. What should I strip before chunking? (Give me a specific list)
2. What should I preserve? (Some "noise" carries meaning)
3. How do I detect and handle duplicate content?
   - Exact duplicates (same text submitted twice)
   - Near-duplicates (same content, slightly different formatting)
4. Should I extract metadata (dates mentioned, names mentioned) and store separately?
5. How should I handle multi-language inputs?

Give me:
- A step-by-step cleaning pipeline with exact operations in order
- The duplicate detection strategy with threshold values
- Any content I should reject entirely (too short, too noisy to be useful)

Be concrete — I will paste your pipeline into a code generation prompt.
```

---

## CLAUDE-07 — Retrieval Quality Improvements (Day 11)

```
My vector memory search currently works as follows:
- Generate embedding for user query using OpenAI text-embedding-3-small
- Run pgvector cosine similarity search filtered by user_id
- Filter results below 0.75 similarity threshold
- Return top 5 results
- Increment retrieval_count for returned chunks

I want to improve retrieval quality. Evaluate these options and tell me:

Options:
A) Reranking — fetch top 10, then rerank with a cross-encoder or keyword match
B) Context compression — trim retrieved chunks to fit token budget, prioritise highest similarity
C) Query expansion — generate 2-3 alternative phrasings of the query, search all, merge results
D) Hybrid search — combine vector search with full-text keyword search (Postgres tsvector)
E) Parent-child chunking — store small chunks for search, retrieve larger parent context for answer

For each option:
1. How much does it improve retrieval quality? (Low/Medium/High)
2. How complex is it to implement? (Easy/Medium/Hard)
3. Does it require additional API calls or cost?

Then recommend the top 2-3 improvements for an MVP that balance quality vs implementation effort.
Give me the implementation logic for your top recommendations as pseudocode.
```

---

## CLAUDE-08 — Production System Audit (Day 13)

```
Audit this cerebryx AI app for production risks before deployment.

Architecture summary:
- React Native + Expo mobile app
- Node.js + Express backend on Render.com
- Supabase PostgreSQL + pgvector for memory storage
- OpenAI text-embedding-3-small for embeddings
- Gemini API (gemini-3.1-flash-lite-preview) for AI responses
- JWT auth with bcrypt passwords
- express-rate-limit on /chat endpoint (20 req/min)
- Streaming via Server-Sent Events
- Push notifications via Expo

[PASTE YOUR CURRENT ARCHITECTURE.MD CONTENTS HERE]

Audit these specific areas:

1. API Security
   - Are there any endpoints that could be called without authentication?
   - SQL injection risks in any queries?
   - Missing input validation or sanitisation?

2. Database
   - Missing indexes that will cause slow queries at scale?
   - Any query that could accidentally return another user's data?
   - What happens if the pgvector index needs rebuilding?

3. Race Conditions
   - What happens if two embedding requests arrive simultaneously for the same user?
   - What happens if a user uploads a file while a search is in progress?

4. External API Failures
   - What happens when Gemini API returns an error or times out?
   - What happens when OpenAI embeddings API is down?
   - How should the app behave if Supabase is temporarily unreachable?

5. Mobile
   - What if the SSE connection drops mid-stream?
   - What if the user closes the app while uploading?

List all issues found, rated: CRITICAL / HIGH / MEDIUM / LOW.
For each issue, give the specific fix.
```

---

## CLAUDE-09 — App Icon Design Concept (Day 14)

```
Design an app icon concept for a Cerebryx called "Cerebryx."

The app helps users store notes, conversations, and thoughts, then retrieve them using
natural language questions answered by AI. Think of it as a personal memory companion.

Target audience: knowledge workers, students, entrepreneurs — people who think a lot
and want to capture and access their thoughts more effectively.

The icon should feel: intelligent, personal, calm, slightly premium.
It should NOT feel: corporate, generic tech, aggressive, playful/childish.

Suggest 3 distinct visual directions. For each one give me:
1. The core visual metaphor and what it communicates
2. Primary color (specific hex code)
3. Secondary/accent color (specific hex code)
4. The shape composition (what's in the icon, how it's arranged)
5. Background treatment (solid, gradient, dark, light)
6. Why this works specifically for a memory/AI app

The icon must work at both:
- 1024x1024 pixels (app store listing)
- 44x44 pixels (home screen, small — no fine detail can survive this size)

After the 3 concepts, tell me which one you recommend and why.
I will use this description to create the final PNG in Canva or Recraft.ai.
```
