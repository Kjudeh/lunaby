/**
 * Parent dashboard — realtime subscription lifecycle and offline banner tests.
 */
import { render } from "@testing-library/react-native";

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock("expo-network", () => ({
  getNetworkStateAsync: jest.fn().mockResolvedValue({ isConnected: true }),
}));

const mockSubscribe = jest.fn();
const mockUnsubscribe = jest.fn();
const mockFetchDashboard = jest.fn().mockResolvedValue(undefined);
const mockSetOnlineState = jest.fn();

const mockDashboardState = {
  current: {
    children: [],
    loadingState: "success" as const,
    errorMessage: null,
    storyHistory: {},
    sleepInsights: {},
    isOnline: true,
  },
};

jest.mock("@/stores/parentStore", () => ({
  useParentStore: jest.fn(() => ({
    state: mockDashboardState.current,
    fetchDashboard: mockFetchDashboard,
    subscribeToChildActivity: mockSubscribe,
    unsubscribeFromChildActivity: mockUnsubscribe,
    setOnlineState: mockSetOnlineState,
  })),
}));

jest.mock("@/stores", () => ({
  useProfileStore: jest.fn(() => ({
    state: { allProfiles: [] },
  })),
}));

jest.mock("@/components/parent/ChildCard", () => {
  const { View } = require("react-native");
  return function MockChildCard() {
    return <View />;
  };
});

jest.mock("@/components/parent/OfflineBanner", () => {
  const { View } = require("react-native");
  return function MockOfflineBanner({ visible }: { visible: boolean }) {
    return visible ? <View testID="offline-banner" /> : null;
  };
});

import ParentDashboard from "../index";
import { useParentStore } from "@/stores/parentStore";

describe("ParentDashboard — realtime lifecycle", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDashboardState.current = {
      children: [],
      loadingState: "success",
      errorMessage: null,
      storyHistory: {},
      sleepInsights: {},
      isOnline: true,
    };
    (useParentStore as jest.Mock).mockReturnValue({
      state: mockDashboardState.current,
      fetchDashboard: mockFetchDashboard,
      subscribeToChildActivity: mockSubscribe,
      unsubscribeFromChildActivity: mockUnsubscribe,
      setOnlineState: mockSetOnlineState,
    });
  });

  it("calls subscribeToChildActivity on mount", () => {
    render(<ParentDashboard />);
    expect(mockSubscribe).toHaveBeenCalledTimes(1);
  });

  it("calls fetchDashboard on mount", () => {
    render(<ParentDashboard />);
    expect(mockFetchDashboard).toHaveBeenCalledTimes(1);
  });

  it("calls unsubscribeFromChildActivity on unmount", () => {
    const { unmount } = render(<ParentDashboard />);
    unmount();
    expect(mockUnsubscribe).toHaveBeenCalledTimes(1);
  });

  it("shows OfflineBanner when isOnline is false", () => {
    (useParentStore as jest.Mock).mockReturnValue({
      state: { ...mockDashboardState.current, isOnline: false },
      fetchDashboard: mockFetchDashboard,
      subscribeToChildActivity: mockSubscribe,
      unsubscribeFromChildActivity: mockUnsubscribe,
      setOnlineState: mockSetOnlineState,
    });
    const { getByTestId } = render(<ParentDashboard />);
    expect(getByTestId("offline-banner")).toBeTruthy();
  });

  it("does not show OfflineBanner when isOnline is true", () => {
    const { queryByTestId } = render(<ParentDashboard />);
    expect(queryByTestId("offline-banner")).toBeNull();
  });
});
