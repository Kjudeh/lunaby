-- Local SQLite migration 013: extend word_collections with translation + illustration
-- The Supabase table (006_word_collections.sql) already exists.
-- This migration adds the additional columns needed for Story 9.5 offline-first display.

CREATE TABLE IF NOT EXISTS word_collections (
  id           TEXT PRIMARY KEY,
  child_id     TEXT NOT NULL REFERENCES child_profiles(id) ON DELETE CASCADE,
  story_id     TEXT NOT NULL,
  word         TEXT NOT NULL,
  language     TEXT NOT NULL DEFAULT 'en',
  translation  TEXT NOT NULL DEFAULT '',
  illustration_url TEXT,
  synced_at    TEXT,  -- NULL = needs Supabase sync
  collected_at TEXT NOT NULL,
  created_at   TEXT NOT NULL,
  UNIQUE (child_id, word, language)
);

CREATE INDEX IF NOT EXISTS idx_word_collections_child_id ON word_collections (child_id);
CREATE INDEX IF NOT EXISTS idx_word_collections_synced ON word_collections (child_id, synced_at);
