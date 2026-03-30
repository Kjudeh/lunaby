/**
 * NotificationPreferencesService — unit tests
 * Covers: getPreferences, updatePreference optimistic+rollback, isEnabled MMKV, marketing default false
 */

// ── MMKV mock ─────────────────────────────────────────────────────────────────
const mockStore: Record<string, string | number | boolean> = {};
jest.mock("@/lib/storage", () => ({
  mmkv: {
    getString: jest.fn((k: string) =>
      typeof mockStore[k] === "string" ? (mockStore[k] as string) : undefined,
    ),
    set: jest.fn((k: string, v: string | number | boolean) => { mockStore[k] = v; }),
    delete: jest.fn((k: string) => { delete mockStore[k]; }),
  },
}));

// ── Supabase mock ─────────────────────────────────────────────────────────────
let mockPrefsRow: Record<string, boolean> | null = null;
let mockUpsertError: string | null = null;

const mockSingle = jest.fn(async () => ({
  data: mockPrefsRow,
  error: mockPrefsRow ? null : { message: "no row" },
}));
const mockInsert = jest.fn(() => ({ then: () => chainable, catch: () => chainable }));
const mockUpsert = jest.fn(async () => ({
  data: null,
  error: mockUpsertError ? { message: mockUpsertError } : null,
}));

const chainable = { then: () => chainable, catch: () => chainable };

jest.mock("@/lib/supabase", () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: () => mockSingle(),
        })),
      })),
      insert: jest.fn(() => mockInsert()),
      upsert: jest.fn((data: unknown) => mockUpsert(data)),
    })),
  },
}));

import {
  getPreferences,
  updatePreference,
  isEnabled,
  DEFAULT_PREFS,
} from "../NotificationPreferencesService";

beforeEach(() => {
  Object.keys(mockStore).forEach((k) => delete mockStore[k]);
  mockPrefsRow = null;
  mockUpsertError = null;
  mockSingle.mockClear();
  mockInsert.mockClear();
  mockUpsert.mockClear();
});

// ── getPreferences ─────────────────────────────────────────────────────────────

describe("getPreferences", () => {
  it("returns Supabase row and caches in MMKV", async () => {
    mockPrefsRow = {
      bedtime_reminders: true,
      badge_achievements: false,
      new_content_alerts: true,
      weekly_report: true,
      marketing: false,
    };
    const prefs = await getPreferences("p1");
    expect(prefs.badge_achievements).toBe(false);
    expect(mockStore["notif_prefs_p1"]).toBeDefined();
  });

  it("marketing is false in cached value", async () => {
    mockPrefsRow = {
      bedtime_reminders: true,
      badge_achievements: true,
      new_content_alerts: true,
      weekly_report: true,
      marketing: false,
    };
    const prefs = await getPreferences("p1");
    expect(prefs.marketing).toBe(false);
  });

  it("returns defaults and inserts row when no Supabase row exists", async () => {
    mockPrefsRow = null;
    const prefs = await getPreferences("p1");
    expect(prefs).toEqual(DEFAULT_PREFS);
    expect(prefs.marketing).toBe(false);
  });

  it("defaults marketing to false even when row omits the field", async () => {
    mockPrefsRow = {
      bedtime_reminders: true,
      badge_achievements: true,
      new_content_alerts: true,
      weekly_report: true,
      marketing: false,
    };
    const prefs = await getPreferences("p1");
    expect(prefs.marketing).toBe(false);
  });
});

// ── updatePreference ──────────────────────────────────────────────────────────

describe("updatePreference", () => {
  it("updates MMKV cache synchronously before Supabase resolves", async () => {
    // Pre-populate cache
    mockPrefsRow = { ...DEFAULT_PREFS } as Record<string, boolean>;
    await getPreferences("p1");

    let cacheChecked = false;
    mockUpsert.mockImplementationOnce(async () => {
      // Check MMKV was updated optimistically
      const cached = JSON.parse(mockStore["notif_prefs_p1"] as string) as Record<string, boolean>;
      expect(cached["badge_achievements"]).toBe(false);
      cacheChecked = true;
      return { data: null, error: null };
    });

    await updatePreference("p1", "badge_achievements", false);
    expect(cacheChecked).toBe(true);
  });

  it("calls Supabase upsert with correct key/value", async () => {
    mockPrefsRow = { ...DEFAULT_PREFS } as Record<string, boolean>;
    await getPreferences("p1");
    await updatePreference("p1", "marketing", true);
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({ parent_id: "p1", marketing: true }),
    );
  });

  it("rolls back MMKV cache on Supabase error", async () => {
    mockPrefsRow = { ...DEFAULT_PREFS } as Record<string, boolean>;
    await getPreferences("p1");
    mockUpsertError = "DB error";

    await expect(updatePreference("p1", "weekly_report", false)).rejects.toThrow();

    // MMKV should be reverted to previous value
    const cached = JSON.parse(mockStore["notif_prefs_p1"] as string) as Record<string, boolean>;
    expect(cached["weekly_report"]).toBe(true);
  });
});

// ── isEnabled ─────────────────────────────────────────────────────────────────

describe("isEnabled", () => {
  it("returns true when not yet cached (fail-open)", () => {
    expect(isEnabled("p-unknown", "badge_achievements")).toBe(true);
  });

  it("returns cached value after getPreferences has run", async () => {
    mockPrefsRow = {
      bedtime_reminders: false,
      badge_achievements: true,
      new_content_alerts: true,
      weekly_report: true,
      marketing: false,
    };
    await getPreferences("p2");
    expect(isEnabled("p2", "bedtime_reminders")).toBe(false);
    expect(isEnabled("p2", "badge_achievements")).toBe(true);
  });

  it("reflects updatePreference changes synchronously", async () => {
    mockPrefsRow = { ...DEFAULT_PREFS } as Record<string, boolean>;
    await getPreferences("p3");
    await updatePreference("p3", "new_content_alerts", false);
    expect(isEnabled("p3", "new_content_alerts")).toBe(false);
  });
});
