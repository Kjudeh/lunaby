-- Migration 007: Add streak tracking columns to child_profiles
-- Applied via try/catch ALTER TABLE in StreakTracker.ts (SQLite does not support IF NOT EXISTS on column additions)

ALTER TABLE child_profiles ADD COLUMN current_streak INTEGER DEFAULT 0;
ALTER TABLE child_profiles ADD COLUMN best_streak INTEGER DEFAULT 0;
ALTER TABLE child_profiles ADD COLUMN last_streak_date TEXT;
