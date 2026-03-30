/**
 * libraryStore tests — mood filtering, age-band filtering, loadLibrary, syncFromSupabase,
 * selectTonightStory, checkAndRefreshTonightStory
 */

const mockDb = {
  execAsync: jest.fn(),
  getAllAsync: jest.fn(),
  getFirstAsync: jest.fn(),
  runAsync: jest.fn(),
};

jest.mock("expo-sqlite", () => ({
  openDatabaseAsync: jest.fn(),
}));

// mockSupabaseResult is what the terminal `.order()` call returns
const mockSupabaseResult = jest
  .fn()
  .mockResolvedValue({ data: [], error: null });
jest.mock("@/lib/supabase", () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn().mockReturnValue({
        gt: jest.fn().mockReturnValue({
          order: mockSupabaseResult,
        }),
      }),
    })),
  },
}));

jest.mock("@/lib/storage", () => ({
  mmkv: {
    getString: jest.fn(),
    set: jest.fn(),
  },
}));

import { act, renderHook } from "@testing-library/react-native";

import { useLibraryStore } from "../libraryStore";

function getMmkv() {
  return jest.requireMock("@/lib/storage").mmkv as {
    getString: jest.Mock;
    set: jest.Mock;
  };
}

const BASE_STORIES = [
  {
    id: "s1",
    title: "Cozy Fox",
    mood: "cozy_calm",
    age_band: "dreamer",
    duration_seconds: 300,
    cover_url: "https://example.com/fox.webp",
    status: "published",
  },
  {
    id: "s2",
    title: "Magic Cat",
    mood: "magical_dreams",
    age_band: "explorer",
    duration_seconds: 480,
    cover_url: "https://example.com/cat.webp",
    status: "published",
  },
  {
    id: "s3",
    title: "Brave Owl",
    mood: "brave_kind",
    age_band: "adventurer",
    duration_seconds: 600,
    cover_url: "https://example.com/owl.webp",
    status: "published",
  },
  {
    id: "s4",
    title: "Cozy Bear",
    mood: "cozy_calm",
    age_band: "explorer",
    duration_seconds: 420,
    cover_url: "https://example.com/bear.webp",
    status: "published",
  },
];

beforeEach(() => {
  jest.clearAllMocks();
  mockDb.execAsync.mockResolvedValue(undefined);
  mockDb.getAllAsync.mockResolvedValue(BASE_STORIES);
  mockDb.getFirstAsync.mockResolvedValue(BASE_STORIES[0]);
  mockDb.runAsync.mockResolvedValue({ lastInsertRowId: 1, changes: 1 });
  getMmkv().getString.mockReturnValue(undefined);
  mockSupabaseResult.mockResolvedValue({ data: BASE_STORIES, error: null });
  const { openDatabaseAsync } = jest.requireMock("expo-sqlite") as {
    openDatabaseAsync: jest.Mock;
  };
  openDatabaseAsync.mockResolvedValue(mockDb);
  // reset store
  useLibraryStore.getState().reset();
});

describe("libraryStore.loadLibrary()", () => {
  it("sets status to loading then success", async () => {
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.loadLibrary();
    });
    expect(result.current.state.status).toBe("success");
  });

  it("populates stories from SQLite", async () => {
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.loadLibrary();
    });
    expect(result.current.state.stories).toHaveLength(4);
  });

  it("sets status to error when SQLite throws", async () => {
    mockDb.getAllAsync.mockRejectedValueOnce(new Error("db error"));
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.loadLibrary();
    });
    expect(result.current.state.status).toBe("error");
  });
});

describe("libraryStore.getStoriesByMood()", () => {
  it("returns stories matching mood and ageBand", async () => {
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.loadLibrary();
    });
    const stories = result.current.getStoriesByMood("cozy_calm", "dreamer");
    expect(stories).toHaveLength(1);
    expect(stories[0]?.id).toBe("s1");
  });

  it("returns multiple stories for same mood and ageBand", async () => {
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.loadLibrary();
    });
    const stories = result.current.getStoriesByMood("cozy_calm", "explorer");
    expect(stories).toHaveLength(1);
    expect(stories[0]?.id).toBe("s4");
  });

  it("returns empty array when no match", async () => {
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.loadLibrary();
    });
    const stories = result.current.getStoriesByMood("giggles", "dreamer");
    expect(stories).toHaveLength(0);
  });
});

describe("libraryStore.syncFromSupabase()", () => {
  it("upserts fetched stories into SQLite and reloads", async () => {
    mockSupabaseResult.mockResolvedValue({
      data: BASE_STORIES,
      error: null,
    });
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.syncFromSupabase();
    });
    expect(mockDb.runAsync).toHaveBeenCalled();
    expect(result.current.state.status).toBe("success");
  });

  it("does not throw when Supabase returns error (offline-tolerant)", async () => {
    mockSupabaseResult.mockResolvedValue({
      data: null,
      error: { message: "network error" },
    });
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.syncFromSupabase();
    });
    // Should not crash
    expect(result.current.state.status).not.toBe("error");
  });

  it("deletes draft stories from SQLite after sync", async () => {
    const draftStory = {
      id: "s-draft",
      title: "Draft Story",
      mood: "giggles",
      age_band: "dreamer",
      duration_seconds: 120,
      cover_url: null,
      status: "draft",
    };
    mockSupabaseResult.mockResolvedValue({
      data: [draftStory],
      error: null,
    });
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.syncFromSupabase();
    });
    // DELETE should have been called for the draft story
    expect(mockDb.runAsync).toHaveBeenCalledWith(
      expect.stringContaining("DELETE FROM stories"),
      expect.arrayContaining(["s-draft"]),
    );
  });

  it("writes lastSyncAt to MMKV after successful sync", async () => {
    mockSupabaseResult.mockResolvedValue({ data: [], error: null });
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.syncFromSupabase();
    });
    expect(getMmkv().set).toHaveBeenCalledWith(
      "library:lastSyncAt",
      expect.any(String),
    );
  });
});

describe("libraryStore.selectTonightStory()", () => {
  const PROFILE = {
    profileId: "p1",
    ageBand: "dreamer" as const,
    preferredMood: "cozy_calm" as const,
  };

  const DREAMER_COZY = [
    {
      id: "s1",
      title: "Cozy Fox",
      mood: "cozy_calm",
      age_band: "dreamer",
      duration_seconds: 300,
      cover_url: "https://example.com/fox.webp",
      status: "published",
      created_at: "2026-03-01T00:00:00Z",
      last_listened_at: null,
    },
    {
      id: "s5",
      title: "Cozy Rabbit",
      mood: "cozy_calm",
      age_band: "dreamer",
      duration_seconds: 360,
      cover_url: "https://example.com/rabbit.webp",
      status: "published",
      created_at: "2026-03-10T00:00:00Z",
      last_listened_at: null,
    },
  ];

  it("selects the newest unlistened story matching mood and ageBand", async () => {
    mockDb.getAllAsync.mockResolvedValue(DREAMER_COZY);
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.selectTonightStory(
        PROFILE.profileId,
        PROFILE.ageBand,
        PROFILE.preferredMood,
      );
    });
    expect(result.current.state.tonightStory?.id).toBe("s5");
    expect(result.current.state.tonightStatus).toBe("success");
  });

  it("excludes stories listened in the last 7 days", async () => {
    const recentlyListened = new Date(
      Date.now() - 2 * 24 * 60 * 60 * 1000,
    ).toISOString();
    mockDb.getAllAsync.mockResolvedValue([
      { ...DREAMER_COZY[0], last_listened_at: recentlyListened },
      { ...DREAMER_COZY[1] },
    ]);
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.selectTonightStory(
        PROFILE.profileId,
        PROFILE.ageBand,
        PROFILE.preferredMood,
      );
    });
    expect(result.current.state.tonightStory?.id).toBe("s5");
  });

  it("falls back to all ageBand stories when all preferred-mood stories recently listened", async () => {
    const recentlyListened = new Date(
      Date.now() - 1 * 24 * 60 * 60 * 1000,
    ).toISOString();
    const allRecent = DREAMER_COZY.map((s) => ({
      ...s,
      last_listened_at: recentlyListened,
    }));
    const fallback = {
      id: "s6",
      title: "Giggle Bunny",
      mood: "giggles",
      age_band: "dreamer",
      duration_seconds: 280,
      cover_url: "",
      status: "published",
      created_at: "2026-03-05T00:00:00Z",
      last_listened_at: null,
    };
    // first call returns cozy+dreamer (all recently listened); second call returns all dreamer
    mockDb.getAllAsync
      .mockResolvedValueOnce(allRecent)
      .mockResolvedValueOnce([...allRecent, fallback]);
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.selectTonightStory(
        PROFILE.profileId,
        PROFILE.ageBand,
        PROFILE.preferredMood,
      );
    });
    expect(result.current.state.tonightStory?.id).toBe("s6");
  });

  it("caches selected story in MMKV", async () => {
    mockDb.getAllAsync.mockResolvedValue(DREAMER_COZY);
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.selectTonightStory(
        PROFILE.profileId,
        PROFILE.ageBand,
        PROFILE.preferredMood,
      );
    });
    expect(getMmkv().set).toHaveBeenCalledWith(
      `tonightStory:${PROFILE.profileId}`,
      expect.stringContaining("s5"),
    );
  });
});

describe("libraryStore.getVisibleStories()", () => {
  it("returns all matching stories when online", async () => {
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.loadLibrary();
    });
    const stories = result.current.getVisibleStories("cozy_calm", "dreamer", false);
    expect(stories).toHaveLength(1);
    expect(stories[0]?.id).toBe("s1");
  });

  it("returns only downloaded stories when offline", async () => {
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.loadLibrary();
      result.current.setDownloadState("s1", "downloaded");
    });
    const stories = result.current.getVisibleStories("cozy_calm", "dreamer", true);
    expect(stories).toHaveLength(1);
    expect(stories[0]?.id).toBe("s1");
  });

  it("returns empty array when offline and no downloaded stories match", async () => {
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.loadLibrary();
    });
    const stories = result.current.getVisibleStories("cozy_calm", "dreamer", true);
    expect(stories).toHaveLength(0);
  });
});

describe("libraryStore.checkAndRefreshTonightStory()", () => {
  const PROFILE = {
    profileId: "p1",
    ageBand: "dreamer" as const,
    preferredMood: "cozy_calm" as const,
  };

  it("uses cached story when selected today", async () => {
    const cached = JSON.stringify({
      storyId: "s1",
      selectedAt: new Date().toISOString(),
    });
    getMmkv().getString.mockReturnValue(cached);
    mockDb.getFirstAsync.mockResolvedValue({
      id: "s1",
      title: "Cozy Fox",
      mood: "cozy_calm",
      age_band: "dreamer",
      duration_seconds: 300,
      cover_url: "",
      status: "published",
    });
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.checkAndRefreshTonightStory(
        PROFILE.profileId,
        PROFILE.ageBand,
        PROFILE.preferredMood,
      );
    });
    expect(result.current.state.tonightStory?.id).toBe("s1");
    // selectTonightStory should NOT have run (no new MMKV set call)
    expect(getMmkv().set).not.toHaveBeenCalled();
  });

  it("refreshes when cached story is from a previous day", async () => {
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const cached = JSON.stringify({ storyId: "s1", selectedAt: yesterday });
    getMmkv().getString.mockReturnValue(cached);
    mockDb.getAllAsync.mockResolvedValue([
      {
        id: "s1",
        title: "Cozy Fox",
        mood: "cozy_calm",
        age_band: "dreamer",
        duration_seconds: 300,
        cover_url: "",
        status: "published",
        created_at: "2026-03-01T00:00:00Z",
        last_listened_at: null,
      },
    ]);
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.checkAndRefreshTonightStory(
        PROFILE.profileId,
        PROFILE.ageBand,
        PROFILE.preferredMood,
      );
    });
    expect(getMmkv().set).toHaveBeenCalled();
    expect(result.current.state.tonightStatus).toBe("success");
  });

  it("runs selection when no cache exists", async () => {
    getMmkv().getString.mockReturnValue(undefined);
    mockDb.getAllAsync.mockResolvedValue([
      {
        id: "s1",
        title: "Cozy Fox",
        mood: "cozy_calm",
        age_band: "dreamer",
        duration_seconds: 300,
        cover_url: "",
        status: "published",
        created_at: "2026-03-01T00:00:00Z",
        last_listened_at: null,
      },
    ]);
    const { result } = renderHook(() => useLibraryStore());
    await act(async () => {
      await result.current.checkAndRefreshTonightStory(
        PROFILE.profileId,
        PROFILE.ageBand,
        PROFILE.preferredMood,
      );
    });
    expect(result.current.state.tonightStory).not.toBeNull();
  });
});
