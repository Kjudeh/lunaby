-- Migration 004: badges
-- Records earned badges per child. Badge keys are app-defined constants
-- (e.g. 'first_story', 'night_owl', 'streak_7').
-- RLS is scoped through child ownership.

CREATE TABLE badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id UUID NOT NULL REFERENCES child_profiles(id) ON DELETE CASCADE,
  badge_key TEXT NOT NULL,             -- e.g. 'first_story', 'night_owl', 'streak_7'
  earned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (child_id, badge_key)
);

CREATE INDEX idx_badges_child_id ON badges(child_id);

ALTER TABLE badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "badges_parent_access"
  ON badges
  FOR ALL
  USING (child_id IN (
    SELECT id FROM child_profiles WHERE parent_id = auth.uid()
  ))
  WITH CHECK (child_id IN (
    SELECT id FROM child_profiles WHERE parent_id = auth.uid()
  ));

CREATE TRIGGER update_badges_updated_at
  BEFORE UPDATE ON badges
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
