-- Migration: 002_spaced_repetition
-- Adds spaced repetition columns to the embeddings table.
-- Run in the Supabase SQL Editor (https://app.supabase.com → SQL Editor)

-- Add next_review_at: when this memory should next be surfaced
ALTER TABLE embeddings
  ADD COLUMN IF NOT EXISTS next_review_at TIMESTAMPTZ DEFAULT NOW();

-- Add review_interval: current interval in days (SM-2 style)
ALTER TABLE embeddings
  ADD COLUMN IF NOT EXISTS review_interval INTEGER DEFAULT 1;

-- Seed next_review_at for existing rows (stagger so not all due today)
UPDATE embeddings
SET next_review_at = created_at + INTERVAL '1 day'
WHERE next_review_at IS NULL OR next_review_at = created_at;

-- Index for efficient daily-brief queries (all memories due today for a user)
CREATE INDEX IF NOT EXISTS idx_embeddings_review
  ON embeddings (user_id, next_review_at ASC);

-- Verify columns added
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'embeddings'
  AND column_name IN ('next_review_at', 'review_interval');
