/**
 * ChurnGuard — detects whether to show the re-engagement screen.
 *
 * All MMKV reads are synchronous; this module has no async paths.
 *
 * Episode model:
 *   - A "lapse" is >= 5 calendar days without opening the app.
 *   - The churn screen shows once per lapse (one "episode").
 *   - When the user returns within < 5 days, the episode flag resets
 *     so the next lapse starts fresh.
 */
import { mmkv } from "@/lib/storage";

const KEY_LAST_OPENED = "last_opened_at";
const KEY_EPISODE_SHOWN = "churn_episode_shown";

// ── Internal helpers ──────────────────────────────────────────────────────────

/**
 * Calendar-day difference using local midnight boundaries.
 * Equivalent to date-fns `differenceInCalendarDays(now, past)`.
 */
export function differenceInCalendarDays(now: Date, past: Date): number {
  const nowMidnight = new Date(
    now.getFullYear(), now.getMonth(), now.getDate(),
  ).getTime();
  const pastMidnight = new Date(
    past.getFullYear(), past.getMonth(), past.getDate(),
  ).getTime();
  return Math.floor((nowMidnight - pastMidnight) / (24 * 60 * 60 * 1000));
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Returns true when:
 *   - last_opened_at is present
 *   - gap is >= 5 calendar days
 *   - churn_episode_shown is NOT set
 */
export function shouldShowChurnScreen(now = new Date()): boolean {
  const lastOpenedAt = mmkv.getString(KEY_LAST_OPENED);
  if (!lastOpenedAt) return false; // first launch

  let lastDate: Date;
  try {
    lastDate = new Date(lastOpenedAt);
    if (isNaN(lastDate.getTime())) return false;
  } catch {
    return false;
  }

  const days = differenceInCalendarDays(now, lastDate);
  if (days < 5) return false;

  const episodeShown = mmkv.getString(KEY_EPISODE_SHOWN);
  if (episodeShown === "true") return false;

  return true;
}

/**
 * Call when the churn screen is dismissed — prevents showing again this episode.
 */
export function markChurnScreenShown(): void {
  mmkv.set(KEY_EPISODE_SHOWN, "true");
}

/**
 * Call when the user returns within < 5 days — resets the episode so the
 * next lapse triggers a fresh churn screen.
 */
export function resetChurnEpisode(): void {
  mmkv.delete(KEY_EPISODE_SHOWN);
}

/**
 * Record the current open timestamp. Must be called on every app open
 * AFTER the churn check has been evaluated.
 */
export function recordAppOpen(now = new Date()): void {
  mmkv.set(KEY_LAST_OPENED, now.toISOString());
}
