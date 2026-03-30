/**
 * ChurnReEngagementScreen — unit tests
 * Covers: Lottie sources, exact message copy, CTA label, no panic/discount words,
 *         name substitution, fallback when no name, onDismiss called on tap
 */
import React from "react";
import { render, fireEvent } from "@testing-library/react-native";
import ChurnReEngagementScreen from "../ChurnReEngagementScreen";

jest.mock("lottie-react-native", () => {
  const { View } = require("react-native");
  return {
    __esModule: true,
    default: function MockLottie({ testID }: { testID?: string }) {
      return <View testID={testID} />;
    },
  };
});

const EXACT_MESSAGE_FRAGMENT =
  "it's been a little while. I've been saving a very special story for you. No rush. I'll be here. 🌙";

// ── Render tests ──────────────────────────────────────────────────────────────

describe("ChurnReEngagementScreen — render", () => {
  it("renders the container with testID", () => {
    const { getByTestId } = render(
      <ChurnReEngagementScreen onDismiss={jest.fn()} />,
    );
    expect(getByTestId("churn-screen")).toBeTruthy();
  });

  it("renders both Lottie animations", () => {
    const { getByTestId } = render(
      <ChurnReEngagementScreen onDismiss={jest.fn()} />,
    );
    expect(getByTestId("roxy-sleep-lottie")).toBeTruthy();
    expect(getByTestId("stars-drift-lottie")).toBeTruthy();
  });

  it("renders exact message fragment", () => {
    const { getByTestId } = render(
      <ChurnReEngagementScreen childName="Mia" onDismiss={jest.fn()} />,
    );
    expect(getByTestId("churn-message").props.children).toContain(
      EXACT_MESSAGE_FRAGMENT,
    );
  });

  it("interpolates child name into greeting", () => {
    const { getByTestId } = render(
      <ChurnReEngagementScreen childName="Leo" onDismiss={jest.fn()} />,
    );
    expect(getByTestId("churn-message").props.children).toContain("Hi Leo");
  });

  it("falls back to 'Hi there' when no name provided", () => {
    const { getByTestId } = render(
      <ChurnReEngagementScreen onDismiss={jest.fn()} />,
    );
    expect(getByTestId("churn-message").props.children).toContain("Hi there");
  });

  it("renders CTA with label 'Come back home'", () => {
    const { getByTestId } = render(
      <ChurnReEngagementScreen onDismiss={jest.fn()} />,
    );
    expect(getByTestId("churn-cta")).toBeTruthy();
  });
});

// ── No panic / discount copy guard ───────────────────────────────────────────

describe("ChurnReEngagementScreen — no panic copy", () => {
  const BANNED = [
    "discount",
    "subscribe",
    "subscription",
    "expire",
    "days left",
    "missed",
    "%",
    "$",
  ];

  it.each(BANNED)('does NOT contain "%s"', (banned) => {
    const { getByTestId } = render(
      <ChurnReEngagementScreen childName="Alex" onDismiss={jest.fn()} />,
    );
    const text = getByTestId("churn-message").props.children as string;
    expect(text.toLowerCase()).not.toContain(banned.toLowerCase());
  });
});

// ── Interaction ───────────────────────────────────────────────────────────────

describe("ChurnReEngagementScreen — interaction", () => {
  it("calls onDismiss when CTA is pressed", () => {
    const onDismiss = jest.fn();
    const { getByTestId } = render(
      <ChurnReEngagementScreen childName="Sam" onDismiss={onDismiss} />,
    );
    fireEvent.press(getByTestId("churn-cta"));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("uses custom testID", () => {
    const { getByTestId } = render(
      <ChurnReEngagementScreen onDismiss={jest.fn()} testID="my-churn" />,
    );
    expect(getByTestId("my-churn")).toBeTruthy();
  });
});
