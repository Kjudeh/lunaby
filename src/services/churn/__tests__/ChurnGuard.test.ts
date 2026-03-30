/**
 * ChurnGuard — unit tests
 * Covers: first launch, < 5 days, exactly 5 days, > 5 days,
 *         already shown (episode flag), reset on return, recordAppOpen
 */

const mockStore: Record<string, string | number | boolean> = {};

jest.mock("@/lib/storage", () => ({
  mmkv: {
    getString: jest.fn((k: string) =>
      typeof mockStore[k] === "string" ? (mockStore[k] as string) : undefined,
    ),
    set: jest.fn((k: string, v: string | number | boolean) => {
      mockStore[k] = v;
    }),
    delete: jest.fn((k: string) => {
      delete mockStore[k];
    }),
  },
}));

import {
  shouldShowChurnScreen,
  markChurnScreenShown,
  resetChurnEpisode,
  recordAppOpen,
  differenceInCalendarDays,
} from "../ChurnGuard";

function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

beforeEach(() => {
  Object.keys(mockStore).forEach((k) => delete mockStore[k]);
});

// ── differenceInCalendarDays ───────────────────────────────────────────────────

describe("differenceInCalendarDays", () => {
  it("returns 0 for same day", () => {
    const now = new Date(2026, 2, 19, 10, 0, 0);
    const same = new Date(2026, 2, 19, 23, 59, 59);
    expect(differenceInCalendarDays(same, now)).toBe(0);
  });

  it("returns 1 for next calendar day regardless of hours", () => {
    const past = new Date(2026, 2, 18, 23, 59);
    const now = new Date(2026, 2, 19, 0, 1);
    expect(differenceInCalendarDays(now, past)).toBe(1);
  });

  it("returns 5 for exactly 5 calendar days", () => {
    const past = new Date(2026, 2, 14, 12, 0);
    const now = new Date(2026, 2, 19, 12, 0);
    expect(differenceInCalendarDays(now, past)).toBe(5);
  });
});

// ── shouldShowChurnScreen ─────────────────────────────────────────────────────

describe("shouldShowChurnScreen — first launch", () => {
  it("returns false when last_opened_at is absent", () => {
    expect(shouldShowChurnScreen()).toBe(false);
  });
});

describe("shouldShowChurnScreen — gap < 5 days", () => {
  it("returns false when gap is 0 days", () => {
    mockStore["last_opened_at"] = daysAgo(0);
    expect(shouldShowChurnScreen()).toBe(false);
  });

  it("returns false when gap is 4 days", () => {
    mockStore["last_opened_at"] = daysAgo(4);
    expect(shouldShowChurnScreen()).toBe(false);
  });
});

describe("shouldShowChurnScreen — gap >= 5 days", () => {
  it("returns true when gap is exactly 5 days", () => {
    mockStore["last_opened_at"] = daysAgo(5);
    expect(shouldShowChurnScreen()).toBe(true);
  });

  it("returns true when gap is 10 days", () => {
    mockStore["last_opened_at"] = daysAgo(10);
    expect(shouldShowChurnScreen()).toBe(true);
  });
});

describe("shouldShowChurnScreen — episode already shown", () => {
  it("returns false when churn_episode_shown is set, even after 5 days", () => {
    mockStore["last_opened_at"] = daysAgo(7);
    mockStore["churn_episode_shown"] = "true";
    expect(shouldShowChurnScreen()).toBe(false);
  });
});

describe("shouldShowChurnScreen — invalid stored date", () => {
  it("returns false when last_opened_at is not a valid ISO string", () => {
    mockStore["last_opened_at"] = "not-a-date";
    expect(shouldShowChurnScreen()).toBe(false);
  });
});

// ── markChurnScreenShown ──────────────────────────────────────────────────────

describe("markChurnScreenShown", () => {
  it("sets churn_episode_shown so subsequent calls return false", () => {
    mockStore["last_opened_at"] = daysAgo(6);
    expect(shouldShowChurnScreen()).toBe(true);
    markChurnScreenShown();
    expect(shouldShowChurnScreen()).toBe(false);
  });
});

// ── resetChurnEpisode ─────────────────────────────────────────────────────────

describe("resetChurnEpisode", () => {
  it("clears churn_episode_shown so next lapse triggers the screen again", () => {
    mockStore["last_opened_at"] = daysAgo(7);
    markChurnScreenShown();
    expect(shouldShowChurnScreen()).toBe(false);

    resetChurnEpisode();
    expect(shouldShowChurnScreen()).toBe(true);
  });
});

// ── recordAppOpen ─────────────────────────────────────────────────────────────

describe("recordAppOpen", () => {
  it("writes current ISO timestamp to MMKV last_opened_at", () => {
    const before = Date.now();
    recordAppOpen();
    const stored = mockStore["last_opened_at"] as string;
    expect(typeof stored).toBe("string");
    expect(new Date(stored).getTime()).toBeGreaterThanOrEqual(before);
  });

  it("accepts a custom date argument", () => {
    const custom = new Date(2026, 0, 1, 12, 0, 0);
    recordAppOpen(custom);
    expect(mockStore["last_opened_at"]).toBe(custom.toISOString());
  });
});
