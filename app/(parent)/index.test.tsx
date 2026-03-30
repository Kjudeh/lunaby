import { render } from "@testing-library/react-native";

jest.mock("expo-network", () => ({
  getNetworkStateAsync: jest.fn().mockResolvedValue({ isConnected: true }),
}));

// Mock expo-router
jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

// Mock parentStore
const mockFetchDashboard = jest.fn().mockResolvedValue(undefined);
const mockRealtimeActions = {
  subscribeToChildActivity: jest.fn(),
  unsubscribeFromChildActivity: jest.fn(),
  setOnlineState: jest.fn(),
};
const mockParentState = {
  current: {
    children: [],
    loadingState: "idle" as const,
    errorMessage: null,
    isOnline: true,
  },
};

jest.mock("@/stores/parentStore", () => ({
  useParentStore: jest.fn(() => ({
    state: mockParentState.current,
    fetchDashboard: mockFetchDashboard,
    ...mockRealtimeActions,
  })),
}));

// Mock profileStore
jest.mock("@/stores", () => ({
  useProfileStore: jest.fn(() => ({
    state: { allProfiles: [] },
  })),
}));

jest.mock("@/components/parent/OfflineBanner", () => {
  const { View } = require("react-native");
  return function MockOfflineBanner() {
    return <View />;
  };
});

// Mock ChildCard
jest.mock("@/components/parent/ChildCard", () => {
  const { View } = require("react-native");
  return function MockChildCard({ child }: { child: { id: string } }) {
    return <View testID={`child-card-${child.id}`} />;
  };
});

import ParentDashboard from "./index";
import type { ChildDashboardItem } from "@/stores/parentStore";
import { useParentStore } from "@/stores/parentStore";
import { useProfileStore } from "@/stores";

describe("ParentDashboard screen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParentState.current = {
      children: [],
      loadingState: "idle",
      errorMessage: null,
      isOnline: true,
    };
    (useProfileStore as jest.Mock).mockReturnValue({
      state: { allProfiles: [] },
    });
  });

  it("renders with correct testID", () => {
    const { getByTestId } = render(<ParentDashboard />);
    expect(getByTestId("parent-dashboard-screen")).toBeTruthy();
  });

  it("shows skeleton when loading", () => {
    (useParentStore as jest.Mock).mockReturnValue({
      state: { children: [], loadingState: "loading", errorMessage: null, isOnline: true },
      fetchDashboard: mockFetchDashboard,
      ...mockRealtimeActions,
    });
    const { getByTestId } = render(<ParentDashboard />);
    expect(getByTestId("dashboard-skeleton")).toBeTruthy();
  });

  it("shows skeleton in idle state", () => {
    (useParentStore as jest.Mock).mockReturnValue({
      state: { children: [], loadingState: "idle", errorMessage: null, isOnline: true },
      fetchDashboard: mockFetchDashboard,
      ...mockRealtimeActions,
    });
    const { getByTestId } = render(<ParentDashboard />);
    expect(getByTestId("dashboard-skeleton")).toBeTruthy();
  });

  it("shows empty state when success with no children", () => {
    (useParentStore as jest.Mock).mockReturnValue({
      state: { children: [], loadingState: "success", errorMessage: null, isOnline: true },
      fetchDashboard: mockFetchDashboard,
      ...mockRealtimeActions,
    });
    const { getByTestId } = render(<ParentDashboard />);
    expect(getByTestId("dashboard-empty")).toBeTruthy();
  });

  it("shows error banner on error", () => {
    (useParentStore as jest.Mock).mockReturnValue({
      state: { children: [], loadingState: "error", errorMessage: "DB error", isOnline: true },
      fetchDashboard: mockFetchDashboard,
      ...mockRealtimeActions,
    });
    const { getByTestId } = render(<ParentDashboard />);
    expect(getByTestId("dashboard-error")).toBeTruthy();
  });

  it("renders child cards when success with children", () => {
    const child: ChildDashboardItem = {
      id: "c1",
      name: "Emma",
      avatarAnimal: "fox",
      currentStreak: 2,
      tonightStatus: "completed",
      lastStory: null,
      weeklyConsistency: [true, false, true, false, false, false, false],
    };
    (useParentStore as jest.Mock).mockReturnValue({
      state: { children: [child], loadingState: "success", errorMessage: null, isOnline: true },
      fetchDashboard: mockFetchDashboard,
      ...mockRealtimeActions,
    });
    (useProfileStore as jest.Mock).mockReturnValue({
      state: { allProfiles: [{ id: "c1" }] },
    });
    const { getByTestId } = render(<ParentDashboard />);
    expect(getByTestId("children-list")).toBeTruthy();
    expect(getByTestId("child-card-c1")).toBeTruthy();
  });

  it("hides Add Child button when 4 children exist", () => {
    const children: ChildDashboardItem[] = Array.from({ length: 4 }, (_, i) => ({
      id: `c${i}`,
      name: `Child ${i}`,
      avatarAnimal: "fox" as const,
      currentStreak: 0,
      tonightStatus: "not_started" as const,
      lastStory: null,
      weeklyConsistency: [false, false, false, false, false, false, false],
    }));
    (useParentStore as jest.Mock).mockReturnValue({
      state: { children, loadingState: "success", errorMessage: null, isOnline: true },
      fetchDashboard: mockFetchDashboard,
      ...mockRealtimeActions,
    });
    (useProfileStore as jest.Mock).mockReturnValue({
      state: { allProfiles: children },
    });
    const { queryByTestId } = render(<ParentDashboard />);
    expect(queryByTestId("add-child-button")).toBeNull();
  });

  it("shows Add Child button when fewer than 4 children", () => {
    const child: ChildDashboardItem = {
      id: "c1",
      name: "Emma",
      avatarAnimal: "fox",
      currentStreak: 0,
      tonightStatus: "not_started",
      lastStory: null,
      weeklyConsistency: [false, false, false, false, false, false, false],
    };
    (useParentStore as jest.Mock).mockReturnValue({
      state: { children: [child], loadingState: "success", errorMessage: null, isOnline: true },
      fetchDashboard: mockFetchDashboard,
      ...mockRealtimeActions,
    });
    (useProfileStore as jest.Mock).mockReturnValue({
      state: { allProfiles: [{ id: "c1" }] },
    });
    const { getByTestId } = render(<ParentDashboard />);
    expect(getByTestId("add-child-button")).toBeTruthy();
  });

  it("calls fetchDashboard on mount", () => {
    render(<ParentDashboard />);
    expect(mockFetchDashboard).toHaveBeenCalledTimes(1);
  });
});
