-- Local SQLite: bilingual story mode settings
ALTER TABLE child_profiles ADD COLUMN IF NOT EXISTS bilingual_mode_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE child_profiles ADD COLUMN IF NOT EXISTS bilingual_ratio TEXT NOT NULL DEFAULT '50/50';
