-- Migration 008: stories download state columns
-- Adds client-side download tracking columns to the stories table.
-- download_state tracks whether a story package is on-device.
-- downloaded_at records when a successful download completed.

ALTER TABLE stories
  ADD COLUMN IF NOT EXISTS download_state TEXT NOT NULL DEFAULT 'idle'
    CHECK (download_state IN ('idle','downloading','downloaded','error')),
  ADD COLUMN IF NOT EXISTS downloaded_at TIMESTAMPTZ;
