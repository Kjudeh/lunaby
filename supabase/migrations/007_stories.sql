-- Migration 007: stories
-- Stores story metadata published via Sanity CMS.
-- Audio tracks and illustrations are referenced as JSONB.
-- RLS: service role full access; anon/authenticated can read published only.

CREATE TABLE IF NOT EXISTS stories (
  id              TEXT        PRIMARY KEY,
  title           TEXT        NOT NULL,
  mood            TEXT        NOT NULL
    CHECK (mood IN ('cozy_calm','magical_dreams','giggles','nature_animals','brave_kind','dreamy_sleepy')),
  age_band        TEXT        NOT NULL
    CHECK (age_band IN ('dreamer','explorer','adventurer')),
  duration_seconds INTEGER    NOT NULL,
  status          TEXT        NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','published')),
  cover_url       TEXT,
  audio_tracks    JSONB       NOT NULL DEFAULT '[]',
  illustrations   JSONB       NOT NULL DEFAULT '[]',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for app query patterns
CREATE INDEX IF NOT EXISTS idx_stories_mood_age_status ON stories (mood, age_band, status);
CREATE INDEX IF NOT EXISTS idx_stories_updated_at      ON stories (updated_at);

-- Auto-update updated_at on row changes
CREATE OR REPLACE FUNCTION update_stories_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS stories_updated_at ON stories;
CREATE TRIGGER stories_updated_at
  BEFORE UPDATE ON stories
  FOR EACH ROW EXECUTE FUNCTION update_stories_updated_at();

-- RLS
ALTER TABLE stories ENABLE ROW LEVEL SECURITY;

-- Service role: full access (used by webhook handler)
DROP POLICY IF EXISTS "service_role_all" ON stories;
CREATE POLICY "service_role_all" ON stories
  FOR ALL USING (auth.role() = 'service_role');

-- Authenticated and anon: read published stories only
DROP POLICY IF EXISTS "read_published" ON stories;
CREATE POLICY "read_published" ON stories
  FOR SELECT USING (status = 'published');
