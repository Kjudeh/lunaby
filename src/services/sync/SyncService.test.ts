/**
 * SyncService tests
 */

jest.mock("expo-sqlite", () => ({
  openDatabaseAsync: jest.fn(),
}));

const mockUpsert = jest.fn().mockResolvedValue({ error: null });
jest.mock("@/lib/supabase", () => ({
  supabase: {
    from: jest.fn(() => ({
      upsert: mockUpsert,
    })),
  },
}));

import * as SyncService from "./SyncService";

function getSqlite() {
  return jest.requireMock("expo-sqlite") as {
    openDatabaseAsync: jest.Mock;
  };
}

function makeDb(overrides: Partial<{
  execAsync: jest.Mock;
  runAsync: jest.Mock;
  getAllAsync: jest.Mock;
}> = {}) {
  return {
    execAsync: jest.fn().mockResolvedValue(undefined),
    runAsync: jest.fn().mockResolvedValue({ changes: 1 }),
    getAllAsync: jest.fn().mockResolvedValue([]),
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("SyncService.queueProgressSync()", () => {
  it("inserts a record into the sync_queue table", async () => {
    const db = makeDb();
    getSqlite().openDatabaseAsync.mockResolvedValue(db);

    await SyncService.queueProgressSync({
      storyId: "s1",
      profileId: "p1",
      positionSeconds: 42,
    });

    expect(db.runAsync).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO sync_queue"),
      expect.arrayContaining(["story_progress", expect.stringContaining("s1")]),
    );
  });
});

describe("SyncService.processSyncQueue()", () => {
  it("upserts pending items to Supabase and deletes them", async () => {
    const pendingItem = {
      id: 1,
      type: "story_progress",
      payload: JSON.stringify({ storyId: "s1", profileId: "p1", positionSeconds: 42 }),
      retries: 0,
    };
    const db = makeDb({ getAllAsync: jest.fn().mockResolvedValue([pendingItem]) });
    getSqlite().openDatabaseAsync.mockResolvedValue(db);

    await SyncService.processSyncQueue();

    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({ story_id: "s1", profile_id: "p1" }),
    );
    expect(db.runAsync).toHaveBeenCalledWith(
      expect.stringContaining("DELETE FROM sync_queue WHERE id"),
      expect.arrayContaining([1]),
    );
  });

  it("increments retries and keeps item when Supabase returns error", async () => {
    mockUpsert.mockResolvedValueOnce({ error: { message: "network error" } });
    const pendingItem = {
      id: 2,
      type: "story_progress",
      payload: JSON.stringify({ storyId: "s1", profileId: "p1", positionSeconds: 10 }),
      retries: 0,
    };
    const db = makeDb({ getAllAsync: jest.fn().mockResolvedValue([pendingItem]) });
    getSqlite().openDatabaseAsync.mockResolvedValue(db);

    await SyncService.processSyncQueue();

    expect(db.runAsync).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE sync_queue SET retries"),
      expect.arrayContaining([2]),
    );
  });

  it("purges items that exceed max retry count", async () => {
    const db = makeDb({ getAllAsync: jest.fn().mockResolvedValue([]) });
    getSqlite().openDatabaseAsync.mockResolvedValue(db);

    await SyncService.processSyncQueue();

    expect(db.runAsync).toHaveBeenCalledWith(
      expect.stringContaining("DELETE FROM sync_queue WHERE retries"),
      expect.any(Array),
    );
  });
});
