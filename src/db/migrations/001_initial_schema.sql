-- Lunaby local SQLite schema
-- All PII fields (child_name, companion_name) are stored AES-256-GCM encrypted

CREATE TABLE IF NOT EXISTS child_profiles (
  id               TEXT PRIMARY KEY,
  parent_id        TEXT NOT NULL,
  child_name       TEXT NOT NULL,         -- AES-256-GCM encrypted
  companion_name   TEXT NOT NULL,         -- AES-256-GCM encrypted
  avatar_animal    TEXT NOT NULL,
  age_band         TEXT NOT NULL,         -- 'dreamer' | 'explorer' | 'adventurer'
  language         TEXT NOT NULL DEFAULT 'en',
  bedtime          TEXT NOT NULL DEFAULT '20:00',
  sync_pending     INTEGER NOT NULL DEFAULT 1, -- 1 = needs sync, 0 = synced
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_child_profiles_parent_id ON child_profiles (parent_id);
CREATE INDEX IF NOT EXISTS idx_child_profiles_sync_pending ON child_profiles (sync_pending);
