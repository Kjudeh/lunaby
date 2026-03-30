import { render } from "@testing-library/react-native";

jest.mock("expo-router", () => ({
  useLocalSearchParams: () => ({ id: "child-1" }),
}));

const mockFetchStoryHistory = jest.fn().mockResolvedValue(undefined);
const mockFetchLibrarySettings = jest.fn().mockResolvedValue(undefined);

const mockHistoryState = {
  current: {
    children: [],
    loadingState: "idle" as const,
    errorMessage: null,
    storyHistory: {} as Record<string, {
      items: unknown[];
      hasMore: boolean;
      loadingState: string;
      errorMessage: string | null;
    }>,
    librarySettings: {},
    isOnline: true,
  },
};

jest.mock("@/stores/parentStore", () => ({
  useParentStore: jest.fn(() => ({
    state: mockHistoryState.current,
    fetchStoryHistory: mockFetchStoryHistory,
    fetchChildLibrarySettings: mockFetchLibrarySettings,
    updateChildMoods: jest.fn().mockResolvedValue({ success: true }),
    updateApprovalMode: jest.fn().mockResolvedValue({ success: true }),
    approveStory: jest.fn().mockResolvedValue(undefined),
    rejectStory: jest.fn().mockResolvedValue(undefined),
  })),
}));

jest.mock("@/stores", () => ({
  useProfileStore: jest.fn(() => ({
    state: { allProfiles: [{ id: "child-1", name: "Emma" }] },
  })),
}));

jest.mock("@/components/parent/StoryHistoryList", () => {
  const { View } = require("react-native");
  return function MockList() {
    return <View testID="story-history-list" />;
  };
});

jest.mock("@/components/parent/MoodToggle", () => {
  const { View } = require("react-native");
  return function MockMoodToggle(props: { mood: string }) {
    return <View testID={`mood-toggle-${props.mood}`} />;
  };
});

jest.mock("@/components/parent/ApprovalQueue", () => {
  const { View } = require("react-native");
  return function MockApprovalQueue() {
    return <View testID="approval-queue" />;
  };
});

import ChildStoriesScreen from "../stories";
import { useParentStore } from "@/stores/parentStore";

const baseStoreReturn = () => ({
  state: mockHistoryState.current,
  fetchStoryHistory: mockFetchStoryHistory,
  fetchChildLibrarySettings: mockFetchLibrarySettings,
  updateChildMoods: jest.fn().mockResolvedValue({ success: true }),
  updateApprovalMode: jest.fn().mockResolvedValue({ success: true }),
  approveStory: jest.fn().mockResolvedValue(undefined),
  rejectStory: jest.fn().mockResolvedValue(undefined),
});

describe("ChildStoriesScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockHistoryState.current = {
      children: [],
      loadingState: "idle",
      errorMessage: null,
      storyHistory: {},
      librarySettings: {},
      isOnline: true,
    };
    (useParentStore as jest.Mock).mockReturnValue(baseStoreReturn());
  });

  it("renders with correct testID", () => {
    const { getByTestId } = render(<ChildStoriesScreen />);
    expect(getByTestId("child-stories-screen")).toBeTruthy();
  });

  it("shows skeleton while loading with no items", () => {
    (useParentStore as jest.Mock).mockReturnValue({
      ...baseStoreReturn(),
      state: {
        ...mockHistoryState.current,
        storyHistory: {
          "child-1": { items: [], loadingState: "loading", hasMore: false, errorMessage: null },
        },
      },
    });
    const { getByTestId } = render(<ChildStoriesScreen />);
    expect(getByTestId("history-skeleton")).toBeTruthy();
  });

  it("shows skeleton in idle state with no items", () => {
    const { getByTestId } = render(<ChildStoriesScreen />);
    expect(getByTestId("history-skeleton")).toBeTruthy();
  });

  it("shows story list on success", () => {
    (useParentStore as jest.Mock).mockReturnValue({
      ...baseStoreReturn(),
      state: {
        ...mockHistoryState.current,
        storyHistory: {
          "child-1": {
            items: [{ storyId: "s1", title: "Fox Story" }],
            loadingState: "success",
            hasMore: false,
            errorMessage: null,
          },
        },
      },
    });
    const { getByTestId } = render(<ChildStoriesScreen />);
    expect(getByTestId("story-history-list")).toBeTruthy();
  });

  it("shows friendly error message — no raw error details", () => {
    (useParentStore as jest.Mock).mockReturnValue({
      ...baseStoreReturn(),
      state: {
        ...mockHistoryState.current,
        storyHistory: {
          "child-1": {
            items: [],
            loadingState: "error",
            hasMore: false,
            errorMessage: "DB error",
          },
        },
      },
    });
    const { getByTestId, queryByText } = render(<ChildStoriesScreen />);
    expect(getByTestId("history-error")).toBeTruthy();
    expect(queryByText("DB error")).toBeNull();
  });

  it("calls fetchStoryHistory on mount", () => {
    render(<ChildStoriesScreen />);
    expect(mockFetchStoryHistory).toHaveBeenCalledWith("child-1", 0);
  });
});
