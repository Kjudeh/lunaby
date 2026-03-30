/**
 * BilingualQueue — unit tests
 * Covers: sentenceLang for all three ratios, buildBilingualQueue ordering,
 *         buildFullTrackBilingualQueue fallback.
 */
import {
  sentenceLang,
  buildBilingualQueue,
  buildFullTrackBilingualQueue,
} from "../BilingualQueue";

const EN = "en";
const ES = "es";
const getUri = (storyId: string, lang: string, s: number) =>
  `https://cdn/${storyId}/audio_${lang}_s${String(s).padStart(2, "0")}.aac`;
const getFullUri = (storyId: string, lang: string) =>
  `https://cdn/${storyId}/audio_${lang}.aac`;

// ── sentenceLang ──────────────────────────────────────────────────────────────

describe("sentenceLang — 50/50", () => {
  it("even index → langA", () => {
    expect(sentenceLang(0, EN, ES, "50/50")).toBe(EN);
    expect(sentenceLang(2, EN, ES, "50/50")).toBe(EN);
  });
  it("odd index → langB", () => {
    expect(sentenceLang(1, EN, ES, "50/50")).toBe(ES);
    expect(sentenceLang(3, EN, ES, "50/50")).toBe(ES);
  });
});

describe("sentenceLang — 70/30", () => {
  it("every 4th sentence (i%4===3) → langB, rest → langA", () => {
    expect(sentenceLang(0, EN, ES, "70/30")).toBe(EN);
    expect(sentenceLang(1, EN, ES, "70/30")).toBe(EN);
    expect(sentenceLang(2, EN, ES, "70/30")).toBe(EN);
    expect(sentenceLang(3, EN, ES, "70/30")).toBe(ES); // 4th
    expect(sentenceLang(4, EN, ES, "70/30")).toBe(EN);
    expect(sentenceLang(7, EN, ES, "70/30")).toBe(ES); // 8th
  });
});

describe("sentenceLang — 90/10", () => {
  it("every 10th sentence (i%10===9) → langB, rest → langA", () => {
    for (let i = 0; i < 9; i++) {
      expect(sentenceLang(i, EN, ES, "90/10")).toBe(EN);
    }
    expect(sentenceLang(9, EN, ES, "90/10")).toBe(ES);
    expect(sentenceLang(10, EN, ES, "90/10")).toBe(EN);
    expect(sentenceLang(19, EN, ES, "90/10")).toBe(ES);
  });
});

// ── buildBilingualQueue ───────────────────────────────────────────────────────

describe("buildBilingualQueue", () => {
  it("produces correct number of segments", () => {
    const q = buildBilingualQueue("s1", EN, ES, "50/50", 4, getUri);
    expect(q).toHaveLength(4);
  });

  it("50/50: alternates en, es, en, es", () => {
    const q = buildBilingualQueue("s1", EN, ES, "50/50", 4, getUri);
    expect(q.map((s) => s.language)).toEqual([EN, ES, EN, ES]);
  });

  it("70/30: pattern [en,en,en,es, en,en,en,es, ...]", () => {
    const q = buildBilingualQueue("s1", EN, ES, "70/30", 8, getUri);
    expect(q.map((s) => s.language)).toEqual([
      EN, EN, EN, ES, EN, EN, EN, ES,
    ]);
  });

  it("90/10: first 9 are en, 10th is es", () => {
    const q = buildBilingualQueue("s1", EN, ES, "90/10", 10, getUri);
    const langs = q.map((s) => s.language);
    expect(langs.slice(0, 9)).toEqual(Array(9).fill(EN));
    expect(langs[9]).toBe(ES);
  });

  it("each segment has correct URI", () => {
    const q = buildBilingualQueue("story1", EN, ES, "50/50", 2, getUri);
    expect(q[0]?.uri).toBe("https://cdn/story1/audio_en_s00.aac");
    expect(q[1]?.uri).toBe("https://cdn/story1/audio_es_s01.aac");
  });

  it("assigns sentenceIndex correctly", () => {
    const q = buildBilingualQueue("s1", EN, ES, "50/50", 3, getUri);
    expect(q.map((s) => s.sentenceIndex)).toEqual([0, 1, 2]);
  });

  it("returns empty array for sentenceCount 0", () => {
    const q = buildBilingualQueue("s1", EN, ES, "50/50", 0, getUri);
    expect(q).toHaveLength(0);
  });
});

// ── buildFullTrackBilingualQueue ──────────────────────────────────────────────

describe("buildFullTrackBilingualQueue", () => {
  it("returns two segments: langA then langB", () => {
    const q = buildFullTrackBilingualQueue("story1", EN, ES, getFullUri);
    expect(q).toHaveLength(2);
    expect(q[0]?.language).toBe(EN);
    expect(q[1]?.language).toBe(ES);
    expect(q[0]?.uri).toBe("https://cdn/story1/audio_en.aac");
    expect(q[1]?.uri).toBe("https://cdn/story1/audio_es.aac");
  });
});
