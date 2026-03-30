/**
 * ChildProfileService — child profile mutations used outside of the parent store.
 * Currently exposes: updateBedtime (UTC conversion + persistence + scheduler trigger).
 */
import * as SQLite from "expo-sqlite";

import { supabase } from "@/lib/supabase";
import { scheduleBedtime } from "@/services/notifications/BedtimeScheduler";

// ── UTC conversion ────────────────────────────────────────────────────────────

/**
 * Convert local-time minutes-since-midnight to UTC { hour, minute }.
 * Creates a Date at today's local wall-clock time then reads UTC fields.
 */
export function localMinutesToUtc(minutes: number): { hour: number; minute: number } {
  const now = new Date();
  const d = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    Math.floor(minutes / 60),
    minutes % 60,
    0,
    0,
  );
  return { hour: d.getUTCHours(), minute: d.getUTCMinutes() };
}

/** Format { hour, minute } as "HH:MM:00" UTC string for storage. */
export function formatBedtimeUtc(hour: number, minute: number): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00`;
}

// ── Bedtime update ────────────────────────────────────────────────────────────

async function ensureBedtimeColumns(db: SQLite.SQLiteDatabase): Promise<void> {
  for (const stmt of [
    `ALTER TABLE child_profiles ADD COLUMN bedtime_utc TEXT`,
    `ALTER TABLE child_profiles ADD COLUMN bedtime_timezone TEXT`,
  ]) {
    try {
      await db.execAsync(stmt);
    } catch (e) {
      // P-6: Only suppress "duplicate column" errors; rethrow anything else
      const msg = e instanceof Error ? e.message : String(e);
      if (!msg.includes("duplicate column") && !msg.includes("already exists")) throw e;
    }
  }
}

/**
 * Persists a bedtime (given as minutes-since-midnight in local time) to SQLite
 * and Supabase, then triggers the bedtime notification scheduler for this child.
 */
export async function updateBedtime(
  childId: string,
  localTimeMinutes: number,
): Promise<void> {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { hour, minute } = localMinutesToUtc(localTimeMinutes);
  const bedtimeUtc = formatBedtimeUtc(hour, minute);

  const db = await SQLite.openDatabaseAsync("lunaby.db");
  await ensureBedtimeColumns(db);

  // Write SQLite immediately (offline-first)
  await db.runAsync(
    `UPDATE child_profiles SET bedtime_utc = ?, bedtime_timezone = ? WHERE id = ?`,
    [bedtimeUtc, timezone, childId],
  );

  // Fire-and-forget Supabase sync
  supabase
    .from("child_profiles")
    .update({ bedtime_utc: bedtimeUtc, bedtime_timezone: timezone })
    .eq("id", childId)
    .then()
    .catch(() => {});

  // (Re)register scheduled notifications
  await scheduleBedtime(childId);
}
