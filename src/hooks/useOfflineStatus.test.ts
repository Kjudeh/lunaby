/**
 * useOfflineStatus hook tests
 */

jest.mock("expo-network", () => ({
  getNetworkStateAsync: jest.fn(),
}));

jest.mock("@/services/sync/SyncService", () => ({
  processSyncQueue: jest.fn().mockResolvedValue(undefined),
}));

import { act, renderHook } from "@testing-library/react-native";

import { useOfflineStatus } from "./useOfflineStatus";

function getNetwork() {
  return jest.requireMock("expo-network") as {
    getNetworkStateAsync: jest.Mock;
  };
}

function getSyncService() {
  return jest.requireMock("@/services/sync/SyncService") as {
    processSyncQueue: jest.Mock;
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("useOfflineStatus", () => {
  it("reports isOnline=true when network is connected", async () => {
    getNetwork().getNetworkStateAsync.mockResolvedValue({
      isConnected: true,
      isInternetReachable: true,
    });
    const { result } = renderHook(() => useOfflineStatus());
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.isOnline).toBe(true);
    expect(result.current.isOffline).toBe(false);
  });

  it("reports isOffline=true when not connected", async () => {
    getNetwork().getNetworkStateAsync.mockResolvedValue({
      isConnected: false,
      isInternetReachable: false,
    });
    const { result } = renderHook(() => useOfflineStatus());
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.isOffline).toBe(true);
    expect(result.current.isOnline).toBe(false);
  });

  it("calls processSyncQueue when transitioning from offline to online", async () => {
    getNetwork().getNetworkStateAsync
      .mockResolvedValueOnce({ isConnected: false, isInternetReachable: false })
      .mockResolvedValue({ isConnected: true, isInternetReachable: true });

    const { result } = renderHook(() => useOfflineStatus());

    // Initial check — goes offline
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.isOffline).toBe(true);

    // Timer fires — back online
    await act(async () => {
      jest.advanceTimersByTime(10_000);
      await Promise.resolve();
    });
    expect(result.current.isOnline).toBe(true);
    expect(getSyncService().processSyncQueue).toHaveBeenCalled();
  });
});
