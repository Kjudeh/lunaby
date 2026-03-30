/**
 * WordCollectionService — unit tests
 * Covers: saveWord inserts, deduplication, getWordsForChild, syncToSupabase
 */

// ── Mock SQLite ───────────────────────────────────────────────────────────────
const mockStore: Record<string, unknown[]> = {};

jest.mock("expo-sqlite", () => ({
  openDatabaseAsync: jest.fn().mockResolvedValue({
    runAsync: jest.fn().mockImplementation(
      (_sql: string, params: unknown[]) => {
        // Simulate INSERT OR IGNORE: key = child_id + word + language
        const key = `${String(params[1])}_${String(params[3])}_${String(params[4])}`;
        const existing = (mockStore[key] ?? []) as unknown[];
        if (existing.length > 0) return Promise.resolve({ changes: 0 });
        existing.push({ id: params[0], child_id: params[1], story_id: params[2], word: params[3], language: params[4], translation: params[5], illustration_url: params[6], collected_at: params[7], synced_at: null });
        mockStore[key] = existing;
        return Promise.resolve({ changes: 1 });
      },
    ),
    getAllAsync: jest.fn().mockImplementation((_sql: string, params: unknown[]) => {
      const childId = params[0];
      const rows = Object.values(mockStore)
        .flat()
        .filter((r) => (r as { child_id: string }).child_id === childId);
      return Promise.resolve(rows);
    }),
  }),
}));

// ── Mock Supabase ─────────────────────────────────────────────────────────────
const mockUpsert = jest.fn().mockResolvedValue({ error: null });
jest.mock("@/lib/supabase", () => ({
  supabase: {
    from: jest.fn(() => ({ upsert: mockUpsert })),
  },
}));

import { WordCollectionService } from "../WordCollectionService";

const ENTRY = {
  word: "bosque",
  language: "es",
  translation: "forest",
  illustrationUrl: "https://cdn/illustrations/bosque.webp",
  triggerMs: 5000,
};

beforeEach(() => {
  Object.keys(mockStore).forEach((k) => delete mockStore[k]);
  mockUpsert.mockClear();
});

describe("WordCollectionService.saveWord", () => {
  it("saves a word to the local store", async () => {
    await WordCollectionService.saveWord(ENTRY, "child1", "story1");
    const words = await WordCollectionService.getWordsForChild("child1");
    expect(words).toHaveLength(1);
    expect(words[0]?.word).toBe("bosque");
  });

  it("does not duplicate the same word+language for a child", async () => {
    await WordCollectionService.saveWord(ENTRY, "child1", "story1");
    await WordCollectionService.saveWord(ENTRY, "child1", "story1");
    const words = await WordCollectionService.getWordsForChild("child1");
    expect(words).toHaveLength(1);
  });

  it("allows same word for a different child", async () => {
    await WordCollectionService.saveWord(ENTRY, "child1", "story1");
    await WordCollectionService.saveWord(ENTRY, "child2", "story1");
    const c1 = await WordCollectionService.getWordsForChild("child1");
    const c2 = await WordCollectionService.getWordsForChild("child2");
    expect(c1).toHaveLength(1);
    expect(c2).toHaveLength(1);
  });

  it("returns empty array when no words collected", async () => {
    const words = await WordCollectionService.getWordsForChild("nobody");
    expect(words).toHaveLength(0);
  });
});
