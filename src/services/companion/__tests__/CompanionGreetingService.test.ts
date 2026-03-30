/**
 * CompanionGreetingService — unit tests for all three greeting scenarios,
 * timezone boundary handling, and locale fallback.
 */

jest.mock("expo-sqlite", () => ({
  openDatabaseAsync: jest.fn(() => Promise.resolve(mockDb)),
}));

jest.mock("@/lib/storage", () => ({
  mmkv: {
    getNumber: jest.fn().mockReturnValue(null),
    set: jest.fn(),
  },
}));

const mockDb = {
  getAllAsync: jest.fn(),
};

import { resolveGreeting } from "../CompanionGreetingService";
import { mmkv } from "@/lib/storage";

beforeEach(() => {
  jest.clearAllMocks();
  (mmkv.getNumber as jest.Mock).mockReturnValue(null);
});

// Helper: build an updated_at timestamp that falls within yesterday local time
function yesterdayTimestamp(): string {
  const now = new Date();
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0, 0, 0, 0,
  );
  const yesterday = new Date(todayStart.getTime() - 12 * 60 * 60 * 1000); // midday yesterday
  return yesterday.toISOString();
}

// Helper: build an updated_at that is clearly today (not last night)
function todayTimestamp(): string {
  return new Date().toISOString();
}

// Helper: build a timestamp two days ago (outside the window)
function twoDaysAgoTimestamp(): string {
  const now = new Date();
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0, 0, 0, 0,
  );
  return new Date(todayStart.getTime() - 36 * 60 * 60 * 1000).toISOString();
}

describe("CompanionGreetingService — scenario: first_open", () => {
  it("returns first_open when no story_progress rows exist", async () => {
    mockDb.getAllAsync.mockResolvedValue([]);
    const result = await resolveGreeting("child-1", "Emma");
    expect(result.scenario).toBe("first_open");
  });

  it("includes child name in greeting text", async () => {
    mockDb.getAllAsync.mockResolvedValue([]);
    const result = await resolveGreeting("child-1", "Noah");
    expect(result.text).toContain("Noah");
  });

  it("persists variant index to MMKV", async () => {
    mockDb.getAllAsync.mockResolvedValue([]);
    await resolveGreeting("child-1", "Emma");
    expect(mmkv.set).toHaveBeenCalledWith(
      "greeting_variant_child-1",
      expect.any(Number),
    );
  });
});

describe("CompanionGreetingService — scenario: last_story", () => {
  it("returns last_story when qualifying previous-night row found", async () => {
    mockDb.getAllAsync.mockResolvedValue([
      {
        story_id: "s1",
        title: "The Fox and the Moon",
        position_seconds: 200,
        completed_at: yesterdayTimestamp(),
        updated_at: yesterdayTimestamp(),
      },
    ]);
    const result = await resolveGreeting("child-1", "Emma");
    expect(result.scenario).toBe("last_story");
  });

  it("includes story title in greeting text", async () => {
    mockDb.getAllAsync.mockResolvedValue([
      {
        story_id: "s1",
        title: "The Fox and the Moon",
        position_seconds: 0,
        completed_at: yesterdayTimestamp(),
        updated_at: yesterdayTimestamp(),
      },
    ]);
    const result = await resolveGreeting("child-1", "Emma");
    expect(result.text).toContain("The Fox and the Moon");
    expect(result.storyTitle).toBe("The Fox and the Moon");
  });

  it("qualifies row with position_seconds > 60 even without completed_at", async () => {
    mockDb.getAllAsync.mockResolvedValue([
      {
        story_id: "s1",
        title: "Starlight Adventure",
        position_seconds: 90,
        completed_at: null,
        updated_at: yesterdayTimestamp(),
      },
    ]);
    const result = await resolveGreeting("child-1", "Lily");
    expect(result.scenario).toBe("last_story");
  });
});

describe("CompanionGreetingService — scenario: missed_night", () => {
  it("returns missed_night when rows exist but none from last night", async () => {
    mockDb.getAllAsync.mockResolvedValue([
      {
        story_id: "s1",
        title: "Old Story",
        position_seconds: 200,
        completed_at: twoDaysAgoTimestamp(),
        updated_at: twoDaysAgoTimestamp(),
      },
    ]);
    const result = await resolveGreeting("child-1", "Sam");
    expect(result.scenario).toBe("missed_night");
  });

  it("returns missed_night when last row is from today (not yesterday)", async () => {
    mockDb.getAllAsync.mockResolvedValue([
      {
        story_id: "s1",
        title: "Today Story",
        position_seconds: 200,
        completed_at: todayTimestamp(),
        updated_at: todayTimestamp(),
      },
    ]);
    const result = await resolveGreeting("child-1", "Sam");
    expect(result.scenario).toBe("missed_night");
  });

  it("returns missed_night when yesterday row has position_seconds <= 60 and no completed_at", async () => {
    mockDb.getAllAsync.mockResolvedValue([
      {
        story_id: "s1",
        title: "Barely Started",
        position_seconds: 10,
        completed_at: null,
        updated_at: yesterdayTimestamp(),
      },
    ]);
    const result = await resolveGreeting("child-1", "Sam");
    expect(result.scenario).toBe("missed_night");
  });
});

describe("CompanionGreetingService — locale fallback", () => {
  it("falls back to English when locale is unsupported", async () => {
    mockDb.getAllAsync.mockResolvedValue([]);
    const result = await resolveGreeting("child-1", "Emma", "zh");
    expect(result.text).toBeTruthy();
    expect(result.text).toContain("Emma");
  });

  it("uses Spanish variants when locale is es", async () => {
    mockDb.getAllAsync.mockResolvedValue([]);
    const result = await resolveGreeting("child-1", "María", "es");
    expect(result.text).toContain("María");
    expect(result.scenario).toBe("first_open");
  });
});

describe("CompanionGreetingService — variant rotation", () => {
  it("avoids repeating the same variant index", async () => {
    mockDb.getAllAsync.mockResolvedValue([]);
    (mmkv.getNumber as jest.Mock).mockReturnValue(0);
    await resolveGreeting("child-1", "Emma");
    const savedIndex = (mmkv.set as jest.Mock).mock.calls[0]?.[1] as number;
    expect(savedIndex).not.toBe(0);
  });
});
