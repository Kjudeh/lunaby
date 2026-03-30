/**
 * BedtimeScheduler — unit tests
 * Covers: schedule with correct UTC times, cancel removes MMKV keys,
 * rescheduleAll iterates children, no-op when bedtime_utc is null.
 */

// ── expo-notifications mock ───────────────────────────────────────────────────
let mockPermissionStatus = "granted";
const scheduledNotifications: Record<string, unknown> = {};

const mockSchedule = jest.fn(async ({ identifier }: { identifier?: string }) => {
  const id = identifier ?? `notif-${Math.random()}`;
  scheduledNotifications[id] = true;
  return id;
});
const mockCancel = jest.fn(async (_id: string) => {});
const mockGetPermissions = jest.fn(async () => ({ status: mockPermissionStatus }));

jest.mock("expo-notifications", () => ({
  scheduleNotificationAsync: (opts: unknown) => mockSchedule(opts as { identifier?: string }),
  cancelScheduledNotificationAsync: (id: string) => mockCancel(id),
  getPermissionsAsync: () => mockGetPermissions(),
  SchedulableTriggerInputTypes: { CALENDAR: "calendar" },
}));

// ── SQLite mock ────────────────────────────────────────────────────────────────
let mockChildRows: { id: string; bedtime_utc: string | null }[] = [];

const mockDb = {
  getFirstAsync: jest.fn(async (_sql: string, params: unknown[]) => {
    const id = params[0] as string;
    return mockChildRows.find((r) => r.id === id) ?? null;
  }),
  getAllAsync: jest.fn(async () => mockChildRows.filter((r) => r.bedtime_utc !== null)),
  execAsync: jest.fn(),
  runAsync: jest.fn(),
};

jest.mock("expo-sqlite", () => ({
  openDatabaseAsync: jest.fn(async () => mockDb),
}));

// ── MMKV mock ─────────────────────────────────────────────────────────────────
const mockMmkvStore: Record<string, string> = {};
jest.mock("@/lib/storage", () => ({
  mmkv: {
    getString: jest.fn((key: string) => mockMmkvStore[key] ?? undefined),
    set: jest.fn((key: string, value: string) => { mockMmkvStore[key] = value; }),
    delete: jest.fn((key: string) => { delete mockMmkvStore[key]; }),
  },
}));

import { scheduleBedtime, cancelBedtime, rescheduleAll } from "../BedtimeScheduler";

beforeEach(() => {
  mockChildRows = [];
  Object.keys(mockMmkvStore).forEach((k) => delete mockMmkvStore[k]);
  mockSchedule.mockClear();
  mockCancel.mockClear();
  mockGetPermissions.mockClear();
  mockDb.getFirstAsync.mockClear();
  mockDb.getAllAsync.mockClear();
  mockPermissionStatus = "granted";
});

// ── Tests ──────────────────────────────────────────────────────────────────────

describe("scheduleBedtime", () => {
  it("no-ops when bedtime_utc is null", async () => {
    mockChildRows = [{ id: "c1", bedtime_utc: null }];
    await scheduleBedtime("c1");
    expect(mockSchedule).not.toHaveBeenCalled();
  });

  it("no-ops when permissions not granted", async () => {
    mockPermissionStatus = "denied";
    mockChildRows = [{ id: "c1", bedtime_utc: "21:00:00" }];
    await scheduleBedtime("c1");
    expect(mockSchedule).not.toHaveBeenCalled();
  });

  it("schedules two notifications (at-bedtime and 30-before)", async () => {
    mockChildRows = [{ id: "c1", bedtime_utc: "21:00:00" }];
    await scheduleBedtime("c1");
    expect(mockSchedule).toHaveBeenCalledTimes(2);
  });

  it("schedules at-bedtime notification at correct UTC hour/minute", async () => {
    mockChildRows = [{ id: "c1", bedtime_utc: "21:30:00" }];
    await scheduleBedtime("c1");
    const calls = mockSchedule.mock.calls.map((c) => (c[0] as { trigger: { hour: number; minute: number } }).trigger);
    expect(calls).toContainEqual(expect.objectContaining({ hour: 21, minute: 30 }));
  });

  it("schedules 30-min-before at correct UTC hour/minute", async () => {
    mockChildRows = [{ id: "c1", bedtime_utc: "21:30:00" }];
    await scheduleBedtime("c1");
    const calls = mockSchedule.mock.calls.map((c) => (c[0] as { trigger: { hour: number; minute: number } }).trigger);
    expect(calls).toContainEqual(expect.objectContaining({ hour: 21, minute: 0 }));
  });

  it("handles midnight wraparound for 30-before (00:15 → 23:45 reminder)", async () => {
    mockChildRows = [{ id: "c1", bedtime_utc: "00:15:00" }];
    await scheduleBedtime("c1");
    const calls = mockSchedule.mock.calls.map((c) => (c[0] as { trigger: { hour: number; minute: number } }).trigger);
    expect(calls).toContainEqual(expect.objectContaining({ hour: 23, minute: 45 }));
  });

  it("stores notification identifiers in MMKV", async () => {
    mockChildRows = [{ id: "c1", bedtime_utc: "21:00:00" }];
    await scheduleBedtime("c1");
    const { mmkv } = await import("@/lib/storage");
    expect(mmkv.set).toHaveBeenCalledWith("bedtime_notif_c1_bedtime", expect.any(String));
    expect(mmkv.set).toHaveBeenCalledWith("bedtime_notif_c1_30min", expect.any(String));
  });

  it("cancels existing notifications before rescheduling", async () => {
    // Pre-populate existing identifiers
    mockMmkvStore["bedtime_notif_c1_bedtime"] = "old-bed-id";
    mockMmkvStore["bedtime_notif_c1_30min"] = "old-30-id";
    mockChildRows = [{ id: "c1", bedtime_utc: "21:00:00" }];
    await scheduleBedtime("c1");
    expect(mockCancel).toHaveBeenCalledWith("old-bed-id");
    expect(mockCancel).toHaveBeenCalledWith("old-30-id");
  });

  it("schedules with repeats: true for daily delivery", async () => {
    mockChildRows = [{ id: "c1", bedtime_utc: "20:00:00" }];
    await scheduleBedtime("c1");
    const calls = mockSchedule.mock.calls.map(
      (c) => (c[0] as { trigger: { repeats: boolean } }).trigger,
    );
    expect(calls.every((t) => t.repeats === true)).toBe(true);
  });
});

describe("cancelBedtime", () => {
  it("cancels both scheduled notifications", async () => {
    mockMmkvStore["bedtime_notif_c1_bedtime"] = "bed-id";
    mockMmkvStore["bedtime_notif_c1_30min"] = "30-id";
    await cancelBedtime("c1");
    expect(mockCancel).toHaveBeenCalledWith("bed-id");
    expect(mockCancel).toHaveBeenCalledWith("30-id");
  });

  it("removes MMKV entries after cancellation", async () => {
    mockMmkvStore["bedtime_notif_c1_bedtime"] = "bed-id";
    mockMmkvStore["bedtime_notif_c1_30min"] = "30-id";
    await cancelBedtime("c1");
    const { mmkv } = await import("@/lib/storage");
    expect(mmkv.delete).toHaveBeenCalledWith("bedtime_notif_c1_bedtime");
    expect(mmkv.delete).toHaveBeenCalledWith("bedtime_notif_c1_30min");
  });

  it("no-ops silently when no identifiers stored", async () => {
    await cancelBedtime("c1");
    expect(mockCancel).not.toHaveBeenCalled();
  });
});

describe("rescheduleAll", () => {
  it("calls scheduleBedtime for each child with bedtime_utc set", async () => {
    mockChildRows = [
      { id: "c1", bedtime_utc: "21:00:00" },
      { id: "c2", bedtime_utc: "20:30:00" },
    ];
    await rescheduleAll();
    // 2 children × 2 notifications each = 4 scheduleNotificationAsync calls
    expect(mockSchedule).toHaveBeenCalledTimes(4);
  });

  it("skips children with null bedtime_utc (already filtered by SQL)", async () => {
    mockChildRows = [
      { id: "c1", bedtime_utc: null },
      { id: "c2", bedtime_utc: "20:00:00" },
    ];
    // getAllAsync returns only non-null rows
    mockDb.getAllAsync.mockResolvedValueOnce([{ id: "c2", bedtime_utc: "20:00:00" }]);
    await rescheduleAll();
    expect(mockSchedule).toHaveBeenCalledTimes(2); // only c2
  });

  it("no-ops when no children have bedtime set", async () => {
    mockDb.getAllAsync.mockResolvedValueOnce([]);
    await rescheduleAll();
    expect(mockSchedule).not.toHaveBeenCalled();
  });
});
