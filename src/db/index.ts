import * as SQLite from "expo-sqlite";

let _db: SQLite.SQLiteDatabase | null = null;

export function getDb(): SQLite.SQLiteDatabase {
  if (!_db) {
    _db = SQLite.openDatabaseSync("lunaby.db");
  }
  return _db;
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS child_profiles (
  id               TEXT PRIMARY KEY,
  parent_id        TEXT NOT NULL,
  child_name       TEXT NOT NULL,
  companion_name   TEXT NOT NULL,
  avatar_animal    TEXT NOT NULL,
  age_band         TEXT NOT NULL,
  language         TEXT NOT NULL DEFAULT 'en',
  bedtime          TEXT NOT NULL DEFAULT '20:00',
  sync_pending     INTEGER NOT NULL DEFAULT 1,
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_child_profiles_parent_id ON child_profiles (parent_id);
CREATE INDEX IF NOT EXISTS idx_child_profiles_sync_pending ON child_profiles (sync_pending);
`;

export async function initDb(): Promise<void> {
  const db = getDb();
  await db.execAsync(SCHEMA_SQL);
}
