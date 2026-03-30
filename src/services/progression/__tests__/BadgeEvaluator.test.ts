/**
 * BadgeEvaluator — unit tests
 * Covers: Dream Badge conditions, Globe Trotter conditions, idempotency, <50% guard
 */
import { evaluateDreamBadges, evaluateGlobeTrotterBadges, readBadges } from "../BadgeEvaluator";

// ── SQLite mock ────────────────────────────────────────────────────────────────

let mockExistingBadges: { badge_id: string; badge_type: string }[] = [];
let mockStoryCount = 0;
let mockWordCount = 0;
let mockExplorerCount = 0;
let mockDistinctLangs = 0;
let mockWordCollectionsTableExists = false;
const insertedBadges: string[] = [];

const mockDb = {
  execAsync: jest.fn(),
  getAllAsync: jest.fn(async (sql: string) => {
    if (sql.includes("FROM badges")) return mockExistingBadges;
    return [];
  }),
  getFirstAsync: jest.fn(async (sql: string) => {
    if (sql.includes("sqlite_master") && sql.includes("word_collections")) {
      return mockWordCollectionsTableExists ? { name: "word_collections" } : null;
    }
    if (sql.includes("word_collections")) {
      return { count: mockWordCount };
    }
    if (sql.includes("COUNT(DISTINCT language)")) {
      return { lang_count: mockDistinctLangs };
    }
    if (sql.includes("story_progress") && sql.includes("language IS NOT NULL")) {
      return { count: mockExplorerCount };
    }
    if (sql.includes("story_progress") && !sql.includes("language")) {
      return { count: mockStoryCount };
    }
    // story_progress with other patterns
    return { count: mockStoryCount };
  }),
  runAsync: jest.fn(async (_sql: string, params: unknown[]) => {
    const badgeId = params[1] as string;
    if (!insertedBadges.includes(badgeId)) insertedBadges.push(badgeId);
  }),
  withTransactionAsync: jest.fn(async (cb: () => Promise<void>) => cb()),
};

jest.mock("expo-sqlite", () => ({
  openDatabaseAsync: jest.fn(async () => mockDb),
}));

// ── Supabase mock ──────────────────────────────────────────────────────────────
const chainable = { then: () => chainable, catch: () => chainable };
jest.mock("@/lib/supabase", () => ({
  supabase: {
    from: jest.fn(() => ({ upsert: jest.fn(() => chainable) })),
  },
}));

// ── NotificationService mock ───────────────────────────────────────────────────
const mockSendNotification = jest.fn(async () => {});
jest.mock("@/services/NotificationService", () => ({
  sendLocalNotification: (...args: unknown[]) => mockSendNotification(...args),
}));

// ── Helpers ────────────────────────────────────────────────────────────────────
function makeSession(
  overrides: Partial<{
    percentComplete: number;
    durationSeconds: number;
    currentStreak: number;
    bestStreak: number;
  }> = {},
) {
  return {
    percentComplete: overrides.percentComplete ?? 100,
    durationSeconds: overrides.durationSeconds ?? 600,
    streakResult: {
      currentStreak: overrides.currentStreak ?? 1,
      bestStreak: overrides.bestStreak ?? 1,
      isNewDay: true,
      milestoneMessage: null,
    },
  };
}

function makeGlobeSession(
  overrides: Partial<{
    percentComplete: number;
    durationSeconds: number;
    sessionLanguage: string;
    bilingualModeActive: boolean;
    vocabWordsHeardThisSession: number;
    sessionLanguageIsSecondary: boolean;
    childPrimaryLanguage: string;
    bilingualNightsCount: number;
    bilingualStreak: number;
    currentStreak: number;
  }> = {},
) {
  return {
    percentComplete: overrides.percentComplete ?? 100,
    durationSeconds: overrides.durationSeconds ?? 600,
    streakResult: {
      currentStreak: overrides.currentStreak ?? 1,
      bestStreak: 1,
      isNewDay: true,
      milestoneMessage: null,
    },
    sessionLanguage: overrides.sessionLanguage ?? "es",
    bilingualModeActive: overrides.bilingualModeActive ?? true,
    vocabWordsHeardThisSession: overrides.vocabWordsHeardThisSession ?? 0,
    sessionLanguageIsSecondary: overrides.sessionLanguageIsSecondary ?? true,
    childPrimaryLanguage: overrides.childPrimaryLanguage ?? "en",
    bilingualNightsCount: overrides.bilingualNightsCount ?? 0,
    bilingualStreak: overrides.bilingualStreak ?? 0,
  };
}

beforeEach(() => {
  mockExistingBadges = [];
  mockStoryCount = 0;
  mockWordCount = 0;
  mockExplorerCount = 0;
  mockDistinctLangs = 0;
  mockWordCollectionsTableExists = false;
  insertedBadges.length = 0;
  mockDb.getAllAsync.mockClear();
  mockDb.getFirstAsync.mockClear();
  mockDb.runAsync.mockClear();
  mockSendNotification.mockClear();
});

// ════════════════════════════════════════════════════════════════════════════════
// DREAM BADGES
// ════════════════════════════════════════════════════════════════════════════════

describe("evaluateDreamBadges — guard", () => {
  it("returns [] when percentComplete <= 50", async () => {
    const result = await evaluateDreamBadges("c1", "Alex", makeSession({ percentComplete: 50 }));
    expect(result).toEqual([]);
    expect(mockDb.getAllAsync).not.toHaveBeenCalled();
  });
});

describe("evaluateDreamBadges — first_dream", () => {
  it("awards first_dream when storiesCompleted >= 1", async () => {
    mockStoryCount = 1;
    const result = await evaluateDreamBadges("c1", "Alex", makeSession());
    expect(result.some((b) => b.badgeId === "first_dream")).toBe(true);
  });

  it("does NOT award when count is 0", async () => {
    mockStoryCount = 0;
    const result = await evaluateDreamBadges("c1", "Alex", makeSession());
    expect(result.some((b) => b.badgeId === "first_dream")).toBe(false);
  });
});

describe("evaluateDreamBadges — dream_keeper", () => {
  it("awards at streak >= 7", async () => {
    mockStoryCount = 1;
    const result = await evaluateDreamBadges("c1", "Alex", makeSession({ currentStreak: 7 }));
    expect(result.some((b) => b.badgeId === "dream_keeper")).toBe(true);
  });

  it("does NOT award at streak 6", async () => {
    mockStoryCount = 1;
    const result = await evaluateDreamBadges("c1", "Alex", makeSession({ currentStreak: 6 }));
    expect(result.some((b) => b.badgeId === "dream_keeper")).toBe(false);
  });
});

describe("evaluateDreamBadges — star_collector", () => {
  it("awards at storiesCompleted >= 10", async () => {
    mockStoryCount = 10;
    const result = await evaluateDreamBadges("c1", "Alex", makeSession());
    expect(result.some((b) => b.badgeId === "star_collector")).toBe(true);
  });
});

describe("evaluateDreamBadges — deep_dreamer", () => {
  it("awards at duration >= 1200 and percentComplete > 50", async () => {
    mockStoryCount = 1;
    const result = await evaluateDreamBadges(
      "c1",
      "Alex",
      makeSession({ durationSeconds: 1200, percentComplete: 80 }),
    );
    expect(result.some((b) => b.badgeId === "deep_dreamer")).toBe(true);
  });

  it("does NOT award at duration 1199", async () => {
    mockStoryCount = 1;
    const result = await evaluateDreamBadges(
      "c1",
      "Alex",
      makeSession({ durationSeconds: 1199, percentComplete: 80 }),
    );
    expect(result.some((b) => b.badgeId === "deep_dreamer")).toBe(false);
  });
});

describe("evaluateDreamBadges — bookshelf_full", () => {
  it("awards at storiesCompleted >= 25", async () => {
    mockStoryCount = 25;
    const result = await evaluateDreamBadges("c1", "Alex", makeSession());
    expect(result.some((b) => b.badgeId === "bookshelf_full")).toBe(true);
  });
});

describe("evaluateDreamBadges — dream_champion", () => {
  it("awards at streak >= 30", async () => {
    mockStoryCount = 1;
    const result = await evaluateDreamBadges("c1", "Alex", makeSession({ currentStreak: 30 }));
    expect(result.some((b) => b.badgeId === "dream_champion")).toBe(true);
  });
});

describe("evaluateDreamBadges — idempotency", () => {
  it("does NOT re-award badge already in DB", async () => {
    mockStoryCount = 1;
    mockExistingBadges = [{ badge_id: "first_dream", badge_type: "dream" }];
    const result = await evaluateDreamBadges("c1", "Alex", makeSession());
    expect(result.some((b) => b.badgeId === "first_dream")).toBe(false);
  });
});

describe("evaluateDreamBadges — badge shape", () => {
  it("returns correct BadgeAward shape with badgeType='dream'", async () => {
    mockStoryCount = 1;
    const result = await evaluateDreamBadges("c1", "Alex", makeSession());
    const badge = result.find((b) => b.badgeId === "first_dream");
    expect(badge).toMatchObject({
      badgeId: "first_dream",
      badgeName: "First Dream",
      icon: "⭐",
      badgeType: "dream",
    });
  });
});

describe("evaluateDreamBadges — notification", () => {
  it("fires local notification per new badge", async () => {
    mockStoryCount = 1;
    await evaluateDreamBadges("c1", "Alex", makeSession());
    expect(mockSendNotification).toHaveBeenCalledWith(
      expect.objectContaining({ title: "New Badge Earned! 🏆" }),
    );
  });
});

// ════════════════════════════════════════════════════════════════════════════════
// GLOBE TROTTER BADGES
// ════════════════════════════════════════════════════════════════════════════════

describe("evaluateGlobeTrotterBadges — guard", () => {
  it("returns [] when percentComplete <= 50", async () => {
    const result = await evaluateGlobeTrotterBadges(
      "c1",
      "Alex",
      makeGlobeSession({ percentComplete: 50 }),
    );
    expect(result).toEqual([]);
  });
});

describe("evaluateGlobeTrotterBadges — first_words", () => {
  it("does NOT award when word_collections table does not exist", async () => {
    mockWordCollectionsTableExists = false;
    const result = await evaluateGlobeTrotterBadges("c1", "Alex", makeGlobeSession());
    expect(result.some((b) => b.badgeId === "first_words")).toBe(false);
  });

  it("awards first_words when vocab count >= 10 and table exists", async () => {
    mockWordCollectionsTableExists = true;
    mockWordCount = 10;
    const result = await evaluateGlobeTrotterBadges("c1", "Alex", makeGlobeSession());
    expect(result.some((b) => b.badgeId === "first_words")).toBe(true);
  });

  it("does NOT award when vocab count is 9", async () => {
    mockWordCollectionsTableExists = true;
    mockWordCount = 9;
    const result = await evaluateGlobeTrotterBadges("c1", "Alex", makeGlobeSession());
    expect(result.some((b) => b.badgeId === "first_words")).toBe(false);
  });
});

describe("evaluateGlobeTrotterBadges — explorer", () => {
  it("awards explorer when secondary-language story exists", async () => {
    mockExplorerCount = 1;
    const result = await evaluateGlobeTrotterBadges("c1", "Alex", makeGlobeSession());
    expect(result.some((b) => b.badgeId === "explorer")).toBe(true);
  });

  it("does NOT award explorer when only primary-language stories exist", async () => {
    mockExplorerCount = 0;
    const result = await evaluateGlobeTrotterBadges("c1", "Alex", makeGlobeSession());
    expect(result.some((b) => b.badgeId === "explorer")).toBe(false);
  });
});

describe("evaluateGlobeTrotterBadges — bilingual_star", () => {
  it("awards bilingual_star when bilingualNightsCount >= 7", async () => {
    const result = await evaluateGlobeTrotterBadges(
      "c1",
      "Alex",
      makeGlobeSession({ bilingualNightsCount: 7 }),
    );
    expect(result.some((b) => b.badgeId === "bilingual_star")).toBe(true);
  });

  it("does NOT award when bilingualNightsCount is 6", async () => {
    const result = await evaluateGlobeTrotterBadges(
      "c1",
      "Alex",
      makeGlobeSession({ bilingualNightsCount: 6 }),
    );
    expect(result.some((b) => b.badgeId === "bilingual_star")).toBe(false);
  });
});

describe("evaluateGlobeTrotterBadges — world_dreamer", () => {
  it("awards world_dreamer when distinct languages >= 3", async () => {
    mockDistinctLangs = 3;
    const result = await evaluateGlobeTrotterBadges("c1", "Alex", makeGlobeSession());
    expect(result.some((b) => b.badgeId === "world_dreamer")).toBe(true);
  });

  it("does NOT award when distinct languages is 2", async () => {
    mockDistinctLangs = 2;
    const result = await evaluateGlobeTrotterBadges("c1", "Alex", makeGlobeSession());
    expect(result.some((b) => b.badgeId === "world_dreamer")).toBe(false);
  });
});

describe("evaluateGlobeTrotterBadges — global_champion", () => {
  it("awards global_champion when bilingualStreak >= 30", async () => {
    const result = await evaluateGlobeTrotterBadges(
      "c1",
      "Alex",
      makeGlobeSession({ bilingualStreak: 30 }),
    );
    expect(result.some((b) => b.badgeId === "global_champion")).toBe(true);
  });

  it("does NOT award when bilingualStreak is 29", async () => {
    const result = await evaluateGlobeTrotterBadges(
      "c1",
      "Alex",
      makeGlobeSession({ bilingualStreak: 29 }),
    );
    expect(result.some((b) => b.badgeId === "global_champion")).toBe(false);
  });
});

describe("evaluateGlobeTrotterBadges — idempotency", () => {
  it("does NOT re-award already-awarded Globe Trotter badge", async () => {
    mockExistingBadges = [{ badge_id: "explorer", badge_type: "globe_trotter" }];
    mockExplorerCount = 1;
    const result = await evaluateGlobeTrotterBadges("c1", "Alex", makeGlobeSession());
    expect(result.some((b) => b.badgeId === "explorer")).toBe(false);
  });
});

describe("evaluateGlobeTrotterBadges — badge shape", () => {
  it("returns correct BadgeAward shape with badgeType='globe_trotter' and celebrationLocale", async () => {
    mockExplorerCount = 1;
    const result = await evaluateGlobeTrotterBadges(
      "c1",
      "Alex",
      makeGlobeSession({ sessionLanguage: "es" }),
    );
    const badge = result.find((b) => b.badgeId === "explorer");
    expect(badge).toMatchObject({
      badgeId: "explorer",
      badgeName: "Explorer",
      badgeType: "globe_trotter",
      celebrationLocale: "es",
    });
  });
});

describe("evaluateGlobeTrotterBadges — multi-badge session", () => {
  it("awards multiple Globe Trotter badges in one session", async () => {
    mockExplorerCount = 1;
    mockDistinctLangs = 3;
    const result = await evaluateGlobeTrotterBadges(
      "c1",
      "Alex",
      makeGlobeSession({ bilingualNightsCount: 7, bilingualStreak: 30 }),
    );
    const ids = result.map((b) => b.badgeId);
    expect(ids).toContain("explorer");
    expect(ids).toContain("bilingual_star");
    expect(ids).toContain("world_dreamer");
    expect(ids).toContain("global_champion");
  });
});

// ════════════════════════════════════════════════════════════════════════════════
// readBadges
// ════════════════════════════════════════════════════════════════════════════════

describe("readBadges", () => {
  it("maps Dream badge rows correctly", async () => {
    mockDb.getAllAsync.mockResolvedValueOnce([
      { badge_id: "first_dream", badge_type: "dream", awarded_at: "2026-01-01T00:00:00.000Z" },
    ]);
    const result = await readBadges("c1");
    expect(result[0]).toMatchObject({
      badgeId: "first_dream",
      badgeName: "First Dream",
      badgeType: "dream",
    });
  });

  it("maps Globe Trotter badge rows correctly", async () => {
    mockDb.getAllAsync.mockResolvedValueOnce([
      { badge_id: "explorer", badge_type: "globe_trotter", awarded_at: "2026-01-01T00:00:00.000Z" },
    ]);
    const result = await readBadges("c1");
    expect(result[0]).toMatchObject({
      badgeId: "explorer",
      badgeName: "Explorer",
      badgeType: "globe_trotter",
    });
  });

  it("returns empty array when no badges", async () => {
    mockDb.getAllAsync.mockResolvedValueOnce([]);
    expect(await readBadges("c1")).toEqual([]);
  });
});
