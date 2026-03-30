-- Migration 011: language calendar and tonight override on child_profiles
ALTER TABLE child_profiles
  ADD COLUMN IF NOT EXISTS language_calendar jsonb DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS tonight_override text DEFAULT NULL;
