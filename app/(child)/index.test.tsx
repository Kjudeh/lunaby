jest.mock("expo-router", () => ({
  Stack: {
    Screen: ({ children }: { children?: React.ReactNode }) => children ?? null,
  },
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
  useFocusEffect: jest.fn(),
}));

jest.mock("@/services/companion/CompanionGreetingService", () => ({
  resolveGreeting: jest.fn().mockResolvedValue({
    scenario: "first_open",
    text: "Hello, Emma!",
  }),
}));

jest.mock("@/components/avatar/CompanionGreeting", () => {
  const React = require("react");
  const { View } = require("react-native");
  return {
    __esModule: true,
    default: function MockCompanionGreeting() {
      return React.createElement(View, { testID: "companion-greeting-mock" });
    },
  };
});

jest.mock("react-native-mmkv", () => ({
  MMKV: jest.fn().mockImplementation(() => ({
    set: jest.fn(),
    getString: jest.fn().mockReturnValue(null),
    getNumber: jest.fn().mockReturnValue(0),
  })),
}));

jest.mock("expo-image", () => ({
  Image: "Image",
}));

jest.mock("expo-sqlite", () => ({
  openDatabaseAsync: jest.fn().mockResolvedValue({
    execAsync: jest.fn().mockResolvedValue(undefined),
    getAllAsync: jest.fn().mockResolvedValue([]),
    getFirstAsync: jest.fn().mockResolvedValue(null),
    runAsync: jest.fn().mockResolvedValue({ lastInsertRowId: 1, changes: 1 }),
  }),
}));

jest.mock("@/lib/storage", () => ({
  mmkv: { getString: jest.fn().mockReturnValue(undefined), set: jest.fn() },
}));

jest.mock("@/lib/supabase", () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn().mockResolvedValue({ data: [], error: null }),
    })),
  },
}));

jest.mock("@/stores/libraryStore", () => ({
  useLibraryStore: () => ({
    state: { tonightStory: null, tonightStatus: "idle" },
    checkAndRefreshTonightStory: jest.fn().mockResolvedValue(undefined),
  }),
}));

jest.mock("@/components/child/ParentGateButton", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  const { View } = require("react-native");
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  const React = require("react");
  return function MockParentGateButton() {
    return React.createElement(View, { testID: "parent-gate-button-mock" });
  };
});

jest.mock("@/components/profile/ProfileSwitcher", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  const { View } = require("react-native");
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  const React = require("react");
  return function MockProfileSwitcher() {
    return React.createElement(View, { testID: "profile-switcher-mock" });
  };
});

jest.mock("@/hooks/useParentGate", () => ({
  useParentGate: () => ({ authenticate: jest.fn().mockResolvedValue(true) }),
}));

jest.mock("@/hooks/useProfileSwitch", () => ({
  useProfileSwitch: () => ({ switchProfile: jest.fn() }),
  getPersistedActiveChildId: jest.fn().mockReturnValue(null),
}));

jest.mock("@/stores", () => ({
  useProfileStore: () => ({
    state: { activeChild: null, allProfiles: [] },
    setActiveChild: jest.fn(),
  }),
}));

jest.mock("@/services/download/DownloadService", () => ({
  autoDownloadTonightStory: jest.fn().mockResolvedValue(undefined),
}));

import { render } from "@testing-library/react-native";
import React from "react";

import ChildHome from "./index";

describe("ChildHome screen", () => {
  it("renders with correct testID", () => {
    const { getByTestId } = render(<ChildHome />);
    expect(getByTestId("child-home-screen")).toBeTruthy();
  });

  it("renders loading state when tonightStatus is idle", () => {
    const { getByTestId } = render(<ChildHome />);
    expect(getByTestId("tonight-loading")).toBeTruthy();
  });
});
