-- Migration 005: sleep_events
-- Immutable event log of child bedtime activity (story started, completed,
-- sleep timer fired, app closed). Used for parent sleep insights dashboard.
-- REPLICA IDENTITY FULL is required for Supabase Realtime to stream full row
-- diffs to the parent dashboard (Story 5.x).

CREATE TABLE sleep_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id UUID NOT NULL REFERENCES child_profiles(id) ON DELETE CASCADE,
  story_id TEXT,
  event_type TEXT NOT NULL,            -- 'story_started' | 'story_completed' | 'sleep_timer_fired' | 'app_closed'
  position_seconds NUMERIC(8,2),
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sleep_events_child_id ON sleep_events(child_id);
CREATE INDEX idx_sleep_events_occurred_at ON sleep_events(occurred_at);

ALTER TABLE sleep_events ENABLE ROW LEVEL SECURITY;

-- Required for Supabase Realtime to stream full row diffs to parent dashboard
ALTER TABLE sleep_events REPLICA IDENTITY FULL;

CREATE POLICY "sleep_events_parent_access"
  ON sleep_events
  FOR ALL
  USING (child_id IN (
    SELECT id FROM child_profiles WHERE parent_id = auth.uid()
  ))
  WITH CHECK (child_id IN (
    SELECT id FROM child_profiles WHERE parent_id = auth.uid()
  ));

CREATE TRIGGER update_sleep_events_updated_at
  BEFORE UPDATE ON sleep_events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
