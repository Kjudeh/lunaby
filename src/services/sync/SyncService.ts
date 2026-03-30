import * as SQLite from "expo-sqlite";

import { supabase } from "@/lib/supabase";

const MAX_RETRY_COUNT = 5;

export interface StoryProgressRecord {
  storyId: string;
  profileId: string;
  positionSeconds: number;
}

type QueueRow = {
  id: number;
  type: string;
  payload: string;
  retries: number;
};

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync("lunaby.db");
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS sync_queue (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      type       TEXT NOT NULL,
      payload    TEXT NOT NULL,
      retries    INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS story_progress (
      story_id         TEXT NOT NULL,
      profile_id       TEXT NOT NULL,
      position_seconds REAL NOT NULL,
      updated_at       TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (story_id, profile_id)
    );
  `);
  return db;
}

export async function queueProgressSync(
  record: StoryProgressRecord,
): Promise<void> {
  const db = await getDb();
  await db.runAsync(`INSERT INTO sync_queue (type, payload) VALUES (?, ?)`, [
    "story_progress",
    JSON.stringify(record),
  ]);
}

export async function processSyncQueue(): Promise<void> {
  const db = await getDb();
  // P-8: Pre-filter items that have already exhausted retries — no point attempting them
  const items = await db.getAllAsync<QueueRow>(
    `SELECT * FROM sync_queue WHERE retries < ? ORDER BY created_at ASC`,
    [MAX_RETRY_COUNT],
  );

  for (const item of items) {
    try {
      if (item.type === "story_progress") {
        const record = JSON.parse(item.payload) as StoryProgressRecord;
        const { error } = await supabase.from("story_progress").upsert({
          story_id: record.storyId,
          profile_id: record.profileId,
          position_seconds: record.positionSeconds,
          updated_at: new Date().toISOString(),
        });
        if (!error) {
          await db.runAsync(`DELETE FROM sync_queue WHERE id = ?`, [item.id]);
        } else {
          await db.runAsync(
            `UPDATE sync_queue SET retries = retries + 1 WHERE id = ?`,
            [item.id],
          );
        }
      } else {
        // P-7: Unknown item type — delete immediately to prevent unbounded accumulation
        await db.runAsync(`DELETE FROM sync_queue WHERE id = ?`, [item.id]);
      }
    } catch {
      await db.runAsync(
        `UPDATE sync_queue SET retries = retries + 1 WHERE id = ?`,
        [item.id],
      );
    }
  }

  // Safety net: discard any items that reached the retry ceiling
  await db.runAsync(`DELETE FROM sync_queue WHERE retries >= ?`, [
    MAX_RETRY_COUNT,
  ]);
}
