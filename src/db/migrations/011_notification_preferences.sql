-- Migration 011: Notification preferences per parent account.
-- marketing defaults to false (COPPA best practice / user trust).

CREATE TABLE IF NOT EXISTS notification_preferences (
  parent_id          UUID PRIMARY KEY REFERENCES parent_accounts(id) ON DELETE CASCADE,
  bedtime_reminders  BOOLEAN NOT NULL DEFAULT true,
  badge_achievements BOOLEAN NOT NULL DEFAULT true,
  new_content_alerts BOOLEAN NOT NULL DEFAULT true,
  weekly_report      BOOLEAN NOT NULL DEFAULT true,
  marketing          BOOLEAN NOT NULL DEFAULT false,
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS: each parent can only read/update their own row
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "parent read own prefs"
  ON notification_preferences FOR SELECT
  USING (auth.uid() = parent_id);

CREATE POLICY "parent update own prefs"
  ON notification_preferences FOR UPDATE
  USING (auth.uid() = parent_id)
  WITH CHECK (auth.uid() = parent_id);

CREATE POLICY "parent insert own prefs"
  ON notification_preferences FOR INSERT
  WITH CHECK (auth.uid() = parent_id);

-- Auto-insert default row when a parent account is created
CREATE OR REPLACE FUNCTION create_default_notification_preferences()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO notification_preferences (
    parent_id, bedtime_reminders, badge_achievements,
    new_content_alerts, weekly_report, marketing
  ) VALUES (
    NEW.id, true, true, true, true, false
  ) ON CONFLICT (parent_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_parent_account_created
  AFTER INSERT ON parent_accounts
  FOR EACH ROW EXECUTE FUNCTION create_default_notification_preferences();
