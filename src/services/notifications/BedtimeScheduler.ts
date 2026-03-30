/**
 * BedtimeScheduler — schedules daily bedtime reminder notifications via expo-notifications.
 *
 * Stores scheduled notification identifiers in MMKV so they can be cancelled on reschedule.
 * Notification handler (app-open suppression) is configured in NotificationService.ts.
 */
import * as Notifications from "expo-notifications";
import * as SQLite from "expo-sqlite";

import { mmkv } from "@/lib/storage";
import { isEnabled } from "@/services/notifications/NotificationPreferencesService";
import { supabase } from "@/lib/supabase";

const MMKV_KEY_30MIN = (childId: string) => `bedtime_notif_${childId}_30min`;
const MMKV_KEY_BEDTIME = (childId: string) => `bedtime_notif_${childId}_bedtime`;

type BedtimeRow = { id: string; name: string; bedtime_utc: string | null };

// ── Internal helpers ──────────────────────────────────────────────────────────

/**
 * P-1: Convert a UTC {hour, minute} to the device's current local {hour, minute}.
 * expo-notifications CALENDAR triggers fire in local time, so bedtime_utc must be
 * converted before scheduling.
 */
function utcToLocal(utcHour: number, utcMinute: number): { hour: number; minute: number } {
  const d = new Date();
  d.setUTCHours(utcHour, utcMinute, 0, 0);
  return { hour: d.getHours(), minute: d.getMinutes() };
}

function subtractMinutes(
  hour: number,
  minute: number,
  mins: number,
): { hour: number; minute: number } {
  const total = hour * 60 + minute - mins;
  const safeTotal = ((total % (24 * 60)) + 24 * 60) % (24 * 60);
  return { hour: Math.floor(safeTotal / 60), minute: safeTotal % 60 };
}

async function cancelIdentifier(id: string | null): Promise<void> {
  if (!id) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // notification may have already fired or never existed
  }
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Schedule (or reschedule) daily bedtime notifications for a child.
 * Reads bedtime_utc from SQLite, cancels any existing scheduled notifications,
 * then registers two new daily triggers.
 */
export async function scheduleBedtime(childId: string): Promise<void> {
  const db = await SQLite.openDatabaseAsync("lunaby.db");

  const row = await db.getFirstAsync<BedtimeRow>(
    `SELECT id, name, bedtime_utc FROM child_profiles WHERE id = ?`,
    [childId],
  );

  if (!row?.bedtime_utc) return; // No bedtime set for this child

  // Check bedtime_reminders preference (synchronous MMKV read)
  const { data: userData } = await supabase.auth.getUser();
  const parentId = userData?.user?.id;
  if (parentId && !isEnabled(parentId, "bedtime_reminders")) {
    await cancelBedtime(childId);
    return;
  }

  const childName = row.name ?? "your child";

  // Parse "HH:MM:SS" UTC
  const parts = row.bedtime_utc.split(":");
  const utcHour = parseInt(parts[0] ?? "0", 10);
  const utcMinute = parseInt(parts[1] ?? "0", 10);

  // P-2: Reject corrupted bedtime_utc values (e.g. "xx:00:00") that produce NaN
  if (isNaN(utcHour) || isNaN(utcMinute)) return;

  // P-1: Convert UTC → device-local time (CALENDAR trigger fires in local time)
  const { hour: localHour, minute: localMinute } = utcToLocal(utcHour, utcMinute);

  // Cancel existing
  await cancelBedtime(childId);

  const { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted") return;

  // Schedule at-bedtime notification (exact Roxy-voice copy per AC: #1)
  const bedtimeId = await Notifications.scheduleNotificationAsync({
    content: {
      title: "Lunaby",
      body: `✨ Roxy's ready! Time for ${childName}'s bedtime adventure.`,
      data: { type: "bedtime_at", childId, screen: "/(child)/" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
      hour: localHour,
      minute: localMinute,
      repeats: true,
    },
  });
  mmkv.set(MMKV_KEY_BEDTIME(childId), bedtimeId);

  // Schedule 30-minute-before reminder (exact Roxy-voice copy per AC: #1)
  const { hour: h30, minute: m30 } = subtractMinutes(localHour, localMinute, 30);
  const remind30Id = await Notifications.scheduleNotificationAsync({
    content: {
      title: "Lunaby",
      body: `🌙 Almost bedtime! Roxy is picking tonight's story for ${childName}...`,
      data: { type: "bedtime_30min", childId, screen: "/(child)/" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
      hour: h30,
      minute: m30,
      repeats: true,
    },
  });
  mmkv.set(MMKV_KEY_30MIN(childId), remind30Id);
}

/**
 * Cancel all scheduled bedtime notifications for a child.
 */
export async function cancelBedtime(childId: string): Promise<void> {
  const id30 = mmkv.getString(MMKV_KEY_30MIN(childId)) ?? null;
  const idBed = mmkv.getString(MMKV_KEY_BEDTIME(childId)) ?? null;

  await Promise.all([cancelIdentifier(id30), cancelIdentifier(idBed)]);

  mmkv.delete(MMKV_KEY_30MIN(childId));
  mmkv.delete(MMKV_KEY_BEDTIME(childId));
}

/**
 * Reschedule all children who have a bedtime set.
 * Call on app start and when the device timezone changes.
 */
export async function rescheduleAll(): Promise<void> {
  const db = await SQLite.openDatabaseAsync("lunaby.db");

  const rows = await db.getAllAsync<BedtimeRow>(
    `SELECT id, bedtime_utc FROM child_profiles WHERE bedtime_utc IS NOT NULL`,
  );

  await Promise.all(rows.map((r) => scheduleBedtime(r.id)));
}
