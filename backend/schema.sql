-- ============================================================
-- CEREBRYX DATABASE SCHEMA
-- Run this entire file in Supabase SQL Editor in ONE go.
-- ============================================================

-- Step 0: Enable pgvector
CREATE EXTENSION IF NOT EXISTS vector;

-- Step 1: Users table
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  push_token    TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_users_email ON users(email);

-- Step 2: Sessions table
CREATE TABLE sessions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_token TEXT UNIQUE NOT NULL,
  expires_at    TIMESTAMPTZ NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_refresh_token ON sessions(refresh_token);

-- Step 3: Messages table
CREATE TABLE messages (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role       TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content    TEXT NOT NULL,
  sources    JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_messages_user_id_created ON messages(user_id, created_at DESC);

-- Step 4: Embeddings table (core memory store)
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

CREATE UNIQUE INDEX idx_embeddings_user_chunk_hash ON embeddings(user_id, chunk_hash);
CREATE INDEX idx_embeddings_user_id ON embeddings(user_id);
CREATE INDEX idx_embeddings_user_source ON embeddings(user_id, source_label);
CREATE INDEX idx_embeddings_user_created ON embeddings(user_id, created_at DESC);

-- Step 5: Semantic search function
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
  retrieval_count INTEGER,
  source_label    TEXT
)
LANGUAGE sql STABLE
AS $$
  SELECT
    e.id,
    e.chunk_text,
    1 - (e.vector <=> p_query_vector) AS similarity,
    e.created_at,
    e.retrieval_count,
    e.source_label
  FROM embeddings e
  WHERE e.user_id = p_user_id
    AND 1 - (e.vector <=> p_query_vector) >= p_min_similarity
  ORDER BY e.vector <=> p_query_vector
  LIMIT p_limit;
$$;

-- Step 6: Retrieval count incrementer
CREATE OR REPLACE FUNCTION increment_retrieval_count(p_ids UUID[])
RETURNS VOID
LANGUAGE sql
AS $$
  UPDATE embeddings
  SET retrieval_count = retrieval_count + 1
  WHERE id = ANY(p_ids);
$$;

-- Step 7: Updated-at trigger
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

-- ============================================================
-- VERIFICATION (check output after running above)
-- ============================================================

SELECT '=== TABLES ===' AS check;
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public' ORDER BY table_name;

SELECT '=== FUNCTIONS ===' AS check;
SELECT routine_name FROM information_schema.routines
WHERE routine_schema = 'public';

SELECT '=== VECTOR COLUMN ===' AS check;
SELECT column_name, udt_name
FROM information_schema.columns
WHERE table_name = 'embeddings' AND column_name = 'vector';

SELECT '=== PGVECTOR ===' AS check;
SELECT extname, extversion FROM pg_extension WHERE extname = 'vector';
