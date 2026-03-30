-- Migration 010: UTC bedtime storage for timezone-aware scheduling.
-- bedtime_utc stores HH:MM:SS in UTC (e.g. '01:30:00').
-- bedtime_timezone stores the IANA timezone used when the bedtime was saved.

ALTER TABLE child_profiles ADD COLUMN bedtime_utc TEXT;
ALTER TABLE child_profiles ADD COLUMN bedtime_timezone TEXT;
