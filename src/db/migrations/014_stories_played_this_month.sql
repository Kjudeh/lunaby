-- Migration 014: track stories played this month per child profile
ALTER TABLE child_profiles ADD COLUMN IF NOT EXISTS stories_played_this_month INTEGER NOT NULL DEFAULT 0;
ALTER TABLE child_profiles ADD COLUMN IF NOT EXISTS stories_played_month_key TEXT; -- format: 'YYYY-MM'
