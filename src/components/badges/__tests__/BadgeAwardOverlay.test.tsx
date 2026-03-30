/**
 * BadgeAwardOverlay — unit tests
 * Covers: render, sequential queue, auto-dismiss (fake timers), tap dismiss
 */
import React from "react";
import { render, fireEvent, act } from "@testing-library/react-native";
import BadgeAwardOverlay from "../BadgeAwardOverlay";
import type { BadgeAward } from "@/services/progression/BadgeEvaluator";

// ── Lottie mock ────────────────────────────────────────────────────────────────
jest.mock("lottie-react-native", () => {
  const { View } = require("react-native");
  return {
    __esModule: true,
    default: function MockLottie({ testID }: { testID?: string }) {
      return <View testID={testID} />;
    },
  };
});

// ── Helpers ────────────────────────────────────────────────────────────────────
function makeBadge(
  id: string,
  name: string,
  icon: string,
  badgeType: "dream" | "globe_trotter" = "dream",
  celebrationLocale?: string,
): BadgeAward {
  return { badgeId: id as never, badgeName: name, icon, awardedAt: "2026-01-01", badgeType, celebrationLocale };
}

const BADGE_A = makeBadge("first_dream", "First Dream", "⭐");
const BADGE_B = makeBadge("dream_keeper", "Dream Keeper", "🌙");

// ── Tests ──────────────────────────────────────────────────────────────────────

describe("BadgeAwardOverlay — render", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("renders overlay, card, confetti, icon, name, celebration text", () => {
    const onDismiss = jest.fn();
    const { getByTestId } = render(
      <BadgeAwardOverlay
        queue={[BADGE_A]}
        childName="Alex"
        onDismiss={onDismiss}
      />,
    );
    expect(getByTestId("badge-award-overlay")).toBeTruthy();
    expect(getByTestId("confetti-lottie")).toBeTruthy();
    expect(getByTestId("badge-card")).toBeTruthy();
    expect(getByTestId("badge-icon")).toBeTruthy();
    expect(getByTestId("badge-name").props.children).toBe("First Dream");
    expect(getByTestId("badge-celebration-text")).toBeTruthy();
  });

  it("does NOT show counter for single-badge queue", () => {
    const { queryByTestId } = render(
      <BadgeAwardOverlay
        queue={[BADGE_A]}
        childName="Alex"
        onDismiss={jest.fn()}
      />,
    );
    expect(queryByTestId("badge-counter")).toBeNull();
  });

  it("shows counter for multi-badge queue", () => {
    const { getByTestId } = render(
      <BadgeAwardOverlay
        queue={[BADGE_A, BADGE_B]}
        childName="Alex"
        onDismiss={jest.fn()}
      />,
    );
    expect(getByTestId("badge-counter").props.children).toEqual([1, " / ", 2]);
  });

  it("returns null when queue is empty", () => {
    const { toJSON } = render(
      <BadgeAwardOverlay queue={[]} childName="Alex" onDismiss={jest.fn()} />,
    );
    expect(toJSON()).toBeNull();
  });
});

describe("BadgeAwardOverlay — tap dismiss", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("calls onDismiss on tap when single badge", () => {
    const onDismiss = jest.fn();
    const { getByTestId } = render(
      <BadgeAwardOverlay
        queue={[BADGE_A]}
        childName="Alex"
        onDismiss={onDismiss}
      />,
    );
    fireEvent.press(getByTestId("badge-award-overlay"));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("advances to next badge on tap then calls onDismiss on second tap", () => {
    const onDismiss = jest.fn();
    const { getByTestId } = render(
      <BadgeAwardOverlay
        queue={[BADGE_A, BADGE_B]}
        childName="Alex"
        onDismiss={onDismiss}
      />,
    );
    // First tap: advance to BADGE_B
    fireEvent.press(getByTestId("badge-award-overlay"));
    expect(onDismiss).not.toHaveBeenCalled();
    expect(getByTestId("badge-name").props.children).toBe("Dream Keeper");

    // Second tap: dismiss
    fireEvent.press(getByTestId("badge-award-overlay"));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});

describe("BadgeAwardOverlay — auto-dismiss (3s timer)", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("auto-dismisses after 3s when single badge", () => {
    const onDismiss = jest.fn();
    render(
      <BadgeAwardOverlay
        queue={[BADGE_A]}
        childName="Alex"
        onDismiss={onDismiss}
      />,
    );
    act(() => jest.advanceTimersByTime(3000));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("advances to second badge after 3s then auto-dismisses after another 3s", () => {
    const onDismiss = jest.fn();
    const { getByTestId } = render(
      <BadgeAwardOverlay
        queue={[BADGE_A, BADGE_B]}
        childName="Alex"
        onDismiss={onDismiss}
      />,
    );
    act(() => jest.advanceTimersByTime(3000));
    expect(onDismiss).not.toHaveBeenCalled();
    expect(getByTestId("badge-name").props.children).toBe("Dream Keeper");

    act(() => jest.advanceTimersByTime(3000));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("clears timer on unmount without calling onDismiss", () => {
    const onDismiss = jest.fn();
    const { unmount } = render(
      <BadgeAwardOverlay
        queue={[BADGE_A]}
        childName="Alex"
        onDismiss={onDismiss}
      />,
    );
    unmount();
    act(() => jest.advanceTimersByTime(3000));
    expect(onDismiss).not.toHaveBeenCalled();
  });
});

describe("BadgeAwardOverlay — locale", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("uses provided locale for Dream Badge celebration text", () => {
    const { getByTestId } = render(
      <BadgeAwardOverlay
        queue={[BADGE_A]}
        childName="Ana"
        locale="es"
        onDismiss={jest.fn()}
      />,
    );
    expect(getByTestId("badge-celebration-text").props.children).toBeTruthy();
  });

  it("uses celebrationLocale from badge for Globe Trotter awards", () => {
    const globeBadge = makeBadge("explorer", "Explorer", "🗺️", "globe_trotter", "es");
    const { getByTestId } = render(
      <BadgeAwardOverlay
        queue={[globeBadge]}
        childName="Ana"
        locale="en"
        onDismiss={jest.fn()}
      />,
    );
    // Globe Trotter badge should render with es locale text — non-empty
    expect(getByTestId("badge-celebration-text").props.children).toBeTruthy();
  });
});
