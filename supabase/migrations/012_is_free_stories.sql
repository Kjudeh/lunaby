-- Migration 012: add is_free flag to stories
ALTER TABLE stories ADD COLUMN IF NOT EXISTS is_free boolean NOT NULL DEFAULT false;

-- Mark at least 10 stories as free (placeholder IDs — replace with real story UUIDs)
-- UPDATE stories SET is_free = true WHERE id IN (
--   'story-001', 'story-002', 'story-003', 'story-004', 'story-005',
--   'story-006', 'story-007', 'story-008', 'story-009', 'story-010'
-- );
