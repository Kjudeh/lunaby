-- Migration 001: parent_accounts
-- Stores parent/guardian account data linked to Supabase Auth users.
-- RLS ensures each parent can only access their own row.

CREATE TABLE parent_accounts (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT,
  subscription_tier TEXT NOT NULL DEFAULT 'free', -- 'free' | 'premium'
  subscription_expires_at TIMESTAMPTZ,
  locale TEXT NOT NULL DEFAULT 'en',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE parent_accounts ENABLE ROW LEVEL SECURITY;

-- Parent can only read/update their own row
CREATE POLICY "parent_accounts_self_access"
  ON parent_accounts
  FOR ALL
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Auto-update updated_at on any row change
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_parent_accounts_updated_at
  BEFORE UPDATE ON parent_accounts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
