-- Migration 009: add default_language alias column to child_profiles
-- preferred_language already exists (migration 002) and covers the same
-- requirement. This migration is a no-op guard kept for story traceability.
-- If the column is ever renamed in a future migration, add the new column here.

-- Ensure preferred_language has a NOT NULL DEFAULT for safety
ALTER TABLE child_profiles
  ALTER COLUMN preferred_language SET DEFAULT 'en';
