/**
 * useProfileSwitch tests
 * - switchProfile writes correct ID to MMKV
 * - switchProfile calls setActiveChild with fetched profile
 * - No authentication triggered during switch
 */

jest.mock("react-native-mmkv", () => {
  const store: Record<string, string> = {};
  const mockSet = jest.fn((key: string, value: string) => {
    store[key] = value;
  });
  const mockGetString = jest.fn((key: string) => store[key]);
  const mockMmkv = { set: mockSet, getString: mockGetString, _store: store };
  return {
    MMKV: jest.fn().mockImplementation(() => mockMmkv),
    __mockMmkv: mockMmkv,
  };
});

jest.mock("expo-local-authentication", () => ({
  hasHardwareAsync: jest.fn(),
  isEnrolledAsync: jest.fn(),
  authenticateAsync: jest.fn(),
}));

jest.mock("@/services/profile/ProfileService", () => ({
  getChildProfileById: jest.fn(),
}));

jest.mock("@/stores", () => ({
  useProfileStore: jest.fn(),
}));

import { act, renderHook } from "@testing-library/react-native";
import * as LocalAuthentication from "expo-local-authentication";

import * as ProfileService from "@/services/profile/ProfileService";
import { useProfileStore } from "@/stores";

// eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
const { __mockMmkv } = require("react-native-mmkv") as {
  __mockMmkv: {
    set: jest.Mock;
    getString: jest.Mock;
    _store: Record<string, string>;
  };
};

import type { ChildProfile } from "@/types/profile";

import { useProfileSwitch } from "./useProfileSwitch";

const MOCK_PROFILE: ChildProfile = {
  id: "profile-abc",
  parentId: "parent-1",
  name: "Luna",
  companionName: "Roxy",
  avatarAnimal: "fox",
  avatarKey: "fox",
  ageBand: "explorer",
  language: "en",
  bedtime: "20:00",
  syncPending: false,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const mockSetActiveChild = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  Object.keys(__mockMmkv._store).forEach((k) => delete __mockMmkv._store[k]);
  __mockMmkv.set.mockImplementation((key: string, value: string) => {
    __mockMmkv._store[key] = value;
  });
  __mockMmkv.getString.mockImplementation(
    (key: string) => __mockMmkv._store[key],
  );

  (ProfileService.getChildProfileById as jest.Mock).mockResolvedValue(
    MOCK_PROFILE,
  );
  (useProfileStore as unknown as jest.Mock).mockReturnValue({
    setActiveChild: mockSetActiveChild,
  });
});

describe("useProfileSwitch", () => {
  it("writes the profile ID to MMKV on switch", async () => {
    const { result } = renderHook(() => useProfileSwitch());
    await act(async () => {
      await result.current.switchProfile("profile-abc");
    });

    expect(__mockMmkv.set).toHaveBeenCalledWith(
      "lunaby_active_child_id",
      "profile-abc",
    );
  });

  it("calls setActiveChild with the fetched profile", async () => {
    const { result } = renderHook(() => useProfileSwitch());
    await act(async () => {
      await result.current.switchProfile("profile-abc");
    });

    expect(ProfileService.getChildProfileById).toHaveBeenCalledWith(
      "profile-abc",
    );
    expect(mockSetActiveChild).toHaveBeenCalledWith(MOCK_PROFILE);
  });

  it("does not trigger any authentication during switch", async () => {
    const { result } = renderHook(() => useProfileSwitch());
    await act(async () => {
      await result.current.switchProfile("profile-abc");
    });

    expect(LocalAuthentication.authenticateAsync).not.toHaveBeenCalled();
    expect(LocalAuthentication.hasHardwareAsync).not.toHaveBeenCalled();
  });
});
