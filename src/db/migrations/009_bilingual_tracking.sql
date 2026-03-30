-- Migration 009: Bilingual tracking columns on child_profiles
-- Adds bilingual nights counter and streak for Globe Trotter badge evaluation.

ALTER TABLE child_profiles ADD COLUMN bilingual_nights_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE child_profiles ADD COLUMN bilingual_streak INTEGER NOT NULL DEFAULT 0;
ALTER TABLE child_profiles ADD COLUMN last_bilingual_date TEXT;

-- Migration 009: language column on story_progress for World Dreamer / Explorer queries
ALTER TABLE story_progress ADD COLUMN language TEXT;
