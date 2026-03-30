/**
 * StorageManager unit tests — LRU eviction, protection rules, manual clear.
 */
import {
  clearAllDownloads,
  EVICTION_TARGET_BYTES,
  EVICTION_THRESHOLD_BYTES,
  getTotalDownloadedSizeBytes,
  runEviction,
  storiesBaseDir,
  storyDir,
} from "./StorageManager";

// ── Mocks ────────────────────────────────────────────────────────────────────

const mockDeleteAsync = jest.fn().mockResolvedValue(undefined);
const mockGetInfoAsync = jest.fn();
const mockReadDirectoryAsync = jest.fn();

jest.mock("expo-file-system/legacy", () => ({
  documentDirectory: "file:///documents/",
  deleteAsync: (...args: unknown[]) => mockDeleteAsync(...args),
  getInfoAsync: (...args: unknown[]) => mockGetInfoAsync(...args),
  readDirectoryAsync: (...args: unknown[]) =>
    mockReadDirectoryAsync(...args),
}));

// Mock SQLite DB — use lazy closures to avoid jest.mock hoisting TDZ issues
const mockGetAllAsync = jest.fn();
const mockRunAsync = jest.fn().mockResolvedValue(undefined);
const mockExecAsync = jest.fn().mockResolvedValue(undefined);

jest.mock("expo-sqlite", () => ({
  // Factory creates a new Promise each call; closures evaluated lazily at test runtime
  openDatabaseAsync: jest.fn(() =>
    Promise.resolve({
      getAllAsync: (...args: unknown[]) => mockGetAllAsync(...args),
      runAsync: (...args: unknown[]) => mockRunAsync(...args),
      execAsync: (...args: unknown[]) => mockExecAsync(...args),
    }),
  ),
}));

// Mock libraryStore
const mockSetDownloadState = jest.fn();
const mockTonightStoryId = { current: null as string | null };

jest.mock("@/stores/libraryStore", () => ({
  useLibraryStore: {
    getState: () => ({
      state: { tonightStory: mockTonightStoryId.current ? { id: mockTonightStoryId.current } : null },
      setDownloadState: mockSetDownloadState,
    }),
  },
}));

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Set up file system so total size equals `totalBytes`. */
function setupFilesystem(storyIds: string[], bytesPerStory: number) {
  mockGetInfoAsync.mockImplementation((uri: string) => {
    if (uri === storiesBaseDir()) return Promise.resolve({ exists: true, isDirectory: true });
    // Individual file info
    return Promise.resolve({ exists: true, isDirectory: false, size: bytesPerStory });
  });
  mockReadDirectoryAsync.mockImplementation((uri: string) => {
    if (uri === storiesBaseDir()) return Promise.resolve(storyIds);
    // Each story dir has 1 "file" for simplicity
    return Promise.resolve(["audio_en.aac"]);
  });
}

/** Build a stories row for SQL mock. */
function storyRow(id: string, lastListened: string | null, isFavourite = 0) {
  return { id, last_listened_at: lastListened, is_favourite: isFavourite };
}

// ── getTotalDownloadedSizeBytes ───────────────────────────────────────────────

describe("getTotalDownloadedSizeBytes", () => {
  beforeEach(() => jest.clearAllMocks());

  it("returns 0 when base directory does not exist", async () => {
    mockGetInfoAsync.mockResolvedValue({ exists: false });
    const result = await getTotalDownloadedSizeBytes();
    expect(result).toBe(0);
  });

  it("sums file sizes across all story directories", async () => {
    setupFilesystem(["s1", "s2", "s3"], 100_000_000); // 100 MB each
    const result = await getTotalDownloadedSizeBytes();
    expect(result).toBe(300_000_000);
  });

  it("ignores subdirectories when summing sizes", async () => {
    mockGetInfoAsync.mockImplementation((uri: string) => {
      if (uri === storiesBaseDir()) return Promise.resolve({ exists: true, isDirectory: true });
      if (uri.endsWith("/")) return Promise.resolve({ exists: true, isDirectory: true });
      // files inside story dirs
      if (uri.includes("audio")) return Promise.resolve({ exists: true, isDirectory: false, size: 50_000_000 });
      return Promise.resolve({ exists: true, isDirectory: true }); // sub-dir
    });
    mockReadDirectoryAsync.mockImplementation((uri: string) => {
      if (uri === storiesBaseDir()) return Promise.resolve(["s1"]);
      return Promise.resolve(["audio_en.aac", "subdir"]);
    });
    const result = await getTotalDownloadedSizeBytes();
    expect(result).toBe(50_000_000);
  });
});

// ── runEviction ───────────────────────────────────────────────────────────────

describe("runEviction", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockTonightStoryId.current = null;
  });

  it("does nothing when total size < 500 MB", async () => {
    setupFilesystem(["s1"], 100_000_000); // 100 MB < 500 MB threshold
    await runEviction("profile1");
    expect(mockDeleteAsync).not.toHaveBeenCalled();
  });

  it("evicts oldest-listened story first", async () => {
    // Two stories totalling 600 MB; s1 is older
    setupFilesystem(["s1", "s2"], 300_000_000);
    mockGetAllAsync.mockResolvedValueOnce([
      storyRow("s1", "2024-01-01"),
      storyRow("s2", "2024-06-01"),
    ]);

    await runEviction("profile1");

    // s1 (older) should be deleted first
    expect(mockDeleteAsync).toHaveBeenCalledWith(
      storyDir("s1"),
      { idempotent: true },
    );
    expect(mockRunAsync).toHaveBeenCalledWith(
      "UPDATE stories SET is_downloaded = 0 WHERE id = ?",
      ["s1"],
    );
    expect(mockSetDownloadState).toHaveBeenCalledWith("s1", "idle");
  });

  it("never evicts a story with is_favourite = 1", async () => {
    // Favourites are excluded by the SQL query (is_favourite = 0 filter)
    setupFilesystem(["fav"], 600_000_000); // > threshold
    mockGetAllAsync.mockResolvedValueOnce([]); // SQL already filtered out the favourite
    await runEviction("profile1");
    expect(mockDeleteAsync).not.toHaveBeenCalled();
  });

  it("never evicts an in-progress story", async () => {
    // In-progress stories excluded by SQL subquery on story_progress
    setupFilesystem(["ip"], 600_000_000);
    mockGetAllAsync.mockResolvedValueOnce([]); // SQL subquery excludes in-progress
    await runEviction("profile1");
    expect(mockDeleteAsync).not.toHaveBeenCalled();
  });

  it("never evicts tonight's story", async () => {
    mockTonightStoryId.current = "tonight";
    setupFilesystem(["tonight", "other"], 300_000_000); // 600 MB total
    mockGetAllAsync.mockResolvedValueOnce([
      storyRow("tonight", "2024-01-01"),
      storyRow("other", "2024-06-01"),
    ]);

    await runEviction("profile1");

    expect(mockDeleteAsync).not.toHaveBeenCalledWith(
      storyDir("tonight"),
      expect.anything(),
    );
  });

  it("resets download_state to idle for evicted stories", async () => {
    setupFilesystem(["old"], 600_000_000);
    mockGetAllAsync.mockResolvedValueOnce([storyRow("old", "2024-01-01")]);

    await runEviction("profile1");

    expect(mockRunAsync).toHaveBeenCalledWith(
      "UPDATE stories SET is_downloaded = 0 WHERE id = ?",
      ["old"],
    );
    expect(mockSetDownloadState).toHaveBeenCalledWith("old", "idle");
  });

  it("stops evicting once total drops below 450 MB target", async () => {
    // 3 stories × 200 MB = 600 MB total; need to evict until < 450 MB
    // After evicting 1 story (200 MB) → 400 MB < 450 MB, stop
    setupFilesystem(["s1", "s2", "s3"], 200_000_000);
    mockGetAllAsync.mockResolvedValueOnce([
      storyRow("s1", "2024-01-01"),
      storyRow("s2", "2024-03-01"),
      storyRow("s3", "2024-06-01"),
    ]);

    await runEviction("profile1");

    // Only s1 should be evicted (after it: 400 MB < 450 MB)
    expect(mockDeleteAsync).toHaveBeenCalledTimes(1);
    expect(mockDeleteAsync).toHaveBeenCalledWith(storyDir("s1"), expect.anything());
  });
});

// ── clearAllDownloads ─────────────────────────────────────────────────────────

describe("clearAllDownloads", () => {
  beforeEach(() => jest.clearAllMocks());

  it("deletes all downloaded stories including tonight's story", async () => {
    mockTonightStoryId.current = "tonight";
    setupFilesystem(["tonight", "other"], 200_000_000);
    mockGetAllAsync.mockResolvedValueOnce([
      { id: "tonight" },
      { id: "other" },
    ]);

    await clearAllDownloads("profile1");

    expect(mockDeleteAsync).toHaveBeenCalledWith(storyDir("tonight"), { idempotent: true });
    expect(mockDeleteAsync).toHaveBeenCalledWith(storyDir("other"), { idempotent: true });
    expect(mockSetDownloadState).toHaveBeenCalledWith("tonight", "idle");
    expect(mockSetDownloadState).toHaveBeenCalledWith("other", "idle");
  });

  it("returns the number of bytes freed", async () => {
    setupFilesystem(["s1", "s2"], 250_000_000); // 500 MB total
    mockGetAllAsync.mockResolvedValueOnce([{ id: "s1" }, { id: "s2" }]);
    // For orphan cleanup after clearing
    mockReadDirectoryAsync
      .mockResolvedValueOnce(["s1", "s2"]) // first call in getTotalDownloadedSizeBytes (top-level dirs)
      .mockResolvedValueOnce(["audio_en.aac"]) // s1's files
      .mockResolvedValueOnce(["audio_en.aac"]) // s2's files
      .mockResolvedValueOnce([]); // remaining dirs after clear (empty)

    const freed = await clearAllDownloads("profile1");
    expect(freed).toBe(500_000_000);
  });

  it("resets download state for all stories", async () => {
    setupFilesystem(["s1", "s2"], 300_000_000);
    mockGetAllAsync.mockResolvedValueOnce([{ id: "s1" }, { id: "s2" }]);

    await clearAllDownloads("profile1");

    expect(mockRunAsync).toHaveBeenCalledWith(
      "UPDATE stories SET is_downloaded = 0 WHERE id = ?",
      ["s1"],
    );
    expect(mockRunAsync).toHaveBeenCalledWith(
      "UPDATE stories SET is_downloaded = 0 WHERE id = ?",
      ["s2"],
    );
  });
});

// ── constants exported correctly ─────────────────────────────────────────────

describe("exported constants", () => {
  it("EVICTION_THRESHOLD_BYTES is 500 MB", () => {
    expect(EVICTION_THRESHOLD_BYTES).toBe(524_288_000);
  });

  it("EVICTION_TARGET_BYTES is 450 MB", () => {
    expect(EVICTION_TARGET_BYTES).toBe(471_859_200);
  });
});
