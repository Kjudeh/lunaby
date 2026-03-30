/**
 * Notification preferences screen — unit tests
 * Covers: 5 toggles rendered, marketing initialises false, toggle calls updatePreference
 */
import React from "react";
import { render, fireEvent, act, waitFor } from "@testing-library/react-native";
import NotificationPreferencesScreen from "../notifications";

// ── Supabase auth mock ─────────────────────────────────────────────────────────
jest.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getUser: jest.fn(async () => ({ data: { user: { id: "parent-1" } } })),
    },
  },
}));

// ── NotificationPreferencesService mock ───────────────────────────────────────
const mockGetPreferences = jest.fn(async () => ({
  bedtime_reminders: true,
  badge_achievements: true,
  new_content_alerts: true,
  weekly_report: true,
  marketing: false,
}));
const mockUpdatePreference = jest.fn(async () => {});

jest.mock("@/services/notifications/NotificationPreferencesService", () => ({
  getPreferences: (...args: unknown[]) => mockGetPreferences(...args),
  updatePreference: (...args: unknown[]) => mockUpdatePreference(...args),
}));

beforeEach(() => {
  mockGetPreferences.mockClear();
  mockUpdatePreference.mockClear();
});

async function renderScreen() {
  let result: ReturnType<typeof render>;
  await act(async () => {
    result = render(<NotificationPreferencesScreen />);
  });
  return result!;
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("NotificationPreferencesScreen — render", () => {
  it("shows loading skeleton initially", () => {
    const { getByTestId } = render(<NotificationPreferencesScreen />);
    expect(getByTestId("prefs-skeleton")).toBeTruthy();
  });

  it("renders all 5 toggle rows after load", async () => {
    const { getByTestId } = await renderScreen();
    expect(getByTestId("pref-row-bedtime_reminders")).toBeTruthy();
    expect(getByTestId("pref-row-badge_achievements")).toBeTruthy();
    expect(getByTestId("pref-row-new_content_alerts")).toBeTruthy();
    expect(getByTestId("pref-row-weekly_report")).toBeTruthy();
    expect(getByTestId("pref-row-marketing")).toBeTruthy();
  });

  it("marketing toggle initialises to false", async () => {
    const { getByTestId } = await renderScreen();
    const marketingSwitch = getByTestId("pref-switch-marketing");
    expect(marketingSwitch.props.value).toBe(false);
  });

  it("bedtime_reminders toggle initialises to true", async () => {
    const { getByTestId } = await renderScreen();
    const toggle = getByTestId("pref-switch-bedtime_reminders");
    expect(toggle.props.value).toBe(true);
  });

  it("shows marketing note text", async () => {
    const { getByTestId } = await renderScreen();
    expect(getByTestId("marketing-note")).toBeTruthy();
  });
});

describe("NotificationPreferencesScreen — interaction", () => {
  it("calls updatePreference when a toggle is changed", async () => {
    const { getByTestId } = await renderScreen();
    const toggle = getByTestId("pref-switch-badge_achievements");
    await act(async () => {
      fireEvent(toggle, "onValueChange", false);
    });
    expect(mockUpdatePreference).toHaveBeenCalledWith("parent-1", "badge_achievements", false);
  });

  it("shows success toast after saving", async () => {
    const { getByTestId, queryByTestId } = await renderScreen();
    await act(async () => {
      fireEvent(getByTestId("pref-switch-weekly_report"), "onValueChange", false);
    });
    expect(queryByTestId("prefs-save-toast")).toBeTruthy();
  });

  it("reverts toggle and shows error toast on save failure", async () => {
    mockUpdatePreference.mockRejectedValueOnce(new Error("network error"));
    const { getByTestId } = await renderScreen();

    await act(async () => {
      fireEvent(getByTestId("pref-switch-badge_achievements"), "onValueChange", false);
    });

    await waitFor(() => {
      expect(getByTestId("prefs-error-toast")).toBeTruthy();
    });
    // Value should be reverted to true
    expect(getByTestId("pref-switch-badge_achievements").props.value).toBe(true);
  });
});

describe("NotificationPreferencesScreen — error state", () => {
  it("shows error banner when getPreferences fails", async () => {
    mockGetPreferences.mockRejectedValueOnce(new Error("network"));
    const { supabase } = require("@/lib/supabase");
    supabase.auth.getUser.mockRejectedValueOnce(new Error("auth error"));

    let result: ReturnType<typeof render>;
    await act(async () => {
      result = render(<NotificationPreferencesScreen />);
    });
    await waitFor(() => {
      expect(result!.getByTestId("prefs-load-error")).toBeTruthy();
    });
  });
});
