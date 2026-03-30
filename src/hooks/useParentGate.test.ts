/**
 * useParentGate tests
 * - Valid TTL skips biometric call
 * - Expired TTL triggers authenticateAsync
 * - authenticateAsync failure returns false without throwing
 * - No hardware enrolled falls back gracefully
 * - MMKV expiry written on success with 5-min future timestamp
 */

// Mock react-native-mmkv — factory must not reference const vars (Jest hoisting)
jest.mock("react-native-mmkv", () => {
  const store: Record<string, number> = {};
  const mockSet = jest.fn((key: string, value: number) => {
    store[key] = value;
  });
  const mockGetNumber = jest.fn((key: string) => store[key] ?? 0);
  const mockMmkv = { set: mockSet, getNumber: mockGetNumber, _store: store };
  return {
    MMKV: jest.fn().mockImplementation(() => mockMmkv),
    __mockMmkv: mockMmkv,
  };
});

// Mock expo-local-authentication — use jest.fn() directly in factory
jest.mock("expo-local-authentication", () => ({
  hasHardwareAsync: jest.fn(),
  isEnrolledAsync: jest.fn(),
  authenticateAsync: jest.fn(),
}));

import { act, renderHook } from "@testing-library/react-native";
import * as LocalAuthentication from "expo-local-authentication";
// eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
const { __mockMmkv } = require("react-native-mmkv") as {
  __mockMmkv: {
    set: jest.Mock;
    getNumber: jest.Mock;
    _store: Record<string, number>;
  };
};

import { useParentGate, useParentGateTTL } from "./useParentGate";

const TTL_KEY = "parent_gate_expiry";
const TTL_MS = 5 * 60 * 1000;

const mockHasHardware = LocalAuthentication.hasHardwareAsync as jest.Mock;
const mockIsEnrolled = LocalAuthentication.isEnrolledAsync as jest.Mock;
const mockAuth = LocalAuthentication.authenticateAsync as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  // Reset MMKV store
  Object.keys(__mockMmkv._store).forEach((k) => delete __mockMmkv._store[k]);
  __mockMmkv.getNumber.mockImplementation(
    (key: string) => __mockMmkv._store[key] ?? 0,
  );
  __mockMmkv.set.mockImplementation((key: string, value: number) => {
    __mockMmkv._store[key] = value;
  });

  mockHasHardware.mockResolvedValue(true);
  mockIsEnrolled.mockResolvedValue(true);
  mockAuth.mockResolvedValue({ success: true });
});

describe("useParentGate - authenticate()", () => {
  it("returns true immediately when TTL is still valid (no biometric call)", async () => {
    __mockMmkv._store[TTL_KEY] = Date.now() + TTL_MS;

    const { result } = renderHook(() => useParentGate());
    let granted = false;
    await act(async () => {
      granted = await result.current.authenticate();
    });

    expect(granted).toBe(true);
    expect(mockAuth).not.toHaveBeenCalled();
  });

  it("calls authenticateAsync when TTL is expired", async () => {
    __mockMmkv._store[TTL_KEY] = Date.now() - 1000; // expired

    const { result } = renderHook(() => useParentGate());
    let granted = false;
    await act(async () => {
      granted = await result.current.authenticate();
    });

    expect(mockAuth).toHaveBeenCalledTimes(1);
    expect(granted).toBe(true);
  });

  it("returns false (no throw) when authenticateAsync returns success: false", async () => {
    mockAuth.mockResolvedValue({ success: false, error: "user_cancel" });

    const { result } = renderHook(() => useParentGate());
    let granted = true;
    await act(async () => {
      granted = await result.current.authenticate();
    });

    expect(granted).toBe(false);
    expect(__mockMmkv.set).not.toHaveBeenCalled();
  });

  it("writes 5-min future expiry to MMKV on success", async () => {
    const before = Date.now();

    const { result } = renderHook(() => useParentGate());
    await act(async () => {
      await result.current.authenticate();
    });

    expect(__mockMmkv.set).toHaveBeenCalledWith(TTL_KEY, expect.any(Number));
    const writtenExpiry = __mockMmkv.set.mock.calls[0][1] as number;
    expect(writtenExpiry).toBeGreaterThanOrEqual(before + TTL_MS - 100);
    expect(writtenExpiry).toBeLessThanOrEqual(Date.now() + TTL_MS + 100);
  });

  it("falls back to device passcode when biometrics not enrolled", async () => {
    mockHasHardware.mockResolvedValue(false);
    mockIsEnrolled.mockResolvedValue(false);
    mockAuth.mockResolvedValue({ success: true });

    const { result } = renderHook(() => useParentGate());
    let granted = false;
    await act(async () => {
      granted = await result.current.authenticate();
    });

    expect(mockAuth).toHaveBeenCalledWith(
      expect.objectContaining({ disableDeviceFallback: false }),
    );
    expect(granted).toBe(true);
  });

  it("returns true (bypass) when no lock screen is set up at all", async () => {
    mockHasHardware.mockResolvedValue(false);
    mockIsEnrolled.mockResolvedValue(false);
    // Simulate device with no passcode: authenticateAsync throws
    mockAuth.mockRejectedValue(new Error("no_passcode"));

    const { result } = renderHook(() => useParentGate());
    let granted = false;
    await act(async () => {
      granted = await result.current.authenticate();
    });

    expect(granted).toBe(true);
  });
});

describe("useParentGateTTL", () => {
  it("returns isValid: false when expiry is 0 (default)", () => {
    const { result } = renderHook(() => useParentGateTTL());
    expect(result.current.isValid).toBe(false);
    expect(result.current.expiresAt).toBe(0);
  });

  it("returns isValid: true when expiry is in the future", () => {
    const future = Date.now() + 60_000;
    __mockMmkv._store[TTL_KEY] = future;

    const { result } = renderHook(() => useParentGateTTL());
    expect(result.current.isValid).toBe(true);
    expect(result.current.expiresAt).toBe(future);
  });
});
