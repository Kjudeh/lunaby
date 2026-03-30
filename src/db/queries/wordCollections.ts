/**
 * wordCollections — typed SQLite query helpers for Story 9.5.
 */
import type { SQLiteDatabase } from "expo-sqlite";

export interface WordCollectionRow {
  id: string;
  child_id: string;
  story_id: string;
  word: string;
  language: string;
  translation: string;
  illustration_url: string | null;
  synced_at: string | null;
  collected_at: string;
}

/**
 * Insert a word if it doesn't already exist (child_id, word, language unique).
 * Returns true if a new row was inserted, false if it was a duplicate.
 */
export async function insertWordIfNotExists(
  db: SQLiteDatabase,
  row: Omit<WordCollectionRow, "synced_at">,
): Promise<boolean> {
  const result = await db.runAsync(
    `INSERT OR IGNORE INTO word_collections
       (id, child_id, story_id, word, language, translation, illustration_url, collected_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      row.id,
      row.child_id,
      row.story_id,
      row.word,
      row.language,
      row.translation,
      row.illustration_url ?? null,
      row.collected_at,
      row.collected_at,
    ],
  );
  return result.changes > 0;
}

/** Return all words collected by a child, newest first. */
export async function getWordsByChild(
  db: SQLiteDatabase,
  childId: string,
): Promise<WordCollectionRow[]> {
  return db.getAllAsync<WordCollectionRow>(
    `SELECT * FROM word_collections WHERE child_id = ? ORDER BY collected_at DESC`,
    [childId],
  );
}

/** Return rows that have not yet been synced to Supabase (synced_at IS NULL). */
export async function getUnsynced(
  db: SQLiteDatabase,
  childId: string,
): Promise<WordCollectionRow[]> {
  return db.getAllAsync<WordCollectionRow>(
    `SELECT * FROM word_collections WHERE child_id = ? AND synced_at IS NULL`,
    [childId],
  );
}

/** Mark a row as synced by setting synced_at timestamp. */
export async function markSynced(
  db: SQLiteDatabase,
  id: string,
): Promise<void> {
  await db.runAsync(
    `UPDATE word_collections SET synced_at = ? WHERE id = ?`,
    [new Date().toISOString(), id],
  );
}
