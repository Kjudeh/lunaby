import * as FileSystem from "expo-file-system/legacy";

import { type TimingsEntry, TimingsSchema } from "@/schemas/timings.schema";

// ── Module-level state ────────────────────────────────────────────────────────
let _entries: TimingsEntry[] = [];
let _pollingInterval: ReturnType<typeof setInterval> | null = null;
let _lastIndex = -1;

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Load timing data for a story+language from the local filesystem.
 * Resolves without error when the file is missing (highlighting disabled).
 */
export async function load(storyId: string, lang: string): Promise<void> {
  const base = FileSystem.documentDirectory ?? "file:///";
  const path = `${base}lunaby/stories/${storyId}/timings_${lang}.json`;

  const info = await FileSystem.getInfoAsync(path);
  if (!info.exists) {
    _entries = [];
    return;
  }

  try {
    const raw = await FileSystem.readAsStringAsync(path);
    const parsed = TimingsSchema.safeParse(JSON.parse(raw));
    if (parsed.success) {
      _entries = parsed.data;
    } else {
      // eslint-disable-next-line no-console
      console.warn(
        "[WordHighlight] Invalid timings file:",
        parsed.error.message,
      );
      _entries = [];
    }
  } catch {
    _entries = [];
  }
}

/**
 * Binary search over timing entries to find the currently active word index.
 * RNTP position reflects the 1.0x audio timeline directly, so no speed
 * adjustment is needed — speed param is kept for API compatibility.
 * Returns -1 when no entries are loaded or position is before the first word.
 */
export function getActiveIndex(
  positionSeconds: number,
  _speed: number,
): number {
  if (_entries.length === 0 || positionSeconds < 0) return -1;

  // Find the last entry whose start <= positionSeconds
  let lo = 0;
  let hi = _entries.length - 1;
  let result = -1;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if ((_entries[mid]?.start ?? Infinity) <= positionSeconds) {
      result = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  // P-6: If position has passed the word's end, the word is no longer active.
  // Without this, the final word stays highlighted for the rest of the audio.
  if (result !== -1 && positionSeconds >= (_entries[result]?.end ?? Infinity)) {
    return -1;
  }

  return result;
}

/**
 * Start polling at 100ms intervals; invoke `onIndexChange` only when the
 * active word index changes.
 */
export function startPolling(
  getPosition: () => number,
  getSpeed: () => number,
  onIndexChange: (index: number) => void,
): void {
  stopPolling();
  _lastIndex = -2; // force first callback

  _pollingInterval = setInterval(() => {
    const idx = getActiveIndex(getPosition(), getSpeed());
    if (idx !== _lastIndex) {
      _lastIndex = idx;
      onIndexChange(idx);
    }
  }, 100);
}

export function stopPolling(): void {
  if (_pollingInterval !== null) {
    clearInterval(_pollingInterval);
    _pollingInterval = null;
  }
}

/** Returns the word array derived from loaded timing entries */
export function getWords(): string[] {
  return _entries.map((e) => e.word);
}

/** Clear all state — call on unmount or story change */
export function reset(): void {
  stopPolling();
  _entries = [];
  _lastIndex = -1;
}
