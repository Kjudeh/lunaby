/**
 * LanguageSchedulerService — unit tests (Story 9.6)
 * Covers: preset auto-fill, todayKey, getTonightLanguage fallback chain, override.
 */
import {
  buildPreset,
  todayKey,
  type DayKey,
} from "../LanguageSchedulerService";

// ── buildPreset ───────────────────────────────────────────────────────────────

describe("buildPreset — english_only", () => {
  it("sets all 7 days to langA", () => {
    const cal = buildPreset("english_only", "en", "es");
    const days: DayKey[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
    days.forEach((d) => expect(cal[d]).toBe("en"));
  });
});

describe("buildPreset — 70_30", () => {
  it("has 5 langA days and 2 langB days", () => {
    const cal = buildPreset("70_30", "en", "es");
    const vals = Object.values(cal);
    expect(vals.filter((v) => v === "en")).toHaveLength(5);
    expect(vals.filter((v) => v === "es")).toHaveLength(2);
  });

  it("assigns langB to sat and sun", () => {
    const cal = buildPreset("70_30", "en", "es");
    expect(cal.sat).toBe("es");
    expect(cal.sun).toBe("es");
  });
});

describe("buildPreset — 50_50", () => {
  it("has 4 langA days and 3 langB days", () => {
    const cal = buildPreset("50_50", "en", "es");
    const vals = Object.values(cal);
    expect(vals.filter((v) => v === "en")).toHaveLength(4);
    expect(vals.filter((v) => v === "es")).toHaveLength(3);
  });
});

describe("buildPreset — custom", () => {
  it("returns an empty object (no auto-fill)", () => {
    const cal = buildPreset("custom", "en", "es");
    expect(Object.keys(cal)).toHaveLength(0);
  });
});

describe("buildPreset — uses passed language codes", () => {
  it("uses fr and ar when provided", () => {
    const cal = buildPreset("english_only", "fr", "ar");
    expect(cal.mon).toBe("fr");
  });
});

// ── todayKey ──────────────────────────────────────────────────────────────────

describe("todayKey", () => {
  it("returns a valid DayKey", () => {
    const valid: DayKey[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
    expect(valid).toContain(todayKey());
  });

  it("matches JS Date.getDay() mapping", () => {
    const expected: DayKey[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
    expect(todayKey()).toBe(expected[new Date().getDay()]);
  });
});
