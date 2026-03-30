/**
 * parentStore — realtime subscription unit tests.
 * Verifies Supabase channel creation, cleanup, and in-place state updates.
 */

// Lazy refs for mock functions — must be declared before jest.mock() factories
// but assigned after, to avoid TDZ when factory is hoisted by Jest.
let mockRemoveChannel: jest.Mock;
let mockSubscribeFn: jest.Mock;
let mockOnFn: jest.Mock;
let mockChannelObj: { on: jest.Mock; subscribe: jest.Mock };

// Lazy closure pattern: closures are evaluated at call time, not at factory time
jest.mock("@/lib/supabase", () => ({
  supabase: {
    channel: jest.fn(() => mockChannelObj),
    removeChannel: (...args: unknown[]) => mockRemoveChannel(...args),
    auth: {
      getUser: jest.fn().mockResolvedValue({
        data: { user: { id: "parent-1" } },
      }),
    },
  },
}));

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

jest.mock("@/stores/profileStore", () => ({
  useProfileStore: {
    getState: jest.fn(() => ({ state: { allProfiles: [] } })),
  },
}));

import { useParentStore } from "../parentStore";
import { supabase } from "@/lib/supabase";

beforeEach(() => {
  mockRemoveChannel = jest.fn().mockResolvedValue("ok");
  mockSubscribeFn = jest.fn();
  mockOnFn = jest.fn();
  mockChannelObj = {
    on: jest.fn((...args: unknown[]) => {
      mockOnFn(...args);
      return mockChannelObj;
    }),
    subscribe: jest.fn(() => {
      mockSubscribeFn();
      return mockChannelObj;
    }),
  };
  jest.clearAllMocks();
  // Re-assign so closures in mock pick up fresh mocks
  mockRemoveChannel = jest.fn().mockResolvedValue("ok");
  mockSubscribeFn = jest.fn();
  mockOnFn = jest.fn();
  mockChannelObj = {
    on: jest.fn((...args: unknown[]) => {
      mockOnFn(...args);
      return mockChannelObj;
    }),
    subscribe: jest.fn(() => {
      mockSubscribeFn();
      return mockChannelObj;
    }),
  };
  useParentStore.getState().reset();
});

describe("subscribeToChildActivity", () => {
  it("creates a Supabase Realtime channel on subscribe", () => {
    useParentStore.getState().subscribeToChildActivity();
    expect(supabase.channel).toHaveBeenCalledWith(
      "story_progress_parent_dashboard",
    );
    expect(mockSubscribeFn).toHaveBeenCalled();
  });

  it("subscribes to postgres_changes on story_progress", () => {
    useParentStore.getState().subscribeToChildActivity();
    expect(mockOnFn).toHaveBeenCalledWith(
      "postgres_changes",
      expect.objectContaining({ table: "story_progress" }),
      expect.any(Function),
    );
  });

  it("cleans up any existing channel before creating a new one", () => {
    useParentStore.getState().subscribeToChildActivity();
    // Clear call counts accumulated from the first subscribe
    mockRemoveChannel.mockClear();
    // Subscribe again — should remove the existing channel
    useParentStore.getState().subscribeToChildActivity();
    expect(mockRemoveChannel).toHaveBeenCalledTimes(1);
  });
});

describe("unsubscribeFromChildActivity", () => {
  it("calls removeChannel on the active channel", () => {
    useParentStore.getState().subscribeToChildActivity();
    useParentStore.getState().unsubscribeFromChildActivity();
    expect(mockRemoveChannel).toHaveBeenCalledWith(mockChannelObj);
  });

  it("is idempotent — no error if no channel exists", () => {
    expect(() => {
      useParentStore.getState().unsubscribeFromChildActivity();
    }).not.toThrow();
  });
});

describe("handleActivityUpdate", () => {
  it("updates tonightStatus to in_progress when position > 0", () => {
    useParentStore.setState((store) => {
      store.state.children = [
        {
          id: "child-1",
          name: "Emma",
          avatarAnimal: "fox",
          currentStreak: 3,
          tonightStatus: "not_started",
          lastStory: null,
          weeklyConsistency: [false, false, false, false, false, false, false],
        },
      ];
    });

    useParentStore.getState().handleActivityUpdate({
      child_id: "child-1",
      story_id: "s1",
      position_seconds: 120,
      is_completed: false,
      updated_at: new Date().toISOString(),
    });

    expect(
      useParentStore.getState().state.children[0]?.tonightStatus,
    ).toBe("in_progress");
  });

  it("updates tonightStatus to completed when is_completed = true", () => {
    useParentStore.setState((store) => {
      store.state.children = [
        {
          id: "child-1",
          name: "Emma",
          avatarAnimal: "fox",
          currentStreak: 3,
          tonightStatus: "in_progress",
          lastStory: null,
          weeklyConsistency: [false, false, false, false, false, false, false],
        },
      ];
    });

    useParentStore.getState().handleActivityUpdate({
      child_id: "child-1",
      story_id: "s1",
      position_seconds: 1200,
      is_completed: true,
      updated_at: new Date().toISOString(),
    });

    expect(
      useParentStore.getState().state.children[0]?.tonightStatus,
    ).toBe("completed");
  });

  it("does not throw when child_id not found in local state", () => {
    expect(() => {
      useParentStore.getState().handleActivityUpdate({
        child_id: "unknown-child",
        story_id: "s1",
        position_seconds: 60,
        is_completed: false,
        updated_at: new Date().toISOString(),
      });
    }).not.toThrow();
  });
});

describe("setOnlineState", () => {
  it("updates isOnline to false", () => {
    useParentStore.getState().setOnlineState(false);
    expect(useParentStore.getState().state.isOnline).toBe(false);
  });

  it("updates isOnline to true", () => {
    // Force offline first
    useParentStore.setState((s) => { s.state.isOnline = false; });
    useParentStore.getState().setOnlineState(true);
    expect(useParentStore.getState().state.isOnline).toBe(true);
  });

  it("does not re-subscribe when transitioning from online to offline", () => {
    useParentStore.getState().setOnlineState(false);
    expect(supabase.channel).not.toHaveBeenCalled();
  });
});
