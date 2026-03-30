import { render, fireEvent, act } from "@testing-library/react-native";

jest.mock("expo-router", () => ({
  useLocalSearchParams: () => ({ id: "child-1" }),
}));

jest.mock("@/components/parent/BedtimeSlider", () => {
  const { View, Text } = require("react-native");
  return {
    __esModule: true,
    default: ({ value }: { value: number; onSlidingComplete?: (v: number) => void }) => (
      <View testID="bedtime-slider-mock">
        <Text testID="bedtime-slider-value">{value}</Text>
      </View>
    ),
  };
});

const mockUpdateChildSetting = jest.fn().mockResolvedValue(undefined);
const mockFetchChildSettings = jest.fn().mockResolvedValue(undefined);
const mockSaveChildBedtime = jest.fn().mockResolvedValue(undefined);

const mockSettingsState = {
  current: {
    childSettings: {} as Record<string, {
      data: unknown;
      loadingState: string;
      errorMessage: string | null;
    }>,
  },
};

jest.mock("@/stores/parentStore", () => ({
  useParentStore: jest.fn(() => ({
    state: mockSettingsState.current,
    fetchChildSettings: mockFetchChildSettings,
    updateChildSetting: mockUpdateChildSetting,
    saveChildBedtime: mockSaveChildBedtime,
  })),
}));

import ChildSettingsScreen from "../settings";
import { useParentStore } from "@/stores/parentStore";

const DEFAULT_SETTINGS = {
  storiesPerNight: null,
  oneMoreStoryEnabled: true,
  maxListeningMinutes: null,
  narratorVoiceId: "",
  playbackSpeed: "normal" as const,
  ambientSoundsEnabled: true,
  whisperModeEnabled: true,
  primaryLanguage: "en",
  secondaryLanguage: null,
  autoDimEnabled: true,
  bedtimeMinutes: 1200,
};

const successState = () => ({
  childSettings: {
    "child-1": {
      data: { ...DEFAULT_SETTINGS },
      loadingState: "success",
      errorMessage: null,
    },
  },
});

function baseReturn(overrideState?: object) {
  return {
    state: overrideState ?? successState(),
    fetchChildSettings: mockFetchChildSettings,
    updateChildSetting: mockUpdateChildSetting,
    saveChildBedtime: mockSaveChildBedtime,
  };
}

describe("ChildSettingsScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSettingsState.current = successState() as typeof mockSettingsState.current;
    (useParentStore as jest.Mock).mockReturnValue(baseReturn());
  });

  it("renders with correct testID", () => {
    const { getByTestId } = render(<ChildSettingsScreen />);
    expect(getByTestId("child-settings-screen")).toBeTruthy();
  });

  it("shows skeleton while loading (idle state)", () => {
    (useParentStore as jest.Mock).mockReturnValue(
      baseReturn({
        childSettings: {
          "child-1": { data: null, loadingState: "idle", errorMessage: null },
        },
      }),
    );
    const { getByTestId } = render(<ChildSettingsScreen />);
    expect(getByTestId("settings-skeleton")).toBeTruthy();
  });

  it("shows skeleton while loading (loading state)", () => {
    (useParentStore as jest.Mock).mockReturnValue(
      baseReturn({
        childSettings: {
          "child-1": { data: null, loadingState: "loading", errorMessage: null },
        },
      }),
    );
    const { getByTestId } = render(<ChildSettingsScreen />);
    expect(getByTestId("settings-skeleton")).toBeTruthy();
  });

  it("shows error banner on load error", () => {
    (useParentStore as jest.Mock).mockReturnValue(
      baseReturn({
        childSettings: {
          "child-1": { data: null, loadingState: "error", errorMessage: "DB fail" },
        },
      }),
    );
    const { getByTestId, queryByText } = render(<ChildSettingsScreen />);
    expect(getByTestId("settings-load-error")).toBeTruthy();
    // Raw error not shown to user
    expect(queryByText("DB fail")).toBeNull();
  });

  it("calls fetchChildSettings on mount", () => {
    render(<ChildSettingsScreen />);
    expect(mockFetchChildSettings).toHaveBeenCalledWith("child-1");
  });

  it("renders BedtimeSlider with current bedtime value", () => {
    const { getByTestId, getByText } = render(<ChildSettingsScreen />);
    expect(getByTestId("bedtime-slider-mock")).toBeTruthy();
    expect(getByText("1200")).toBeTruthy();
  });

  it("renders one-more-story switch", () => {
    const { getByTestId } = render(<ChildSettingsScreen />);
    expect(getByTestId("one-more-story-switch")).toBeTruthy();
  });

  it("renders ambient sounds switch", () => {
    const { getByTestId } = render(<ChildSettingsScreen />);
    expect(getByTestId("ambient-sounds-switch")).toBeTruthy();
  });

  it("renders whisper mode switch", () => {
    const { getByTestId } = render(<ChildSettingsScreen />);
    expect(getByTestId("whisper-mode-switch")).toBeTruthy();
  });

  it("renders auto-dim switch", () => {
    const { getByTestId } = render(<ChildSettingsScreen />);
    expect(getByTestId("auto-dim-switch")).toBeTruthy();
  });

  it("renders stories-per-night segmented options", () => {
    const { getByTestId } = render(<ChildSettingsScreen />);
    expect(getByTestId("stories-per-night-1")).toBeTruthy();
    expect(getByTestId("stories-per-night-null")).toBeTruthy();
  });

  it("renders max-listening segmented options", () => {
    const { getByTestId } = render(<ChildSettingsScreen />);
    expect(getByTestId("max-listening-15")).toBeTruthy();
    expect(getByTestId("max-listening-null")).toBeTruthy();
  });

  it("renders playback speed options", () => {
    const { getByTestId } = render(<ChildSettingsScreen />);
    expect(getByTestId("playback-speed-turtle")).toBeTruthy();
    expect(getByTestId("playback-speed-normal")).toBeTruthy();
    expect(getByTestId("playback-speed-rabbit")).toBeTruthy();
  });

  it("renders language pickers", () => {
    const { getByTestId } = render(<ChildSettingsScreen />);
    expect(getByTestId("primary-language-picker")).toBeTruthy();
    expect(getByTestId("secondary-language-picker")).toBeTruthy();
  });

  it("calls updateChildSetting when toggling one-more-story", async () => {
    const { getByTestId } = render(<ChildSettingsScreen />);
    const sw = getByTestId("one-more-story-switch");
    await act(async () => {
      fireEvent(sw, "valueChange", false);
    });
    expect(mockUpdateChildSetting).toHaveBeenCalledWith(
      "child-1",
      "oneMoreStoryEnabled",
      false,
    );
  });

  it("calls updateChildSetting when toggling ambient sounds", async () => {
    const { getByTestId } = render(<ChildSettingsScreen />);
    const sw = getByTestId("ambient-sounds-switch");
    await act(async () => {
      fireEvent(sw, "valueChange", false);
    });
    expect(mockUpdateChildSetting).toHaveBeenCalledWith(
      "child-1",
      "ambientSoundsEnabled",
      false,
    );
  });

  it("calls updateChildSetting when selecting playback speed", async () => {
    const { getByTestId } = render(<ChildSettingsScreen />);
    await act(async () => {
      fireEvent.press(getByTestId("playback-speed-turtle"));
    });
    expect(mockUpdateChildSetting).toHaveBeenCalledWith(
      "child-1",
      "playbackSpeed",
      "turtle",
    );
  });

  it("calls updateChildSetting when selecting stories per night", async () => {
    const { getByTestId } = render(<ChildSettingsScreen />);
    await act(async () => {
      fireEvent.press(getByTestId("stories-per-night-3"));
    });
    expect(mockUpdateChildSetting).toHaveBeenCalledWith(
      "child-1",
      "storiesPerNight",
      3,
    );
  });

  it("calls updateChildSetting when selecting primary language", async () => {
    const { getByTestId } = render(<ChildSettingsScreen />);
    await act(async () => {
      fireEvent.press(getByTestId("primary-language-picker-es"));
    });
    expect(mockUpdateChildSetting).toHaveBeenCalledWith(
      "child-1",
      "primaryLanguage",
      "es",
    );
  });

  it("calls updateChildSetting when selecting secondary language None", async () => {
    const { getByTestId } = render(<ChildSettingsScreen />);
    await act(async () => {
      fireEvent.press(getByTestId("secondary-language-picker-null"));
    });
    expect(mockUpdateChildSetting).toHaveBeenCalledWith(
      "child-1",
      "secondaryLanguage",
      null,
    );
  });
});
