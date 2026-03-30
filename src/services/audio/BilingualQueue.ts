/**
 * BilingualQueue — builds alternating language segment queues for Story 9.3.
 *
 * NOTE: The project uses react-native-track-player (RNTP), not expo-av.
 * Bilingual mode is implemented as an RNTP multi-track queue: the story's
 * sentence-level audio segments are interleaved according to the chosen ratio
 * and loaded into the TrackPlayer queue. RNTP handles gapless transitions
 * natively when segments are pre-queued.
 *
 * If sentence-level segments are not yet available in the asset pipeline,
 * `buildBilingualQueue` returns a minimal two-track queue (langA full, langB
 * full) which still exercises the queue logic without gap-free guarantees.
 */

export type BilingualRatio = "50/50" | "70/30" | "90/10";

export interface AudioSegment {
  uri: string;
  language: string;
  /** Sentence index (0-based); used for display / subtitle sync */
  sentenceIndex: number;
}

/**
 * Determine the language for sentence `i` given the ratio.
 * Returns `langA` or `langB`.
 */
export function sentenceLang(
  i: number,
  langA: string,
  langB: string,
  ratio: BilingualRatio,
): string {
  switch (ratio) {
    case "50/50":
      return i % 2 === 0 ? langA : langB;
    case "70/30":
      // P-2: 3-in-10 sentences are langB (true 30%)
      return i % 10 >= 7 ? langB : langA;
    case "90/10":
      // Every 10th sentence is langB
      return i % 10 === 9 ? langB : langA;
    default:
      // P-1: Safe fallback for unknown ratio values at runtime
      return langA;
  }
}

/**
 * Build an ordered queue of audio segments interleaved per the ratio.
 *
 * @param storyId     Story identifier
 * @param langA       Primary language code (e.g. "en")
 * @param langB       Secondary language code (e.g. "es")
 * @param ratio       Interleaving ratio
 * @param sentenceCount  Total number of sentences in the story (from metadata)
 * @param getUri      Resolves the CDN/local URI for (storyId, lang, sentenceIndex)
 */
export function buildBilingualQueue(
  storyId: string,
  langA: string,
  langB: string,
  ratio: BilingualRatio,
  sentenceCount: number,
  getUri: (storyId: string, lang: string, sentence: number) => string,
): AudioSegment[] {
  const segments: AudioSegment[] = [];
  for (let i = 0; i < sentenceCount; i++) {
    const language = sentenceLang(i, langA, langB, ratio);
    segments.push({
      uri: getUri(storyId, language, i),
      language,
      sentenceIndex: i,
    });
  }
  return segments;
}

/**
 * Fallback: two-track queue (full langA then full langB) when sentence-level
 * segments are not available.
 */
export function buildFullTrackBilingualQueue(
  storyId: string,
  langA: string,
  langB: string,
  getFullTrackUri: (storyId: string, lang: string) => string,
): AudioSegment[] {
  return [
    { uri: getFullTrackUri(storyId, langA), language: langA, sentenceIndex: 0 },
    { uri: getFullTrackUri(storyId, langB), language: langB, sentenceIndex: 0 },
  ];
}
