/**
 * SleepEventService — records story completion events offline-first.
 *
 * Write flow:
 * 1. Insert into local SQLite (always succeeds)
 * 2. Attempt Supabase sync; on failure, mark synced = false
 * 3. SyncService (Epic 5) picks up synced = false rows on next app open
 */
import * as SQLite from "expo-sqlite";

import { supabase } from "@/lib/supabase";

export interface SleepEvent {
  childId: string;
  storyId: string;
  completedAt: string;
  positionAtStop: number;
  duration: number;
  didComplete: boolean;
}

let _db: SQLite.SQLiteDatabase | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!_db) {
    try {
      _db = await SQLite.openDatabaseAsync("lunaby.db");
      await _db.runAsync(`
        CREATE TABLE IF NOT EXISTS sleep_events (
          id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
          child_id TEXT NOT NULL,
          story_id TEXT NOT NULL,
          completed_at TEXT NOT NULL,
          position_at_stop REAL,
          duration REAL,
          did_complete INTEGER NOT NULL DEFAULT 1,
          synced INTEGER NOT NULL DEFAULT 0,
          created_at TEXT DEFAULT (datetime('now'))
        )
      `);
    } catch (e) {
      // P-10: Reset handle so next call retries — guards against stale handle after OOM
      _db = null;
      throw e;
    }
  }
  return _db;
}

/**
 * Record a sleep event: write to SQLite, then attempt Supabase sync.
 */
export async function record(event: SleepEvent): Promise<void> {
  const db = await getDb();

  const result = await db.runAsync(
    `INSERT INTO sleep_events
       (child_id, story_id, completed_at, position_at_stop, duration, did_complete, synced)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      event.childId,
      event.storyId,
      event.completedAt,
      event.positionAtStop,
      event.duration,
      event.didComplete ? 1 : 0,
      0, // synced = false until confirmed
    ],
  );

  // Best-effort Supabase sync
  try {
    await syncToSupabase(event);
    // P-3: Mark synced so SyncService skips this row on next flush
    await db.runAsync(
      `UPDATE sleep_events SET synced = 1 WHERE rowid = ?`,
      [result.lastInsertRowId],
    );
  } catch {
    // Offline or network error — SyncService will retry
  }
}

/**
 * Sync a sleep event to Supabase (parent-authenticated, RLS enforced).
 */
export async function syncToSupabase(event: SleepEvent): Promise<void> {
  const { error } = await supabase.from("sleep_events").insert({
    child_id: event.childId,
    story_id: event.storyId,
    completed_at: event.completedAt,
    position_at_stop: event.positionAtStop,
    duration: event.duration,
    did_complete: event.didComplete,
  });

  if (error) throw new Error(error.message);
}
