-- Migration 003: story_progress
-- Tracks per-child playback position, completion, and play count for each story.
-- RLS is scoped through child ownership: a parent can only access progress records
-- for their own children (joined through child_profiles).

CREATE TABLE story_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id UUID NOT NULL REFERENCES child_profiles(id) ON DELETE CASCADE,
  story_id TEXT NOT NULL,              -- e.g. 'story_001' (matches CDN package ID from Sanity)
  language TEXT NOT NULL DEFAULT 'en',
  position_seconds NUMERIC(8,2) NOT NULL DEFAULT 0,
  duration_seconds NUMERIC(8,2),
  is_completed BOOLEAN NOT NULL DEFAULT false,
  play_count INTEGER NOT NULL DEFAULT 0,
  last_played_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (child_id, story_id, language)
);

CREATE INDEX idx_story_progress_child_id ON story_progress(child_id);
CREATE INDEX idx_story_progress_story_id ON story_progress(story_id);

ALTER TABLE story_progress ENABLE ROW LEVEL SECURITY;

-- Access scoped through child ownership (parent's JWT → their children's progress)
CREATE POLICY "story_progress_parent_access"
  ON story_progress
  FOR ALL
  USING (child_id IN (
    SELECT id FROM child_profiles WHERE parent_id = auth.uid()
  ))
  WITH CHECK (child_id IN (
    SELECT id FROM child_profiles WHERE parent_id = auth.uid()
  ));

CREATE TRIGGER update_story_progress_updated_at
  BEFORE UPDATE ON story_progress
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
