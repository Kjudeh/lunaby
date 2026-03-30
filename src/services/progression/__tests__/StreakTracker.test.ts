/**
 * StreakTracker unit tests — covers all scenario branches, edge cases, and milestones.
 */

const mockRunAsync = jest.fn().mockResolvedValue(undefined);
const mockGetFirstAsync = jest.fn().mockResolvedValue(null);
const mockExecAsync = jest.fn().mockResolvedValue(undefined);
const mockWithTransactionAsync = jest.fn();

jest.mock("expo-sqlite", () => ({
  openDatabaseAsync: jest.fn(() =>
    Promise.resolve({
      execAsync: mockExecAsync,
      getFirstAsync: (...args: unknown[]) => mockGetFirstAsync(...args),
      runAsync: (...args: unknown[]) => mockRunAsync(...args),
      withTransactionAsync: (...args: unknown[]) =>
        mockWithTransactionAsync(...args),
    }),
  ),
}));

const chainable = { then: () => chainable, catch: () => chainable };
jest.mock("@/lib/supabase", () => ({
  supabase: {
    from: () => ({ upsert: () => chainable }),
  },
}));

import {
  recordListeningSession,
  readStreak,
} from "../StreakTracker";

// Helper: make withTransactionAsync call its callback with the real db methods
function setupTransaction(rowData: {
  current_streak: number | null;
  best_streak: number | null;
  last_streak_date: string | null;
} | null) {
  mockGetFirstAsync.mockResolvedValue(rowData);
  mockWithTransactionAsync.mockImplementation(async (cb: () => Promise<void>) => {
    await cb();
  });
}

function localDateStr(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function yesterday(): Date {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d;
}

function twoDaysAgo(): Date {
  const d = new Date();
  d.setDate(d.getDate() - 2);
  return d;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockExecAsync.mockResolvedValue(undefined);
  mockWithTransactionAsync.mockImplementation(async (cb: () => Promise<void>) => {
    await cb();
  });
});

describe("StreakTracker — <50% guard", () => {
  it("returns unchanged streak without writing when percentComplete <= 50", async () => {
    mockGetFirstAsync.mockResolvedValue({
      current_streak: 5,
      best_streak: 10,
      last_streak_date: localDateStr(yesterday()),
    });
    const result = await recordListeningSession("child-1", 50);
    expect(result.currentStreak).toBe(5);
    expect(result.milestoneReached).toBeNull();
    expect(mockRunAsync).not.toHaveBeenCalled();
  });

  it("returns 0 streak with no writes when percentComplete is 0 and no prior data", async () => {
    mockGetFirstAsync.mockResolvedValue(null);
    const result = await recordListeningSession("child-1", 0);
    expect(result.currentStreak).toBe(0);
    expect(mockRunAsync).not.toHaveBeenCalled();
  });
});

describe("StreakTracker — first session", () => {
  it("sets currentStreak to 1 on first ever session", async () => {
    setupTransaction(null);
    const result = await recordListeningSession("child-1", 100);
    expect(result.currentStreak).toBe(1);
    expect(result.bestStreak).toBe(1);
  });

  it("writes streak=1, best=1 to SQLite", async () => {
    setupTransaction(null);
    await recordListeningSession("child-1", 100);
    expect(mockRunAsync).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE child_profiles"),
      expect.arrayContaining([1, 1]),
    );
  });
});

describe("StreakTracker — consecutive nights", () => {
  it("increments streak when last_streak_date was yesterday", async () => {
    setupTransaction({
      current_streak: 3,
      best_streak: 5,
      last_streak_date: localDateStr(yesterday()),
    });
    const result = await recordListeningSession("child-1", 100);
    expect(result.currentStreak).toBe(4);
  });

  it("updates best_streak when new streak exceeds it", async () => {
    setupTransaction({
      current_streak: 5,
      best_streak: 5,
      last_streak_date: localDateStr(yesterday()),
    });
    const result = await recordListeningSession("child-1", 100);
    expect(result.currentStreak).toBe(6);
    expect(result.bestStreak).toBe(6);
  });

  it("keeps existing best_streak if new streak is lower", async () => {
    setupTransaction({
      current_streak: 2,
      best_streak: 10,
      last_streak_date: localDateStr(yesterday()),
    });
    const result = await recordListeningSession("child-1", 100);
    expect(result.currentStreak).toBe(3);
    expect(result.bestStreak).toBe(10);
  });
});

describe("StreakTracker — missed night reset", () => {
  it("resets streak to 1 when last date was 2+ days ago", async () => {
    setupTransaction({
      current_streak: 7,
      best_streak: 7,
      last_streak_date: localDateStr(twoDaysAgo()),
    });
    const result = await recordListeningSession("child-1", 100);
    expect(result.currentStreak).toBe(1);
    expect(result.bestStreak).toBe(7); // best preserved
  });

  it("resets streak to 1 when last_streak_date is null (no history)", async () => {
    setupTransaction({
      current_streak: 0,
      best_streak: 0,
      last_streak_date: null,
    });
    const result = await recordListeningSession("child-1", 75);
    expect(result.currentStreak).toBe(1);
  });
});

describe("StreakTracker — same-day deduplication", () => {
  it("returns unchanged streak if already recorded today", async () => {
    const todayStr = localDateStr(new Date());
    setupTransaction({
      current_streak: 4,
      best_streak: 8,
      last_streak_date: todayStr,
    });
    const result = await recordListeningSession("child-1", 100);
    expect(result.currentStreak).toBe(4);
    expect(mockRunAsync).not.toHaveBeenCalledWith(
      expect.stringContaining("UPDATE child_profiles"),
      expect.anything(),
    );
  });
});

describe("StreakTracker — milestone detection", () => {
  it("returns milestone 3 when streak reaches 3", async () => {
    setupTransaction({
      current_streak: 2,
      best_streak: 2,
      last_streak_date: localDateStr(yesterday()),
    });
    const result = await recordListeningSession("child-1", 100);
    expect(result.currentStreak).toBe(3);
    expect(result.milestoneReached).toBe(3);
  });

  it("returns milestone 7 when streak reaches 7", async () => {
    setupTransaction({
      current_streak: 6,
      best_streak: 6,
      last_streak_date: localDateStr(yesterday()),
    });
    const result = await recordListeningSession("child-1", 100);
    expect(result.milestoneReached).toBe(7);
  });

  it("returns milestone 14 when streak reaches 14", async () => {
    setupTransaction({
      current_streak: 13,
      best_streak: 13,
      last_streak_date: localDateStr(yesterday()),
    });
    const result = await recordListeningSession("child-1", 100);
    expect(result.milestoneReached).toBe(14);
  });

  it("returns milestone 30 when streak reaches 30", async () => {
    setupTransaction({
      current_streak: 29,
      best_streak: 29,
      last_streak_date: localDateStr(yesterday()),
    });
    const result = await recordListeningSession("child-1", 100);
    expect(result.milestoneReached).toBe(30);
  });

  it("returns null when streak is not a milestone (e.g. 5)", async () => {
    setupTransaction({
      current_streak: 4,
      best_streak: 4,
      last_streak_date: localDateStr(yesterday()),
    });
    const result = await recordListeningSession("child-1", 100);
    expect(result.milestoneReached).toBeNull();
  });
});

describe("StreakTracker — readStreak", () => {
  it("returns currentStreak and bestStreak from SQLite", async () => {
    mockGetFirstAsync.mockResolvedValue({
      current_streak: 5,
      best_streak: 12,
      last_streak_date: "2026-03-18",
    });
    const result = await readStreak("child-1");
    expect(result.currentStreak).toBe(5);
    expect(result.bestStreak).toBe(12);
  });

  it("returns zeros when no row found", async () => {
    mockGetFirstAsync.mockResolvedValue(null);
    const result = await readStreak("child-1");
    expect(result.currentStreak).toBe(0);
    expect(result.bestStreak).toBe(0);
  });
});
