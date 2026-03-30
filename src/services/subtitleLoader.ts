/**
 * subtitleLoader — loads and caches subtitle files for a story + language.
 * Subtitle files are `subtitles_[lang].json` arrays of SubtitleEntry.
 */
import * as FileSystem from "expo-file-system/legacy";

export interface SubtitleEntry {
  word: string;
  startMs: number;
  endMs: number;
}

// In-memory cache — reset on story change
let _cache: { storyId: string; lang: string; entries: SubtitleEntry[] } | null =
  null;

/**
 * Load subtitle entries for a story + language.
 * Tries local filesystem first (offline/downloaded), falls back to no-op if missing.
 * Results are cached in memory for the session — calling again with same args is free.
 */
export async function loadSubtitles(
  storyId: string,
  lang: string,
): Promise<SubtitleEntry[]> {
  if (_cache?.storyId === storyId && _cache?.lang === lang) {
    return _cache.entries;
  }

  const base = FileSystem.documentDirectory ?? "file:///";
  const localPath = `${base}lunaby/stories/${storyId}/subtitles_${lang}.json`;

  try {
    const info = await FileSystem.getInfoAsync(localPath);
    if (info.exists) {
      const raw = await FileSystem.readAsStringAsync(localPath);
      const entries = JSON.parse(raw) as SubtitleEntry[];
      _cache = { storyId, lang, entries };
      return entries;
    }
  } catch {
    // File read failure — fall through to empty result
  }

  _cache = { storyId, lang, entries: [] };
  return [];
}

/**
 * Find the subtitle entry index active at `positionMs`.
 * Returns -1 when no entry covers the given position.
 */
export function getSubtitleIndex(
  positionMs: number,
  subtitles: SubtitleEntry[],
): number {
  if (!subtitles.length || positionMs < 0) return -1;

  let lo = 0;
  let hi = subtitles.length - 1;
  let result = -1;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const entry = subtitles[mid];
    if ((entry?.startMs ?? Infinity) <= positionMs) {
      result = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  if (result < 0) return -1;
  const active = subtitles[result];
  return active && active.endMs > positionMs ? result : -1;
}

/** Clear cache — call when the player unmounts or story changes. */
export function clearSubtitleCache(): void {
  _cache = null;
}
