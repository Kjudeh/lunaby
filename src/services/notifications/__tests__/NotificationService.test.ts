/**
 * NotificationService — unit tests
 * Covers: FCM token registration, deep-link routing, daily cap, badge notification gating
 */

// ── expo-notifications mock ───────────────────────────────────────────────────
let mockPermissionStatus = "granted";
const mockGetExpoPushToken = jest.fn(async () => ({ data: "ExponentPushToken[test123]" }));
const mockSchedule = jest.fn(async () => "notif-id-1");
const mockGetLastResponse = jest.fn(async () => null);
const mockAddResponseListener = jest.fn(() => ({ remove: jest.fn() }));
const mockAddTokenListener = jest.fn(() => ({ remove: jest.fn() }));

jest.mock("expo-notifications", () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ status: mockPermissionStatus })),
  requestPermissionsAsync: jest.fn(async () => ({ status: mockPermissionStatus })),
  getExpoPushTokenAsync: () => mockGetExpoPushToken(),
  scheduleNotificationAsync: (opts: unknown) => mockSchedule(opts),
  getLastNotificationResponseAsync: () => mockGetLastResponse(),
  addNotificationResponseReceivedListener: (cb: unknown) => mockAddResponseListener(cb),
  addPushTokenListener: (cb: unknown) => mockAddTokenListener(cb),
}));

// ── react-native AppState mock ────────────────────────────────────────────────
jest.mock("react-native", () => ({
  AppState: { currentState: "background" },
}));

// ── expo-router mock ──────────────────────────────────────────────────────────
const mockRouterPush = jest.fn();
jest.mock("expo-router", () => ({
  router: { push: (...args: unknown[]) => mockRouterPush(...args) },
}));

// ── Supabase mock ─────────────────────────────────────────────────────────────
const chainable = { then: () => chainable, catch: () => chainable };
let mockPreferenceValue: boolean | null = true;
const mockGetUser = jest.fn(async () => ({ data: { user: { id: "parent-1" } } }));

jest.mock("@/lib/supabase", () => ({
  supabase: {
    auth: { getUser: () => mockGetUser() },
    from: jest.fn(() => ({
      update: jest.fn(() => ({ eq: jest.fn(() => chainable) })),
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(async () => ({
            data: mockPreferenceValue !== null ? { badge_achievements: mockPreferenceValue } : null,
          })),
        })),
      })),
    })),
  },
}));

// ── MMKV mock ─────────────────────────────────────────────────────────────────
const mockMmkvStore: Record<string, string | number | boolean> = {};
jest.mock("@/lib/storage", () => ({
  mmkv: {
    getString: jest.fn((k: string) => (typeof mockMmkvStore[k] === "string" ? mockMmkvStore[k] as string : undefined)),
    getNumber: jest.fn((k: string) => (typeof mockMmkvStore[k] === "number" ? mockMmkvStore[k] as number : undefined)),
    getBoolean: jest.fn((k: string) => (typeof mockMmkvStore[k] === "boolean" ? mockMmkvStore[k] as boolean : undefined)),
    set: jest.fn((k: string, v: string | number | boolean) => { mockMmkvStore[k] = v; }),
    delete: jest.fn((k: string) => { delete mockMmkvStore[k]; }),
  },
}));

import {
  registerFCMToken,
  handleNotificationResponse,
  handleColdStartNotification,
  addNotificationResponseListener,
  getDailyCount,
  isOverDailyCap,
  incrementDailyCount,
  sendBadgeAwardNotification,
  configureNotificationHandler,
  isAppForeground,
  requestPermissions,
} from "../../NotificationService";
import type { NotificationResponse } from "expo-notifications";

beforeEach(() => {
  Object.keys(mockMmkvStore).forEach((k) => delete mockMmkvStore[k]);
  mockSchedule.mockClear();
  mockGetUser.mockClear();
  mockRouterPush.mockClear();
  mockGetLastResponse.mockClear();
  mockPermissionStatus = "granted";
  mockPreferenceValue = true;
});

// ── isAppForeground ────────────────────────────────────────────────────────────

describe("isAppForeground", () => {
  it("returns false when AppState is background", () => {
    expect(isAppForeground()).toBe(false);
  });
});

// ── configureNotificationHandler ─────────────────────────────────────────────

describe("configureNotificationHandler", () => {
  it("calls ExpoNotifications.setNotificationHandler", () => {
    const { setNotificationHandler } = require("expo-notifications");
    configureNotificationHandler();
    expect(setNotificationHandler).toHaveBeenCalledWith(
      expect.objectContaining({ handleNotification: expect.any(Function) }),
    );
  });
});

// ── requestPermissions ────────────────────────────────────────────────────────

describe("requestPermissions", () => {
  it("returns true when permission is granted", async () => {
    expect(await requestPermissions()).toBe(true);
  });

  it("returns cached 'granted' without re-requesting", async () => {
    mockMmkvStore["notifications_permission"] = "granted";
    const { requestPermissionsAsync } = require("expo-notifications");
    await requestPermissions();
    expect(requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it("returns false and stores 'denied' when permission denied", async () => {
    mockPermissionStatus = "denied";
    const result = await requestPermissions();
    expect(result).toBe(false);
    expect(mockMmkvStore["notifications_permission"]).toBe("denied");
  });
});

// ── registerFCMToken ──────────────────────────────────────────────────────────

describe("registerFCMToken", () => {
  it("obtains Expo push token and stores in MMKV", async () => {
    await registerFCMToken();
    expect(mockMmkvStore["fcm_token"]).toBe("ExponentPushToken[test123]");
  });

  it("upserts token to Supabase parent_accounts", async () => {
    await registerFCMToken();
    const { supabase } = require("@/lib/supabase");
    expect(supabase.from).toHaveBeenCalledWith("parent_accounts");
  });

  it("skips registration when permission denied", async () => {
    mockPermissionStatus = "denied";
    mockMmkvStore["notifications_permission"] = "denied";
    await registerFCMToken();
    expect(mockGetExpoPushToken).not.toHaveBeenCalled();
  });
});

// ── handleNotificationResponse (deep-link) ───────────────────────────────────

function makeResponse(type: string, childId?: string): NotificationResponse {
  return {
    actionIdentifier: "default",
    notification: {
      request: {
        identifier: "r1",
        content: {
          title: "Lunaby",
          body: "test",
          data: { type, childId, screen: "/(child)/" },
          sound: null,
          badge: null,
          subtitle: null,
          launchImageName: null,
        },
        trigger: { type: "push" } as never,
      },
      date: Date.now(),
    },
  } as NotificationResponse;
}

describe("handleNotificationResponse", () => {
  it("navigates to /(child)/ on bedtime_at tap", () => {
    handleNotificationResponse(makeResponse("bedtime_at", "child-1"));
    expect(mockRouterPush).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: "/(child)/" }),
    );
  });

  it("navigates to /(child)/ on bedtime_30min tap", () => {
    handleNotificationResponse(makeResponse("bedtime_30min", "child-1"));
    expect(mockRouterPush).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: "/(child)/" }),
    );
  });

  it("includes childId in params", () => {
    handleNotificationResponse(makeResponse("bedtime_at", "child-abc"));
    expect(mockRouterPush).toHaveBeenCalledWith(
      expect.objectContaining({ params: expect.objectContaining({ activeChildId: "child-abc" }) }),
    );
  });

  it("navigates without params when no childId", () => {
    handleNotificationResponse(makeResponse("bedtime_at"));
    expect(mockRouterPush).toHaveBeenCalledWith("/(child)/");
  });

  it("does NOT navigate for unknown notification type", () => {
    handleNotificationResponse(makeResponse("some_other_type", "child-1"));
    expect(mockRouterPush).not.toHaveBeenCalled();
  });
});

describe("handleColdStartNotification", () => {
  it("navigates when last notification response exists", async () => {
    mockGetLastResponse.mockResolvedValueOnce(makeResponse("bedtime_at", "c1"));
    await handleColdStartNotification();
    expect(mockRouterPush).toHaveBeenCalled();
  });

  it("no-ops when no last notification response", async () => {
    mockGetLastResponse.mockResolvedValueOnce(null);
    await handleColdStartNotification();
    expect(mockRouterPush).not.toHaveBeenCalled();
  });
});

describe("addNotificationResponseListener", () => {
  it("registers a response listener and returns subscription", () => {
    const sub = addNotificationResponseListener();
    expect(mockAddResponseListener).toHaveBeenCalled();
    expect(typeof sub.remove).toBe("function");
  });
});

// ── Daily notification cap ─────────────────────────────────────────────────────

describe("daily cap", () => {
  it("getDailyCount returns 0 initially", () => {
    expect(getDailyCount("c1")).toBe(0);
  });

  it("incrementDailyCount increments the count", () => {
    incrementDailyCount("c1");
    expect(getDailyCount("c1")).toBe(1);
    incrementDailyCount("c1");
    expect(getDailyCount("c1")).toBe(2);
  });

  it("isOverDailyCap returns false below 2", () => {
    incrementDailyCount("c1");
    expect(isOverDailyCap("c1")).toBe(false);
  });

  it("isOverDailyCap returns true at 2", () => {
    incrementDailyCount("c1");
    incrementDailyCount("c1");
    expect(isOverDailyCap("c1")).toBe(true);
  });

  it("caps are per-child (different children independent)", () => {
    incrementDailyCount("c1");
    incrementDailyCount("c1");
    expect(isOverDailyCap("c2")).toBe(false);
  });
});

// ── sendBadgeAwardNotification ─────────────────────────────────────────────────

describe("sendBadgeAwardNotification", () => {
  it("sends notification when under cap and preference enabled", async () => {
    await sendBadgeAwardNotification("c1", "First Dream", "Alex");
    expect(mockSchedule).toHaveBeenCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({
          body: "Alex just earned First Dream!",
        }),
      }),
    );
  });

  it("increments daily count after sending", async () => {
    await sendBadgeAwardNotification("c1", "First Dream", "Alex");
    expect(getDailyCount("c1")).toBe(1);
  });

  it("skips when over daily cap", async () => {
    incrementDailyCount("c1");
    incrementDailyCount("c1");
    await sendBadgeAwardNotification("c1", "First Dream", "Alex");
    expect(mockSchedule).not.toHaveBeenCalled();
  });

  it("skips when permission denied", async () => {
    mockPermissionStatus = "denied";
    await sendBadgeAwardNotification("c1", "First Dream", "Alex");
    expect(mockSchedule).not.toHaveBeenCalled();
  });

  it("skips when badge_achievements preference is disabled", async () => {
    mockPreferenceValue = false;
    await sendBadgeAwardNotification("c1", "First Dream", "Alex");
    expect(mockSchedule).not.toHaveBeenCalled();
  });

  it("sends when preference is null (defaults to enabled)", async () => {
    mockPreferenceValue = null;
    await sendBadgeAwardNotification("c1", "First Dream", "Alex");
    expect(mockSchedule).toHaveBeenCalled();
  });
});
