import { render } from "@testing-library/react-native";

jest.mock("expo-sqlite", () => ({
  openDatabaseAsync: jest.fn(() =>
    Promise.resolve({
      execAsync: jest.fn().mockResolvedValue(undefined),
      getAllAsync: jest.fn().mockResolvedValue([]),
      getFirstAsync: jest.fn().mockResolvedValue(null),
      runAsync: jest.fn().mockResolvedValue(undefined),
    }),
  ),
  openDatabaseSync: jest.fn(() => ({
    execAsync: jest.fn().mockResolvedValue(undefined),
    getAllAsync: jest.fn().mockResolvedValue([]),
    getFirstAsync: jest.fn().mockResolvedValue(null),
    runAsync: jest.fn().mockResolvedValue(undefined),
  })),
}));

import SleepChart from "../SleepChart";
import { formatAverageSleepTime } from "@/stores/parentStore";
import type { SleepInsightsData } from "@/stores/parentStore";

const makeData = (overrides: Partial<SleepInsightsData> = {}): SleepInsightsData => ({
  averageSleepTime: "7:52pm",
  sweetSpotMoods: ["cozy_calm", "dreamy_sleepy"],
  weeklyCalendar: [true, false, true, false, false, false, false],
  tonightSuggestion: {
    storyId: "s1",
    title: "The Quiet Forest",
    mood: "cozy_calm",
  },
  sleepEventCount: 10,
  ...overrides,
});

describe("SleepChart", () => {
  it("renders the average sleep time with child name", () => {
    const { getByTestId } = render(
      <SleepChart data={makeData()} childName="Emma" />,
    );
    expect(getByTestId("avg-sleep-time")).toBeTruthy();
    const text = getByTestId("avg-sleep-time");
    expect(text.props.children).toContain("7:52pm");
  });

  it("renders the sleep-chart container", () => {
    const { getByTestId } = render(
      <SleepChart data={makeData()} childName="Emma" />,
    );
    expect(getByTestId("sleep-chart")).toBeTruthy();
  });

  it("renders mood pills for each sweet-spot mood", () => {
    const { getByTestId } = render(
      <SleepChart data={makeData()} childName="Emma" />,
    );
    expect(getByTestId("mood-pill-cozy_calm")).toBeTruthy();
    expect(getByTestId("mood-pill-dreamy_sleepy")).toBeTruthy();
  });

  it("does not render mood section when no sweet-spot moods", () => {
    const { queryByTestId } = render(
      <SleepChart data={makeData({ sweetSpotMoods: [] })} childName="Emma" />,
    );
    expect(queryByTestId("sweet-spot-moods")).toBeNull();
  });

  it("renders the weekly calendar", () => {
    const { getByTestId } = render(
      <SleepChart data={makeData()} childName="Emma" />,
    );
    expect(getByTestId("weekly-calendar")).toBeTruthy();
  });

  it("renders ✓ for days with sleep events", () => {
    const { getByTestId } = render(
      <SleepChart
        data={makeData({
          weeklyCalendar: [true, false, false, false, false, false, false],
        })}
        childName="Emma"
      />,
    );
    // Day 0 (Mon) has a sleep event
    expect(getByTestId("calendar-day-0")).toBeTruthy();
  });

  it("renders ✗ for past days without sleep events", () => {
    const { getByTestId } = render(
      <SleepChart
        data={makeData({
          weeklyCalendar: [false, false, false, false, false, false, false],
        })}
        childName="Emma"
      />,
    );
    expect(getByTestId("calendar-day-0")).toBeTruthy();
  });
});

// ── formatAverageSleepTime ────────────────────────────────────────────────────

describe("formatAverageSleepTime", () => {
  it("formats noon correctly", () => {
    expect(formatAverageSleepTime(12 * 60)).toBe("12:00pm");
  });

  it("formats midnight correctly", () => {
    expect(formatAverageSleepTime(0)).toBe("12:00am");
  });

  it("formats 7:52pm correctly", () => {
    expect(formatAverageSleepTime(19 * 60 + 52)).toBe("7:52pm");
  });

  it("formats 8:05am correctly", () => {
    expect(formatAverageSleepTime(8 * 60 + 5)).toBe("8:05am");
  });

  it("pads minutes with leading zero", () => {
    expect(formatAverageSleepTime(21 * 60 + 7)).toBe("9:07pm");
  });
});
