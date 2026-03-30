/**
 * SleepEventService tests
 */

const mockDb = {
  runAsync: jest.fn(),
};

jest.mock("expo-sqlite", () => ({
  openDatabaseAsync: jest.fn(),
}));

const mockSupabaseInsert = jest.fn().mockResolvedValue({ error: null });
jest.mock("@/lib/supabase", () => ({
  supabase: {
    from: jest.fn(() => ({ insert: mockSupabaseInsert })),
  },
}));

import * as SleepEventService from "../SleepEventService";

const BASE_EVENT = {
  childId: "child-123",
  storyId: "story-001",
  completedAt: "2026-03-18T10:00:00.000Z",
  positionAtStop: 720,
  duration: 720,
  didComplete: true,
};

beforeEach(() => {
  jest.clearAllMocks();
  // Restore mock implementations after clearAllMocks
  mockDb.runAsync.mockResolvedValue({ lastInsertRowId: 1, changes: 1 });
  mockSupabaseInsert.mockResolvedValue({ error: null });
  const { openDatabaseAsync } = jest.requireMock("expo-sqlite") as {
    openDatabaseAsync: jest.Mock;
  };
  openDatabaseAsync.mockResolvedValue(mockDb);
});

describe("SleepEventService.record()", () => {
  it("inserts a row into local SQLite", async () => {
    await SleepEventService.record(BASE_EVENT);
    expect(mockDb.runAsync).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO sleep_events"),
      expect.any(Array),
    );
  });

  it("calls syncToSupabase when Supabase succeeds", async () => {
    await SleepEventService.record(BASE_EVENT);
    expect(mockSupabaseInsert).toHaveBeenCalled();
  });

  it("still writes to SQLite when Supabase throws (offline)", async () => {
    mockSupabaseInsert.mockRejectedValueOnce(new Error("network error"));
    await SleepEventService.record(BASE_EVENT);
    // SQLite write must still succeed
    expect(mockDb.runAsync).toHaveBeenCalled();
  });
});

describe("SleepEventService.syncToSupabase()", () => {
  it("calls supabase.from('sleep_events').insert with correct payload", async () => {
    await SleepEventService.syncToSupabase(BASE_EVENT);
    const { supabase } = jest.requireMock("@/lib/supabase");
    expect(supabase.from).toHaveBeenCalledWith("sleep_events");
    expect(mockSupabaseInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        child_id: "child-123",
        story_id: "story-001",
        did_complete: true,
      }),
    );
  });

  it("throws when Supabase returns an error", async () => {
    mockSupabaseInsert.mockResolvedValueOnce({
      error: { message: "RLS violation" },
    });
    await expect(SleepEventService.syncToSupabase(BASE_EVENT)).rejects.toThrow(
      "RLS violation",
    );
  });
});
