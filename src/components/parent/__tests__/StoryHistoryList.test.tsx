import { render } from "@testing-library/react-native";

import StoryHistoryList, {
  formatDate,
  formatDuration,
  formatFellAsleep,
} from "../StoryHistoryList";
import type { StoryHistoryItem } from "@/stores/parentStore";

const makeItem = (overrides: Partial<StoryHistoryItem> = {}): StoryHistoryItem => ({
  storyId: "s1",
  title: "The Brave Fox",
  language: "en",
  date: "2026-03-19T20:00:00Z",
  completionStatus: "finished",
  durationListenedSeconds: 840, // 14 min
  fellAsleepAtSecond: null,
  ...overrides,
});

describe("StoryHistoryList", () => {
  it("shows empty state when no items", () => {
    const { getByTestId } = render(
      <StoryHistoryList
        items={[]}
        hasMore={false}
        isLoadingMore={false}
        onLoadMore={jest.fn()}
      />,
    );
    expect(getByTestId("history-empty")).toBeTruthy();
  });

  it("renders story title", () => {
    const { getByTestId } = render(
      <StoryHistoryList
        items={[makeItem()]}
        hasMore={false}
        isLoadingMore={false}
        onLoadMore={jest.fn()}
      />,
    );
    expect(getByTestId("history-title-s1")).toBeTruthy();
  });

  it("renders date for each row", () => {
    const { getByTestId } = render(
      <StoryHistoryList
        items={[makeItem()]}
        hasMore={false}
        isLoadingMore={false}
        onLoadMore={jest.fn()}
      />,
    );
    expect(getByTestId("history-date-s1")).toBeTruthy();
  });

  it("renders ✓ icon for finished stories", () => {
    const { getByTestId } = render(
      <StoryHistoryList
        items={[makeItem({ completionStatus: "finished" })]}
        hasMore={false}
        isLoadingMore={false}
        onLoadMore={jest.fn()}
      />,
    );
    expect(getByTestId("history-row-s1")).toBeTruthy();
  });

  it("renders 💤 icon row for fell_asleep stories", () => {
    const { getByTestId } = render(
      <StoryHistoryList
        items={[
          makeItem({
            completionStatus: "fell_asleep",
            fellAsleepAtSecond: 420,
          }),
        ]}
        hasMore={false}
        isLoadingMore={false}
        onLoadMore={jest.fn()}
      />,
    );
    expect(getByTestId("history-row-s1")).toBeTruthy();
    expect(getByTestId("history-sleep-line-s1")).toBeTruthy();
  });

  it("renders 'Fell asleep at minute X' secondary line", () => {
    const { getByText } = render(
      <StoryHistoryList
        items={[
          makeItem({
            completionStatus: "fell_asleep",
            fellAsleepAtSecond: 420,
          }),
        ]}
        hasMore={false}
        isLoadingMore={false}
        onLoadMore={jest.fn()}
      />,
    );
    expect(getByText("Fell asleep at minute 7")).toBeTruthy();
  });

  it("shows load-more spinner when isLoadingMore=true", () => {
    const { getByTestId } = render(
      <StoryHistoryList
        items={[makeItem()]}
        hasMore={true}
        isLoadingMore={true}
        onLoadMore={jest.fn()}
      />,
    );
    expect(getByTestId("history-load-more-spinner")).toBeTruthy();
  });

  it("does not show spinner when not loading more", () => {
    const { queryByTestId } = render(
      <StoryHistoryList
        items={[makeItem()]}
        hasMore={true}
        isLoadingMore={false}
        onLoadMore={jest.fn()}
      />,
    );
    expect(queryByTestId("history-load-more-spinner")).toBeNull();
  });
});

// ── Formatting helpers ────────────────────────────────────────────────────────

describe("formatDuration", () => {
  it("returns '< 1 min' for sub-minute durations", () => {
    expect(formatDuration(30)).toBe("< 1 min");
    expect(formatDuration(0)).toBe("< 1 min");
  });

  it("returns 'X min' for multi-minute durations", () => {
    expect(formatDuration(840)).toBe("14 min");
    expect(formatDuration(60)).toBe("1 min");
  });
});

describe("formatFellAsleep", () => {
  it("returns 'Fell asleep at the start' for second=0", () => {
    expect(formatFellAsleep(0)).toBe("Fell asleep at the start");
  });

  it("rounds to nearest minute", () => {
    expect(formatFellAsleep(420)).toBe("Fell asleep at minute 7");
    expect(formatFellAsleep(450)).toBe("Fell asleep at minute 8");
  });
});

describe("formatDate", () => {
  it("returns a non-empty formatted date string", () => {
    const result = formatDate("2026-03-19T20:00:00Z");
    expect(result.length).toBeGreaterThan(0);
  });
});
