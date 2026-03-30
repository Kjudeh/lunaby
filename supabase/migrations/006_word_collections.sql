-- Migration 006: word_collections
-- Stores words that a child has "collected" while listening to stories.
-- Used for the word collection feature (Story 4.x).
-- RLS is scoped through child ownership.

CREATE TABLE word_collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id UUID NOT NULL REFERENCES child_profiles(id) ON DELETE CASCADE,
  story_id TEXT NOT NULL,
  word TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  collected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (child_id, story_id, word, language)
);

CREATE INDEX idx_word_collections_child_id ON word_collections(child_id);

ALTER TABLE word_collections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "word_collections_parent_access"
  ON word_collections
  FOR ALL
  USING (child_id IN (
    SELECT id FROM child_profiles WHERE parent_id = auth.uid()
  ))
  WITH CHECK (child_id IN (
    SELECT id FROM child_profiles WHERE parent_id = auth.uid()
  ));

CREATE TRIGGER update_word_collections_updated_at
  BEFORE UPDATE ON word_collections
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
