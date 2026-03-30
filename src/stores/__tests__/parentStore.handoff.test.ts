/**
 * Tests for parentStore handoff mode actions:
 * setHandoffMode, saveBedtimeOrder, triggerHandoff, clearHandoffMessage, MMKV hydration
 */

jest.mock("expo-sqlite", () => ({
  openDatabaseAsync: jest.fn(() =>
    Promise.resolve({
      execAsync: jest.fn().mockResolvedValue(undefined),
      getAllAsync: jest.fn().mockResolvedValue([]),
      getFirstAsync: jest.fn().mockResolvedValue(null),
      runAsync: jest.fn().mockResolvedValue(undefined),
    }),
  ),
}));

let mockGetBoolean: jest.Mock;
let mockGetString: jest.Mock;
let mockSetFn: jest.Mock;

jest.mock("@/lib/storage", () => ({
  mmkv: {
    getBoolean: (...args: unknown[]) => mockGetBoolean?.(...args),
    getString: (...args: unknown[]) => mockGetString?.(...args),
    set: (...args: unknown[]) => mockSetFn?.(...args),
    getNumber: jest.fn(),
    delete: jest.fn(),
  },
}));

const chainable = { then: () => chainable, catch: () => chainable };
jest.mock("@/lib/supabase", () => ({
  supabase: {
    from: () => ({
      update: () => ({ eq: () => chainable }),
    }),
    auth: {
      getUser: jest.fn().mockResolvedValue({
        data: { user: { id: "user-1" } },
      }),
    },
    channel: () => ({
      on: jest.fn().mockReturnThis(),
      subscribe: jest.fn(),
    }),
    removeChannel: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock("@/stores", () => ({
  useProfileStore: {
    getState: () => ({ state: { allProfiles: [] } }),
  },
}));

jest.mock("@/constants/moods", () => ({
  MOODS: [],
}));

import { act, renderHook } from "@testing-library/react-native";
import { useParentStore } from "../parentStore";

beforeEach(() => {
  mockGetBoolean = jest.fn().mockReturnValue(undefined);
  mockGetString = jest.fn().mockReturnValue(undefined);
  mockSetFn = jest.fn();
  // Reset store state between tests
  useParentStore.getState().reset();
});

describe("parentStore handoff — setHandoffMode", () => {
  it("updates handoffModeEnabled optimistically", async () => {
    const { result } = renderHook(() => useParentStore());
    expect(result.current.state.handoffModeEnabled).toBe(false);
    await act(async () => {
      await result.current.setHandoffMode(true);
    });
    expect(result.current.state.handoffModeEnabled).toBe(true);
  });

  it("writes to MMKV on enable", async () => {
    const { result } = renderHook(() => useParentStore());
    await act(async () => {
      await result.current.setHandoffMode(true);
    });
    expect(mockSetFn).toHaveBeenCalledWith("parent.handoffModeEnabled", true);
  });

  it("writes false to MMKV on disable", async () => {
    const { result } = renderHook(() => useParentStore());
    await act(async () => {
      await result.current.setHandoffMode(true);
      await result.current.setHandoffMode(false);
    });
    expect(mockSetFn).toHaveBeenCalledWith("parent.handoffModeEnabled", false);
  });
});

describe("parentStore handoff — saveBedtimeOrder", () => {
  it("updates bedtimeOrder in state", async () => {
    const { result } = renderHook(() => useParentStore());
    const order = ["child-1", "child-2", "child-3"];
    await act(async () => {
      await result.current.saveBedtimeOrder(order);
    });
    expect(result.current.state.bedtimeOrder).toEqual(order);
  });

  it("persists order to MMKV", async () => {
    const { result } = renderHook(() => useParentStore());
    const order = ["child-2", "child-1"];
    await act(async () => {
      await result.current.saveBedtimeOrder(order);
    });
    expect(mockSetFn).toHaveBeenCalledWith(
      "parent.bedtimeOrder",
      JSON.stringify(order),
    );
  });
});

describe("parentStore handoff — triggerHandoff", () => {
  it("sets handoffMessage for next child in order", async () => {
    const { result } = renderHook(() => useParentStore());
    await act(async () => {
      result.current.setState((s) => {
        s.children = [
          {
            id: "child-1",
            name: "Emma",
            avatarAnimal: "fox",
            currentStreak: 0,
            tonightStatus: "not_started",
            lastStory: null,
            weeklyConsistency: [],
          },
          {
            id: "child-2",
            name: "Noah",
            avatarAnimal: "owl",
            currentStreak: 0,
            tonightStatus: "not_started",
            lastStory: null,
            weeklyConsistency: [],
          },
        ];
        s.bedtimeOrder = ["child-1", "child-2"];
        s.activeChildId = "child-1";
      });
    });
    act(() => {
      result.current.triggerHandoff();
    });
    expect(result.current.state.handoffMessage).toBe("Now it's Noah's turn!");
    expect(result.current.state.activeChildId).toBe("child-2");
  });

  it("sets allChildrenDoneTonight when no next child", async () => {
    const { result } = renderHook(() => useParentStore());
    await act(async () => {
      result.current.setState((s) => {
        s.bedtimeOrder = ["child-1"];
        s.activeChildId = "child-1";
      });
    });
    act(() => {
      result.current.triggerHandoff();
    });
    expect(result.current.state.allChildrenDoneTonight).toBe(true);
    expect(result.current.state.handoffMessage).toBeNull();
  });

  it("clearHandoffMessage sets handoffMessage to null", async () => {
    const { result } = renderHook(() => useParentStore());
    await act(async () => {
      result.current.setState((s) => {
        s.handoffMessage = "Now it's Lily's turn!";
      });
    });
    act(() => {
      result.current.clearHandoffMessage();
    });
    expect(result.current.state.handoffMessage).toBeNull();
  });
});

describe("parentStore handoff — MMKV hydration", () => {
  it("loads handoffModeEnabled = true from MMKV on init", () => {
    // Hydration happens at module import time — test via isolateModules
    let loadedEnabled: boolean | undefined;
    jest.isolateModules(() => {
      mockGetBoolean = jest.fn().mockReturnValue(true);
      mockGetString = jest.fn().mockReturnValue(undefined);
      // Re-require the store so loadHandoffState() is called fresh
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { useParentStore: freshStore } = require("../parentStore") as {
        useParentStore: typeof useParentStore;
      };
      loadedEnabled = freshStore.getState().state.handoffModeEnabled;
    });
    expect(loadedEnabled).toBe(true);
  });

  it("loads bedtimeOrder from MMKV on init", () => {
    let loadedOrder: string[] | undefined;
    jest.isolateModules(() => {
      mockGetBoolean = jest.fn().mockReturnValue(undefined);
      mockGetString = jest.fn().mockReturnValue(JSON.stringify(["child-2", "child-1"]));
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { useParentStore: freshStore } = require("../parentStore") as {
        useParentStore: typeof useParentStore;
      };
      loadedOrder = freshStore.getState().state.bedtimeOrder;
    });
    expect(loadedOrder).toEqual(["child-2", "child-1"]);
  });
});
