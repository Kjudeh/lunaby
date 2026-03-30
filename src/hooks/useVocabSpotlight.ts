/**
 * useVocabSpotlight — fires vocab spotlight triggers during story playback (Story 9.4).
 *
 * Returns the currently triggered VocabEntry, or null when no card should show.
 * After 3 spotlights per session, no further triggers fire.
 * Seek-back deduplication prevents re-showing a card already shown this session.
 */
import { useEffect, useRef, useState } from "react";

import type { VocabEntry } from "@/types/story";

const DEFAULT_MAX = 3;

export function useVocabSpotlight(
  positionMs: number,
  vocabEntries: VocabEntry[],
  enabled = true,
  maxSpotlights = DEFAULT_MAX,
): { active: VocabEntry | null; dismiss: () => void } {
  const [active, setActive] = useState<VocabEntry | null>(null);
  // Track which words have already been shown this session (dedup on seek-back)
  const shownWords = useRef<Set<string>>(new Set());
  const shownCount = useRef(0);

  useEffect(() => {
    if (!enabled || !vocabEntries.length) return;
    if (shownCount.current >= maxSpotlights) return;
    if (active) return; // card is currently displayed — do not trigger another

    for (const entry of vocabEntries) {
      if (shownWords.current.has(entry.word)) continue;
      if (positionMs >= entry.triggerMs) {
        shownWords.current.add(entry.word);
        shownCount.current += 1;
        setActive(entry);
        break; // only one trigger per render cycle
      }
    }
  }, [positionMs, vocabEntries, enabled, maxSpotlights, active]);

  // P-3: Expose dismiss so callers can clear `active` when the card auto-dismisses.
  // Without this, `if (active) return` permanently blocks all future spotlights.
  function dismiss() {
    setActive(null);
  }

  return { active, dismiss };
}

/** Exported separately so callers can imperatively dismiss. */
export function useVocabSpotlightWithDismiss(
  positionMs: number,
  vocabEntries: VocabEntry[],
  enabled = true,
  maxSpotlights = DEFAULT_MAX,
): { activeEntry: VocabEntry | null; dismiss: () => void } {
  const [activeEntry, setActiveEntry] = useState<VocabEntry | null>(null);
  const shownWords = useRef<Set<string>>(new Set());
  const shownCount = useRef(0);

  useEffect(() => {
    if (!enabled || !vocabEntries.length) return;
    if (shownCount.current >= maxSpotlights) return;
    if (activeEntry) return;

    for (const entry of vocabEntries) {
      if (shownWords.current.has(entry.word)) continue;
      if (positionMs >= entry.triggerMs) {
        shownWords.current.add(entry.word);
        shownCount.current += 1;
        setActiveEntry(entry);
        break;
      }
    }
  }, [positionMs, vocabEntries, enabled, maxSpotlights, activeEntry]);

  function dismiss() {
    setActiveEntry(null);
  }

  return { activeEntry, dismiss };
}
