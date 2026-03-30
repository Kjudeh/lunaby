import { render } from "@testing-library/react-native";

jest.mock("expo-router", () => ({
  useLocalSearchParams: () => ({ id: "child-1" }),
}));

const mockComputeSleepInsights = jest.fn().mockResolvedValue(undefined);
const mockInsightsState = {
  current: {
    children: [],
    loadingState: "idle" as const,
    errorMessage: null,
    storyHistory: {},
    sleepInsights: {} as Record<
      string,
      {
        data: unknown;
        loadingState: string;
        errorMessage: string | null;
      }
    >,
  },
};

jest.mock("@/stores/parentStore", () => ({
  useParentStore: jest.fn(() => ({
    state: mockInsightsState.current,
    computeSleepInsights: mockComputeSleepInsights,
  })),
  MIN_INSIGHTS_EVENTS: 7,
}));

jest.mock("@/stores", () => ({
  useProfileStore: jest.fn(() => ({
    state: { allProfiles: [{ id: "child-1", name: "Emma" }] },
  })),
}));

jest.mock("@/components/parent/SleepChart", () => {
  const { View } = require("react-native");
  return function MockSleepChart() {
    return <View testID="sleep-chart" />;
  };
});

import ChildSleepScreen from "../sleep";
import { useParentStore } from "@/stores/parentStore";

describe("ChildSleepScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockInsightsState.current = {
      children: [],
      loadingState: "idle",
      errorMessage: null,
      storyHistory: {},
      sleepInsights: {},
    };
  });

  it("renders with correct testID", () => {
    const { getByTestId } = render(<ChildSleepScreen />);
    expect(getByTestId("child-sleep-screen")).toBeTruthy();
  });

  it("shows skeleton while idle with no data", () => {
    const { getByTestId } = render(<ChildSleepScreen />);
    expect(getByTestId("insights-skeleton")).toBeTruthy();
  });

  it("shows skeleton while loading", () => {
    (useParentStore as jest.Mock).mockReturnValue({
      state: {
        ...mockInsightsState.current,
        sleepInsights: {
          "child-1": {
            data: null,
            loadingState: "loading",
            errorMessage: null,
          },
        },
      },
      computeSleepInsights: mockComputeSleepInsights,
    });
    const { getByTestId } = render(<ChildSleepScreen />);
    expect(getByTestId("insights-skeleton")).toBeTruthy();
  });

  it("shows insufficient-data screen when fewer than 7 events", () => {
    (useParentStore as jest.Mock).mockReturnValue({
      state: {
        ...mockInsightsState.current,
        sleepInsights: {
          "child-1": {
            data: null,
            loadingState: "insufficient",
            errorMessage: null,
          },
        },
      },
      computeSleepInsights: mockComputeSleepInsights,
    });
    const { getByTestId } = render(<ChildSleepScreen />);
    expect(getByTestId("insights-insufficient")).toBeTruthy();
  });

  it("shows progress indicator on insufficient screen", () => {
    (useParentStore as jest.Mock).mockReturnValue({
      state: {
        ...mockInsightsState.current,
        sleepInsights: {
          "child-1": {
            data: { sleepEventCount: 3 },
            loadingState: "insufficient",
            errorMessage: null,
          },
        },
      },
      computeSleepInsights: mockComputeSleepInsights,
    });
    const { getByTestId } = render(<ChildSleepScreen />);
    expect(getByTestId("insights-progress")).toBeTruthy();
  });

  it("shows SleepChart when insights are sufficient", () => {
    (useParentStore as jest.Mock).mockReturnValue({
      state: {
        ...mockInsightsState.current,
        sleepInsights: {
          "child-1": {
            data: {
              averageSleepTime: "7:52pm",
              sweetSpotMoods: ["cozy_calm"],
              weeklyCalendar: [true, false, false, false, false, false, false],
              tonightSuggestion: null,
              sleepEventCount: 10,
            },
            loadingState: "success",
            errorMessage: null,
          },
        },
      },
      computeSleepInsights: mockComputeSleepInsights,
    });
    const { getByTestId } = render(<ChildSleepScreen />);
    expect(getByTestId("sleep-chart")).toBeTruthy();
  });

  it("shows suggestion card when tonightSuggestion present", () => {
    (useParentStore as jest.Mock).mockReturnValue({
      state: {
        ...mockInsightsState.current,
        sleepInsights: {
          "child-1": {
            data: {
              averageSleepTime: "7:52pm",
              sweetSpotMoods: ["cozy_calm"],
              weeklyCalendar: [false, false, false, false, false, false, false],
              tonightSuggestion: {
                storyId: "s1",
                title: "The Quiet Forest",
                mood: "cozy_calm",
              },
              sleepEventCount: 10,
            },
            loadingState: "success",
            errorMessage: null,
          },
        },
      },
      computeSleepInsights: mockComputeSleepInsights,
    });
    const { getByTestId } = render(<ChildSleepScreen />);
    expect(getByTestId("suggestion-card")).toBeTruthy();
    expect(getByTestId("suggestion-title")).toBeTruthy();
  });

  it("shows friendly error message without raw error details", () => {
    (useParentStore as jest.Mock).mockReturnValue({
      state: {
        ...mockInsightsState.current,
        sleepInsights: {
          "child-1": {
            data: null,
            loadingState: "error",
            errorMessage: "DB failure internals",
          },
        },
      },
      computeSleepInsights: mockComputeSleepInsights,
    });
    const { getByTestId, queryByText } = render(<ChildSleepScreen />);
    expect(getByTestId("insights-error")).toBeTruthy();
    expect(queryByText("DB failure internals")).toBeNull();
  });

  it("calls computeSleepInsights on mount", () => {
    render(<ChildSleepScreen />);
    expect(mockComputeSleepInsights).toHaveBeenCalledWith("child-1");
  });
});
