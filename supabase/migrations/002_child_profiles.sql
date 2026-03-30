-- Migration 002: child_profiles
-- Stores encrypted child profile data. Child names are AES-256 encrypted on
-- the client (via expo-crypto) before storage — the DB never sees plaintext names.
-- RLS enforces that only the owning parent can access child profiles.

CREATE TABLE child_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID NOT NULL REFERENCES parent_accounts(id) ON DELETE CASCADE,
  name_encrypted TEXT NOT NULL,               -- AES-256 encrypted via expo-crypto on client
  age_band TEXT NOT NULL,                     -- 'dreamer' | 'explorer' | 'adventurer'
  avatar_animal TEXT NOT NULL,                -- e.g. 'fox', 'owl', 'bear'
  companion_name_encrypted TEXT,              -- encrypted companion name (optional)
  preferred_language TEXT NOT NULL DEFAULT 'en',
  bedtime_hour INTEGER,                       -- 18–22 (6pm–10pm)
  bedtime_minute INTEGER DEFAULT 0,           -- 0 or 30
  playback_speed NUMERIC(3,2) NOT NULL DEFAULT 1.0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_child_profiles_parent_id ON child_profiles(parent_id);

ALTER TABLE child_profiles ENABLE ROW LEVEL SECURITY;

-- Four separate policies (SELECT/INSERT/UPDATE/DELETE) for clarity and auditability
CREATE POLICY "child_profiles_parent_select"
  ON child_profiles FOR SELECT
  USING (parent_id = auth.uid());

CREATE POLICY "child_profiles_parent_insert"
  ON child_profiles FOR INSERT
  WITH CHECK (parent_id = auth.uid());

CREATE POLICY "child_profiles_parent_update"
  ON child_profiles FOR UPDATE
  USING (parent_id = auth.uid())
  WITH CHECK (parent_id = auth.uid());

CREATE POLICY "child_profiles_parent_delete"
  ON child_profiles FOR DELETE
  USING (parent_id = auth.uid());

CREATE TRIGGER update_child_profiles_updated_at
  BEFORE UPDATE ON child_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
