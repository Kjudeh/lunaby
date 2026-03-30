/**
 * NotificationPreferencesService — read/write notification preferences.
 *
 * Supabase-primary; MMKV cache for synchronous hot-path reads (isEnabled).
 * marketing is OFF by default — explicit COPPA best practice.
 */
import { supabase } from "@/lib/supabase";
import { mmkv } from "@/lib/storage";

// ── Types ─────────────────────────────────────────────────────────────────────

export type NotificationPrefKey =
  | "bedtime_reminders"
  | "badge_achievements"
  | "new_content_alerts"
  | "weekly_report"
  | "marketing";

export interface NotificationPrefs {
  bedtime_reminders: boolean;
  badge_achievements: boolean;
  new_content_alerts: boolean;
  weekly_report: boolean;
  marketing: boolean;
}

export const DEFAULT_PREFS: NotificationPrefs = {
  bedtime_reminders: true,
  badge_achievements: true,
  new_content_alerts: true,
  weekly_report: true,
  marketing: false, // explicitly OFF — COPPA trust practice
};

// ── MMKV helpers ──────────────────────────────────────────────────────────────

const cacheKey = (parentId: string) => `notif_prefs_${parentId}`;

function writeCache(parentId: string, prefs: NotificationPrefs): void {
  mmkv.set(cacheKey(parentId), JSON.stringify(prefs));
}

function readCache(parentId: string): NotificationPrefs | null {
  const raw = mmkv.getString(cacheKey(parentId));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as NotificationPrefs;
  } catch {
    return null;
  }
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Fetch notification preferences from Supabase and cache in MMKV.
 * Falls back to defaults if no row exists.
 */
export async function getPreferences(
  parentId: string,
): Promise<NotificationPrefs> {
  const { data, error } = await supabase
    .from("notification_preferences")
    .select(
      "bedtime_reminders, badge_achievements, new_content_alerts, weekly_report, marketing",
    )
    .eq("parent_id", parentId)
    .single();

  if (error || !data) {
    // No row — insert defaults and return them
    const defaults = { ...DEFAULT_PREFS };
    supabase
      .from("notification_preferences")
      .insert({
        parent_id: parentId,
        ...defaults,
      })
      .then()
      .catch(() => {});
    writeCache(parentId, defaults);
    return defaults;
  }

  const prefs: NotificationPrefs = {
    bedtime_reminders: data.bedtime_reminders ?? DEFAULT_PREFS.bedtime_reminders,
    badge_achievements: data.badge_achievements ?? DEFAULT_PREFS.badge_achievements,
    new_content_alerts: data.new_content_alerts ?? DEFAULT_PREFS.new_content_alerts,
    weekly_report: data.weekly_report ?? DEFAULT_PREFS.weekly_report,
    marketing: data.marketing ?? false, // always default marketing to false
  };

  writeCache(parentId, prefs);
  return prefs;
}

/**
 * Update a single preference. Updates MMKV synchronously; upserts to Supabase.
 */
export async function updatePreference(
  parentId: string,
  key: NotificationPrefKey,
  value: boolean,
): Promise<void> {
  // Synchronous MMKV update (optimistic)
  const cached = readCache(parentId) ?? { ...DEFAULT_PREFS };
  const updated = { ...cached, [key]: value };
  writeCache(parentId, updated);

  // Supabase upsert
  // P-4: Include all DEFAULT_PREFS columns so a first-insert doesn't leave
  // other preference columns as NULL (overriding DB defaults for server-side queries).
  const { error } = await supabase
    .from("notification_preferences")
    .upsert({
      ...DEFAULT_PREFS,
      parent_id: parentId,
      [key]: value,
      updated_at: new Date().toISOString(),
    });

  if (error) {
    // Rollback MMKV cache
    writeCache(parentId, cached);
    throw new Error(`Failed to save preference: ${error.message}`);
  }
}

/**
 * Synchronous MMKV read — safe for hot paths (post-session badge checks).
 * Returns true if preference not yet loaded (fail-open).
 */
export function isEnabled(parentId: string, key: NotificationPrefKey): boolean {
  const cached = readCache(parentId);
  if (!cached) return true; // default allow if not yet loaded
  return cached[key] ?? true;
}
