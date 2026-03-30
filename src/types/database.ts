// Database row types — mirror the SQL schema in supabase/migrations/.
// These are the raw DB shapes (snake_case). Domain models in src/types/profile.ts etc.
// use camelCase and are derived from these via service layer transformations.

export interface ParentAccount {
  id: string; // UUID — matches auth.users(id)
  email: string;
  display_name: string | null;
  subscription_tier: "free" | "premium";
  subscription_expires_at: string | null; // ISO 8601 (TIMESTAMPTZ)
  locale: string;
  created_at: string; // ISO 8601
  updated_at: string; // ISO 8601
}

// Note: name_encrypted and companion_name_encrypted store AES-256 ciphertext.
// Decryption happens in ProfileService.ts (Story 2.2) — the DB never holds plaintext.
export interface ChildProfileRow {
  id: string; // UUID
  parent_id: string; // UUID → parent_accounts.id
  name_encrypted: string; // AES-256 encrypted via expo-crypto on client
  age_band: "dreamer" | "explorer" | "adventurer";
  avatar_animal: string; // e.g. 'fox', 'owl', 'bear'
  companion_name_encrypted: string | null;
  preferred_language: string;
  bedtime_hour: number | null; // 18–22
  bedtime_minute: number; // 0 or 30
  playback_speed: number; // 0.75 | 1.0 | 1.25
  is_active: boolean;
  created_at: string; // ISO 8601
  updated_at: string; // ISO 8601
}

export interface StoryProgressRow {
  id: string; // UUID
  child_id: string; // UUID → child_profiles.id
  story_id: string; // matches CDN package ID from Sanity, e.g. 'story_001'
  language: string;
  position_seconds: number;
  duration_seconds: number | null;
  is_completed: boolean;
  play_count: number;
  last_played_at: string | null; // ISO 8601
  completed_at: string | null; // ISO 8601
  created_at: string; // ISO 8601
  updated_at: string; // ISO 8601
}

export interface BadgeRow {
  id: string; // UUID
  child_id: string; // UUID → child_profiles.id
  badge_key: string; // e.g. 'first_story', 'night_owl', 'streak_7'
  earned_at: string; // ISO 8601
  created_at: string; // ISO 8601
  updated_at: string; // ISO 8601
}

export type SleepEventType =
  | "story_started"
  | "story_completed"
  | "sleep_timer_fired"
  | "app_closed";

export interface SleepEventRow {
  id: string; // UUID
  child_id: string; // UUID → child_profiles.id
  story_id: string | null;
  event_type: SleepEventType;
  position_seconds: number | null;
  occurred_at: string; // ISO 8601
  created_at: string; // ISO 8601
  updated_at: string; // ISO 8601
}

export interface WordCollectionRow {
  id: string; // UUID
  child_id: string; // UUID → child_profiles.id
  story_id: string;
  word: string;
  language: string;
  collected_at: string; // ISO 8601
  created_at: string; // ISO 8601
  updated_at: string; // ISO 8601
}
