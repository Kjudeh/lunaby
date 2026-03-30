-- Migration 008: Badge tracking table
CREATE TABLE IF NOT EXISTS badges (
  id               TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  child_id         TEXT NOT NULL,
  badge_id         TEXT NOT NULL,
  badge_type       TEXT NOT NULL CHECK (badge_type IN ('dream', 'globe_trotter')),
  awarded_at       TEXT NOT NULL DEFAULT (datetime('now')),
  synced_to_supabase INTEGER NOT NULL DEFAULT 0,
  UNIQUE (child_id, badge_id)
);

CREATE INDEX IF NOT EXISTS idx_badges_child_id ON badges (child_id);
