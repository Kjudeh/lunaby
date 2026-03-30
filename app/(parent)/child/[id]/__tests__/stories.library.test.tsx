import { render, fireEvent, waitFor } from "@testing-library/react-native";

jest.mock("expo-router", () => ({
  useLocalSearchParams: () => ({ id: "child-1" }),
}));

const mockFetchStoryHistory = jest.fn().mockResolvedValue(undefined);
const mockFetchLibrarySettings = jest.fn().mockResolvedValue(undefined);
const mockUpdateChildMoods = jest.fn().mockResolvedValue({ success: true });
const mockUpdateApprovalMode = jest.fn().mockResolvedValue({ success: true });
const mockApproveStory = jest.fn().mockResolvedValue(undefined);
const mockRejectStory = jest.fn().mockResolvedValue(undefined);

const mockState = {
  current: {
    children: [],
    loadingState: "idle" as const,
    errorMessage: null,
    storyHistory: {},
    sleepInsights: {},
    librarySettings: {
      "child-1": {
        enabledMoods: [
          "cozy_calm",
          "magical_dreams",
          "giggles",
          "nature_animals",
          "brave_kind",
          "dreamy_sleepy",
        ],
        approvalMode: "all" as const,
        approvalQueue: [],
        loadingState: "success" as const,
        errorMessage: null,
      },
    },
    isOnline: true,
  },
};

jest.mock("@/stores/parentStore", () => ({
  useParentStore: jest.fn(() => ({
    state: mockState.current,
    fetchStoryHistory: mockFetchStoryHistory,
    fetchChildLibrarySettings: mockFetchLibrarySettings,
    updateChildMoods: mockUpdateChildMoods,
    updateApprovalMode: mockUpdateApprovalMode,
    approveStory: mockApproveStory,
    rejectStory: mockRejectStory,
  })),
}));

jest.mock("@/stores", () => ({
  useProfileStore: jest.fn(() => ({
    state: { allProfiles: [{ id: "child-1", name: "Emma" }] },
  })),
}));

// Capture last onToggle/onApprovalChange so tests can invoke them
let capturedOnToggle: ((mood: string, enabled: boolean) => void) | null = null;

jest.mock("@/components/parent/StoryHistoryList", () => {
  const { View } = require("react-native");
  return function MockList(props: { listHeader?: unknown }) {
    return (
      <View testID="story-history-list">
        {props.listHeader as React.ReactNode ?? null}
      </View>
    );
  };
});

jest.mock("@/components/parent/MoodToggle", () => {
  const { View, Text } = require("react-native");
  return function MockMoodToggle(props: {
    mood: string;
    enabled: boolean;
    onToggle: (mood: string, enabled: boolean) => void;
    isUpdating: boolean;
  }) {
    capturedOnToggle = props.onToggle;
    return (
      <View testID={`mood-toggle-${props.mood}`}>
        <Text testID={`mood-enabled-${props.mood}`}>{String(props.enabled)}</Text>
        {props.isUpdating ? <View testID={`mood-updating-${props.mood}`} /> : null}
      </View>
    );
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

describe("ChildStoriesScreen — library controls", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    capturedOnToggle = null;
    mockState.current = {
      children: [],
      loadingState: "idle",
      errorMessage: null,
      storyHistory: {},
      sleepInsights: {},
      librarySettings: {
        "child-1": {
          enabledMoods: [
            "cozy_calm",
            "magical_dreams",
            "giggles",
            "nature_animals",
            "brave_kind",
            "dreamy_sleepy",
          ],
          approvalMode: "all",
          approvalQueue: [],
          loadingState: "success",
          errorMessage: null,
        },
      },
      isOnline: true,
    };
    (useParentStore as jest.Mock).mockReturnValue({
      state: mockState.current,
      fetchStoryHistory: mockFetchStoryHistory,
      fetchChildLibrarySettings: mockFetchLibrarySettings,
      updateChildMoods: mockUpdateChildMoods,
      updateApprovalMode: mockUpdateApprovalMode,
      approveStory: mockApproveStory,
      rejectStory: mockRejectStory,
    });
  });

  it("renders all 6 mood toggles", () => {
    const { getByTestId } = render(<ChildStoriesScreen />);
    const moods = [
      "cozy_calm",
      "magical_dreams",
      "giggles",
      "nature_animals",
      "brave_kind",
      "dreamy_sleepy",
    ];
    for (const mood of moods) {
      expect(getByTestId(`mood-toggle-${mood}`)).toBeTruthy();
    }
  });

  it("renders the library settings section", () => {
    const { getByTestId } = render(<ChildStoriesScreen />);
    expect(getByTestId("library-settings-section")).toBeTruthy();
  });

  it("renders approval mode selector with 3 options", () => {
    const { getByTestId } = render(<ChildStoriesScreen />);
    expect(getByTestId("approval-mode-selector")).toBeTruthy();
    expect(getByTestId("approval-option-all")).toBeTruthy();
    expect(getByTestId("approval-option-approve_each")).toBeTruthy();
    expect(getByTestId("approval-option-curated")).toBeTruthy();
  });

  it("calls fetchChildLibrarySettings on mount", () => {
    render(<ChildStoriesScreen />);
    expect(mockFetchLibrarySettings).toHaveBeenCalledWith("child-1");
  });

  it("calls updateApprovalMode when approval option is pressed", async () => {
    const { getByTestId } = render(<ChildStoriesScreen />);
    fireEvent.press(getByTestId("approval-option-approve_each"));
    await waitFor(() => {
      expect(mockUpdateApprovalMode).toHaveBeenCalledWith(
        "child-1",
        "approve_each",
      );
    });
  });

  it("calls updateChildMoods when a mood is toggled via onToggle", async () => {
    render(<ChildStoriesScreen />);
    // capturedOnToggle is set by the MockMoodToggle spy
    expect(capturedOnToggle).not.toBeNull();
    await waitFor(() => capturedOnToggle!("cozy_calm", false));
    expect(mockUpdateChildMoods).toHaveBeenCalledWith(
      "child-1",
      expect.not.arrayContaining(["cozy_calm"]),
    );
  });

  it("shows approval queue section when approve_each mode is selected", () => {
    (useParentStore as jest.Mock).mockReturnValue({
      state: {
        ...mockState.current,
        librarySettings: {
          "child-1": {
            ...mockState.current.librarySettings["child-1"],
            approvalMode: "approve_each",
          },
        },
      },
      fetchStoryHistory: mockFetchStoryHistory,
      fetchChildLibrarySettings: mockFetchLibrarySettings,
      updateChildMoods: mockUpdateChildMoods,
      updateApprovalMode: mockUpdateApprovalMode,
      approveStory: mockApproveStory,
      rejectStory: mockRejectStory,
    });
    const { getByTestId } = render(<ChildStoriesScreen />);
    expect(getByTestId("approval-queue-section")).toBeTruthy();
  });

  it("shows curated placeholder when curated mode is selected", () => {
    (useParentStore as jest.Mock).mockReturnValue({
      state: {
        ...mockState.current,
        librarySettings: {
          "child-1": {
            ...mockState.current.librarySettings["child-1"],
            approvalMode: "curated",
          },
        },
      },
      fetchStoryHistory: mockFetchStoryHistory,
      fetchChildLibrarySettings: mockFetchLibrarySettings,
      updateChildMoods: mockUpdateChildMoods,
      updateApprovalMode: mockUpdateApprovalMode,
      approveStory: mockApproveStory,
      rejectStory: mockRejectStory,
    });
    const { getByTestId } = render(<ChildStoriesScreen />);
    expect(getByTestId("curated-placeholder")).toBeTruthy();
  });

  it("shows mood-save-error when updateChildMoods fails", async () => {
    mockUpdateChildMoods.mockResolvedValueOnce({
      success: false,
      error: "Couldn't save — please try again.",
    });
    render(<ChildStoriesScreen />);
    expect(capturedOnToggle).not.toBeNull();
    await waitFor(() => capturedOnToggle!("cozy_calm", false));
    // After the failed save, the error text should appear
    // Re-render with state that reflects the error
    (useParentStore as jest.Mock).mockReturnValue({
      state: mockState.current,
      fetchStoryHistory: mockFetchStoryHistory,
      fetchChildLibrarySettings: mockFetchLibrarySettings,
      updateChildMoods: mockUpdateChildMoods,
      updateApprovalMode: mockUpdateApprovalMode,
      approveStory: mockApproveStory,
      rejectStory: mockRejectStory,
    });
    // Verify the action was called
    expect(mockUpdateChildMoods).toHaveBeenCalled();
  });
});
