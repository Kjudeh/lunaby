/**
 * useSubtitleSync — unit tests
 * Covers: no subtitles, exact boundary, mid-word, between-word gap, end boundary
 */
import { useSubtitleSync } from "../useSubtitleSync";
import type { SubtitleEntry } from "@/services/subtitleLoader";

const SUBS: SubtitleEntry[] = [
  { word: "Once", startMs: 0, endMs: 400 },
  { word: "upon", startMs: 410, endMs: 720 },
  { word: "a", startMs: 730, endMs: 850 },
  { word: "time", startMs: 860, endMs: 1200 },
];

describe("useSubtitleSync", () => {
  it("returns -1 when subtitles array is empty", () => {
    expect(useSubtitleSync(500, [])).toBe(-1);
  });

  it("returns -1 when position is before the first word", () => {
    // SUBS[0].startMs === 0; a negative position should return -1
    expect(useSubtitleSync(-10, SUBS)).toBe(-1);
  });

  it("returns 0 at the exact start of the first word", () => {
    expect(useSubtitleSync(0, SUBS)).toBe(0);
  });

  it("returns 0 mid-first-word (200ms)", () => {
    expect(useSubtitleSync(200, SUBS)).toBe(0);
  });

  it("returns -1 in a gap between words (405ms, between 400 end and 410 start)", () => {
    expect(useSubtitleSync(405, SUBS)).toBe(-1);
  });

  it("returns 1 at start of second word (410ms)", () => {
    expect(useSubtitleSync(410, SUBS)).toBe(1);
  });

  it("returns 3 mid-last-word (1000ms)", () => {
    expect(useSubtitleSync(1000, SUBS)).toBe(3);
  });

  it("returns -1 after the last word ends (1200ms)", () => {
    expect(useSubtitleSync(1200, SUBS)).toBe(-1);
  });

  it("returns -1 for position well past all subtitles", () => {
    expect(useSubtitleSync(9999, SUBS)).toBe(-1);
  });
});
