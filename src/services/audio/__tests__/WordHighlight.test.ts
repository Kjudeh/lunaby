/**
 * WordHighlight timestamp sync engine tests
 */

jest.mock("expo-file-system/legacy", () => ({
  documentDirectory: "file:///documents/",
  readAsStringAsync: jest.fn(),
  getInfoAsync: jest.fn(),
}));

import * as FileSystem from "expo-file-system/legacy";

import * as WordHighlight from "../WordHighlight";

const TIMINGS = [
  { word: "Once", start: 0.0, end: 0.42, index: 0 },
  { word: "upon", start: 0.5, end: 0.9, index: 1 },
  { word: "a", start: 1.0, end: 1.2, index: 2 },
  { word: "time", start: 1.3, end: 1.8, index: 3 },
];

beforeEach(() => {
  jest.clearAllMocks();
  WordHighlight.reset();
  (FileSystem.getInfoAsync as jest.Mock).mockResolvedValue({ exists: true });
  (FileSystem.readAsStringAsync as jest.Mock).mockResolvedValue(
    JSON.stringify(TIMINGS),
  );
});

describe("WordHighlight.load()", () => {
  it("loads timing data successfully", async () => {
    await WordHighlight.load("test-story", "en");
    expect(WordHighlight.getActiveIndex(0.6, 1.0)).toBe(1); // inside "upon"
  });

  it("resolves without error when file does not exist", async () => {
    (FileSystem.getInfoAsync as jest.Mock).mockResolvedValue({ exists: false });
    await expect(
      WordHighlight.load("missing-story", "en"),
    ).resolves.toBeUndefined();
    expect(WordHighlight.getActiveIndex(0.5, 1.0)).toBe(-1);
  });
});

describe("WordHighlight.getActiveIndex()", () => {
  beforeEach(async () => {
    await WordHighlight.load("test-story", "en");
  });

  it("returns correct index for mid-word position at 1.0x speed", () => {
    expect(WordHighlight.getActiveIndex(0.2, 1.0)).toBe(0); // inside "Once"
    expect(WordHighlight.getActiveIndex(0.6, 1.0)).toBe(1); // inside "upon"
    expect(WordHighlight.getActiveIndex(1.5, 1.0)).toBe(3); // inside "time"
  });

  it("returns -1 before first word timestamp", () => {
    // Position 0 is at the exact start of "Once" — should return 0
    // Negative position should return -1
    expect(WordHighlight.getActiveIndex(-0.1, 1.0)).toBe(-1);
  });

  it("returns last word index after all timestamps passed", () => {
    expect(WordHighlight.getActiveIndex(10.0, 1.0)).toBe(3);
  });

  it("returns -1 when no timings loaded", () => {
    WordHighlight.reset();
    expect(WordHighlight.getActiveIndex(0.5, 1.0)).toBe(-1);
  });

  it("handles 0.75x speed — position tracks 1.0x timeline correctly", () => {
    // At 0.75x, RNTP position reflects the 1.0x audio timeline directly
    // so same logic applies — position 0.6 should still hit "upon"
    expect(WordHighlight.getActiveIndex(0.6, 0.75)).toBe(1);
  });

  it("handles 1.25x speed — position still tracks 1.0x timeline", () => {
    expect(WordHighlight.getActiveIndex(1.5, 1.25)).toBe(3);
  });
});

describe("WordHighlight.startPolling()", () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    await WordHighlight.load("test-story", "en");
  });

  afterEach(() => {
    jest.useRealTimers();
    WordHighlight.stopPolling();
  });

  it("invokes callback only when index changes", () => {
    let position = 0.2; // inside "Once" (index 0)
    const onIndexChange = jest.fn();

    WordHighlight.startPolling(
      () => position,
      () => 1.0,
      onIndexChange,
    );

    jest.advanceTimersByTime(100); // first tick — index 0, callback called
    expect(onIndexChange).toHaveBeenCalledTimes(1);
    expect(onIndexChange).toHaveBeenLastCalledWith(0);

    jest.advanceTimersByTime(100); // same position — no callback
    expect(onIndexChange).toHaveBeenCalledTimes(1);

    position = 0.6; // move to "upon" (index 1)
    jest.advanceTimersByTime(100);
    expect(onIndexChange).toHaveBeenCalledTimes(2);
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
  });
});
