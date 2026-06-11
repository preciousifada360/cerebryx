-- Migration: 003_memory_tags
-- Adds tags array column to embeddings table for memory organisation.
-- Run in the Supabase SQL Editor (https://app.supabase.com → SQL Editor)

-- Add tags column as a text array (e.g. ['work', 'ideas', 'health'])
ALTER TABLE embeddings
  ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';

-- Index for tag-based filtering (GIN index supports array contains operator)
CREATE INDEX IF NOT EXISTS idx_embeddings_tags
  ON embeddings USING GIN (tags);

-- Verify
SELECT column_name, data_type FROM information_schema.columns
WHERE table_name = 'embeddings' AND column_name = 'tags';
