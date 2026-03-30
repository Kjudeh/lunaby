/**
 * useSubtitleSync — returns the active subtitle word index for the given position.
 * Updates synchronously on every re-render driven by the parent's positionMs state.
 */
import { getSubtitleIndex, type SubtitleEntry } from "@/services/subtitleLoader";

/**
 * Returns the index into `subtitles` of the word currently being spoken,
 * or -1 when no subtitle covers the given position.
 *
 * @param positionMs  Current playback position in milliseconds
 * @param subtitles   Parsed subtitle entries for the active language
 */
export function useSubtitleSync(
  positionMs: number,
  subtitles: SubtitleEntry[],
): number {
  return getSubtitleIndex(positionMs, subtitles);
}
