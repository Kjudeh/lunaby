/**
 * useVocabSpotlight — unit tests (Story 9.4)
 * Covers: no trigger before triggerMs, trigger at triggerMs, max 3 per session,
 *         seek-back deduplication, disabled mode.
 */
import { renderHook, act } from "@testing-library/react-native";
import { useVocabSpotlightWithDismiss } from "../useVocabSpotlight";
import type { VocabEntry } from "@/types/story";

const VOCAB: VocabEntry[] = [
  { word: "bosque", language: "es", translation: "forest", illustrationUrl: "https://cdn/bosque.webp", triggerMs: 1000 },
  { word: "luna", language: "es", translation: "moon", illustrationUrl: "https://cdn/luna.webp", triggerMs: 3000 },
  { word: "estrella", language: "es", translation: "star", illustrationUrl: "https://cdn/estrella.webp", triggerMs: 6000 },
  { word: "rio", language: "es", translation: "river", illustrationUrl: "https://cdn/rio.webp", triggerMs: 9000 },
];

describe("useVocabSpotlightWithDismiss", () => {
  it("returns null before any triggerMs is reached", () => {
    const { result } = renderHook(() =>
      useVocabSpotlightWithDismiss(500, VOCAB),
    );
    expect(result.current.activeEntry).toBeNull();
  });

  it("triggers the first word when positionMs >= triggerMs", () => {
    const { result } = renderHook(() =>
      useVocabSpotlightWithDismiss(1000, VOCAB),
    );
    expect(result.current.activeEntry?.word).toBe("bosque");
  });

  it("does not retrigger the same word after dismiss (seek-back dedup)", () => {
    const { result, rerender } = renderHook(
      ({ pos }: { pos: number }) => useVocabSpotlightWithDismiss(pos, VOCAB),
      { initialProps: { pos: 1000 } },
    );
    expect(result.current.activeEntry?.word).toBe("bosque");
    act(() => { result.current.dismiss(); });

    // Seek back before trigger and re-advance — should NOT re-trigger bosque
    rerender({ pos: 0 });
    rerender({ pos: 1000 });
    expect(result.current.activeEntry).toBeNull();
  });

  it("fires the next trigger after dismissing the first", () => {
    const { result, rerender } = renderHook(
      ({ pos }: { pos: number }) => useVocabSpotlightWithDismiss(pos, VOCAB),
      { initialProps: { pos: 1000 } },
    );
    act(() => { result.current.dismiss(); });
    rerender({ pos: 3000 });
    expect(result.current.activeEntry?.word).toBe("luna");
  });

  it("stops triggering after max 3 spotlights", () => {
    const { result, rerender } = renderHook(
      ({ pos }: { pos: number }) => useVocabSpotlightWithDismiss(pos, VOCAB, true, 3),
      { initialProps: { pos: 1000 } },
    );
    act(() => { result.current.dismiss(); }); // bosque shown
    rerender({ pos: 3000 });
    act(() => { result.current.dismiss(); }); // luna shown
    rerender({ pos: 6000 });
    act(() => { result.current.dismiss(); }); // estrella shown
    rerender({ pos: 9000 });
    // 4th entry (rio) should NOT trigger — max reached
    expect(result.current.activeEntry).toBeNull();
  });

  it("returns null when enabled=false even if positionMs passes triggerMs", () => {
    const { result } = renderHook(() =>
      useVocabSpotlightWithDismiss(5000, VOCAB, false),
    );
    expect(result.current.activeEntry).toBeNull();
  });

  it("returns null when vocabEntries is empty", () => {
    const { result } = renderHook(() =>
      useVocabSpotlightWithDismiss(5000, []),
    );
    expect(result.current.activeEntry).toBeNull();
  });
});
