/**
 * StorageManager — LRU eviction and storage management for downloaded story packages.
 *
 * Threshold: 500 MB → evict oldest-listened stories until < 450 MB
 * Protected: favourites, in-progress stories, tonight's pre-selected story (auto-eviction only)
 */
import * as FileSystem from "expo-file-system/legacy";
import * as SQLite from "expo-sqlite";

import { useLibraryStore } from "@/stores/libraryStore";

export const EVICTION_THRESHOLD_BYTES = 524_288_000; // 500 MB
export const EVICTION_TARGET_BYTES = 471_859_200; // 450 MB

// ── DB helpers ───────────────────────────────────────────────────────────────

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync("lunaby.db");

  // Add is_favourite column to stories if not present
  try {
    await db.execAsync(
      "ALTER TABLE stories ADD COLUMN is_favourite INTEGER NOT NULL DEFAULT 0",
    );
  } catch {
    // column already exists — ignore
  }

  // Add completed_at to story_progress for in-progress detection
  try {
    await db.execAsync(
      "ALTER TABLE story_progress ADD COLUMN completed_at TEXT",
    );
  } catch {
    // column already exists — ignore
  }

  return db;
}

// ── Path helpers ─────────────────────────────────────────────────────────────

export function storiesBaseDir(): string {
  return `${FileSystem.documentDirectory ?? "file:///"}lunaby/stories/`;
}

export function storyDir(storyId: string): string {
  return `${storiesBaseDir()}${storyId}/`;
}

// ── Size calculation ─────────────────────────────────────────────────────────

async function getDirectorySize(dirUri: string): Promise<number> {
  try {
    const contents = await FileSystem.readDirectoryAsync(dirUri);
    let total = 0;
    for (const filename of contents) {
      const info = await FileSystem.getInfoAsync(dirUri + filename, {
        size: true,
      });
      if (info.exists && !info.isDirectory) {
        total += (info as { size?: number }).size ?? 0;
      }
    }
    return total;
  } catch {
    return 0;
  }
}

export async function getTotalDownloadedSizeBytes(): Promise<number> {
  const baseDir = storiesBaseDir();
  const dirInfo = await FileSystem.getInfoAsync(baseDir);
  if (!dirInfo.exists) return 0;

  const storyDirs = await FileSystem.readDirectoryAsync(baseDir);
  let total = 0;
  for (const dir of storyDirs) {
    total += await getDirectorySize(`${baseDir}${dir}/`);
  }
  return total;
}

/** Returns total downloaded size in MB, rounded to 1 decimal place. */
export async function getStorageUsageMB(): Promise<number> {
  const bytes = await getTotalDownloadedSizeBytes();
  return Math.round((bytes / 1_048_576) * 10) / 10;
}

// ── Eviction ─────────────────────────────────────────────────────────────────

type EvictionRow = { id: string; last_listened_at: string | null };

/**
 * Runs LRU eviction if total downloaded size exceeds 500 MB.
 * Never deletes: favourites, in-progress stories, or tonight's story.
 * Fire-and-forget — call without await from app launch / post-download.
 */
export async function runEviction(profileId: string): Promise<void> {
  const totalBytes = await getTotalDownloadedSizeBytes();
  if (totalBytes < EVICTION_THRESHOLD_BYTES) return;

  const db = await getDb();
  const tonightStoryId =
    useLibraryStore.getState().state.tonightStory?.id ?? null;

  const candidates = await db.getAllAsync<EvictionRow>(
    `SELECT s.id, s.last_listened_at
     FROM stories s
     WHERE s.is_downloaded = 1
       AND s.is_favourite = 0
       AND s.id NOT IN (
         SELECT sp.story_id
         FROM story_progress sp
         WHERE sp.profile_id = ?
           AND sp.position_seconds > 0
           AND sp.completed_at IS NULL
       )
     ORDER BY s.last_listened_at ASC NULLS LAST`,
    [profileId],
  );

  // Filter out tonight's story in application code (avoids MMKV in SQL)
  const evictable = candidates.filter((s) => s.id !== tonightStoryId);

  let remaining = totalBytes;
  const store = useLibraryStore.getState();

  for (const story of evictable) {
    if (remaining < EVICTION_TARGET_BYTES) break;

    const dir = storyDir(story.id);
    const dirSize = await getDirectorySize(dir);

    await FileSystem.deleteAsync(dir, { idempotent: true });
    await db.runAsync("UPDATE stories SET is_downloaded = 0 WHERE id = ?", [
      story.id,
    ]);
    store.setDownloadState(story.id, "idle");

    remaining -= dirSize;
  }
}

// ── Orphan cleanup ───────────────────────────────────────────────────────────

/**
 * Deletes story directories on disk that have no matching downloaded SQLite row.
 * Run before `runEviction` on app launch to ensure size calculation is accurate.
 */
export async function cleanupOrphanedDirectories(): Promise<void> {
  const baseDir = storiesBaseDir();
  const dirInfo = await FileSystem.getInfoAsync(baseDir);
  if (!dirInfo.exists) return;

  const db = await getDb();
  const onDiskDirs = await FileSystem.readDirectoryAsync(baseDir);

  type IdRow = { id: string };
  const downloadedRows = await db.getAllAsync<IdRow>(
    "SELECT id FROM stories WHERE is_downloaded = 1",
  );
  const downloadedSet = new Set(downloadedRows.map((r) => r.id));

  for (const dirName of onDiskDirs) {
    if (!downloadedSet.has(dirName)) {
      await FileSystem.deleteAsync(`${baseDir}${dirName}/`, {
        idempotent: true,
      });
    }
  }
}

// ── Manual clear ─────────────────────────────────────────────────────────────

/**
 * Deletes all downloaded story packages regardless of protection rules.
 * Returns the number of bytes freed.
 * Tonight's story protection is bypassed — the user is explicitly clearing everything.
 */
export async function clearAllDownloads(_profileId: string): Promise<number> {
  const db = await getDb();

  // Measure before deletion
  const bytesFreed = await getTotalDownloadedSizeBytes();

  type IdRow = { id: string };
  const downloaded = await db.getAllAsync<IdRow>(
    "SELECT id FROM stories WHERE is_downloaded = 1",
  );

  const store = useLibraryStore.getState();

  for (const story of downloaded) {
    const dir = storyDir(story.id);
    await FileSystem.deleteAsync(dir, { idempotent: true });
    await db.runAsync("UPDATE stories SET is_downloaded = 0 WHERE id = ?", [
      story.id,
    ]);
    store.setDownloadState(story.id, "idle");
  }

  // Remove any orphaned directories that remain on disk
  const baseDir = storiesBaseDir();
  const dirInfo = await FileSystem.getInfoAsync(baseDir);
  if (dirInfo.exists) {
    const remaining = await FileSystem.readDirectoryAsync(baseDir);
    for (const dirName of remaining) {
      await FileSystem.deleteAsync(`${baseDir}${dirName}/`, {
        idempotent: true,
      });
    }
  }

  return bytesFreed;
}
