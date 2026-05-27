# Database Schema — Cerebryx

> Run each block in the Supabase SQL Editor in order. Do not skip steps.

---

## Step 0 — Enable pgvector

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

**Verify it worked:**
```sql
SELECT * FROM pg_extension WHERE extname = 'vector';
```
You should see one row. If you see zero rows, stop and fix this before continuing.

---

## Step 1 — Users Table

```sql
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  push_token    TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for fast email lookup during login
CREATE INDEX idx_users_email ON users(email);
```

---

## Step 2 — Sessions Table

```sql
CREATE TABLE sessions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_token TEXT UNIQUE NOT NULL,
  expires_at    TIMESTAMPTZ NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_refresh_token ON sessions(refresh_token);
```

---

## Step 3 — Messages Table

```sql
CREATE TABLE messages (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role       TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content    TEXT NOT NULL,
  sources    JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Fast retrieval of a user's chat history
CREATE INDEX idx_messages_user_id_created ON messages(user_id, created_at DESC);
```

---

## Step 4 — Embeddings Table (Core Memory Store)

```sql
CREATE TABLE embeddings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message_id      UUID REFERENCES messages(id) ON DELETE SET NULL,
  chunk_text      TEXT NOT NULL,
  chunk_hash      TEXT NOT NULL,
  vector          vector(1536) NOT NULL,
  retrieval_count INTEGER NOT NULL DEFAULT 0,
  source_label    TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enforce no duplicate chunks per user
CREATE UNIQUE INDEX idx_embeddings_user_chunk_hash ON embeddings(user_id, chunk_hash);

-- Fast user-scoped vector search (ivfflat for cosine distance)
-- NOTE: Create this index AFTER you have at least 100 rows for best results.
-- For initial development, the plain index below is fine.
CREATE INDEX idx_embeddings_user_id ON embeddings(user_id);
```

---

## Step 5 — Vector Search Index (Run After You Have Data)

> Run this after Day 6 once you have test data inserted. Do not run on empty table.

```sql
-- ivfflat index for approximate nearest-neighbour search
-- lists = sqrt(number of rows), tune as data grows
CREATE INDEX idx_embeddings_vector ON embeddings
USING ivfflat (vector vector_cosine_ops)
WITH (lists = 100);
```

---

## Step 6 — Semantic Search Function

```sql
CREATE OR REPLACE FUNCTION search_memories(
  p_user_id       UUID,
  p_query_vector  vector(1536),
  p_limit         INTEGER DEFAULT 10,
  p_min_similarity FLOAT DEFAULT 0.75
)
RETURNS TABLE (
  id              UUID,
  chunk_text      TEXT,
  similarity      FLOAT,
  created_at      TIMESTAMPTZ,
  retrieval_count INTEGER
)
LANGUAGE sql STABLE
AS $$
  SELECT
    e.id,
    e.chunk_text,
    1 - (e.vector <=> p_query_vector) AS similarity,
    e.created_at,
    e.retrieval_count
  FROM embeddings e
  WHERE e.user_id = p_user_id
    AND 1 - (e.vector <=> p_query_vector) >= p_min_similarity
  ORDER BY e.vector <=> p_query_vector
  LIMIT p_limit;
$$;
```

---

## Step 7 — Increment Retrieval Count Function

```sql
CREATE OR REPLACE FUNCTION increment_retrieval_count(p_ids UUID[])
RETURNS VOID
LANGUAGE sql
AS $$
  UPDATE embeddings
  SET retrieval_count = retrieval_count + 1
  WHERE id = ANY(p_ids);
$$;
```

---

## Step 8 — Updated At Trigger

```sql
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

---

## Verification Queries

Run these after completing all steps to confirm everything is set up:

```sql
-- Should return 4 tables
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

-- Should return the search_memories and increment_retrieval_count functions
SELECT routine_name FROM information_schema.routines
WHERE routine_schema = 'public';

-- Should show vector(1536) column type
SELECT column_name, data_type, udt_name
FROM information_schema.columns
WHERE table_name = 'embeddings';

-- Should return the pgvector extension
SELECT extname, extversion FROM pg_extension WHERE extname = 'vector';
```

---

## Table Relationship Summary

```
users
  │
  ├── sessions (user_id FK, CASCADE DELETE)
  │
  ├── messages (user_id FK, CASCADE DELETE)
  │     │
  │     └── embeddings (message_id FK, SET NULL on delete)
  │
  └── embeddings (user_id FK, CASCADE DELETE)
```

**Cascade DELETE** means: deleting a user automatically deletes all their sessions, messages, and embeddings. This powers the "delete account" feature cleanly.

---

## Important Rules

1. **Every query that touches `embeddings` must include `WHERE user_id = $userId`** — without this, users can access each other's memories.
2. **Never change the vector dimension from 1536** — doing so requires dropping and recreating the entire embeddings table.
3. **The `chunk_hash` unique constraint** prevents storing duplicate content for the same user. Compute it as `SHA256(user_id + chunk_text)` in your backend.
