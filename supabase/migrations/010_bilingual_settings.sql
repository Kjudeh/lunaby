-- Migration 010: bilingual story mode settings on child_profiles
ALTER TABLE child_profiles
  ADD COLUMN IF NOT EXISTS bilingual_mode_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS bilingual_ratio text NOT NULL DEFAULT '50/50';

-- Constraint: only valid ratios allowed
ALTER TABLE child_profiles
  ADD CONSTRAINT chk_bilingual_ratio
    CHECK (bilingual_ratio IN ('50/50', '70/30', '90/10'));
