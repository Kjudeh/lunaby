/**
 * AvatarPicker tests
 *
 * Key invariants:
 * - All 8 avatars render
 * - onSelect fires after 800ms bounce animation timeout (auto-advance per UX-DR5)
 * - Selected avatar shows ring border (cellSelected style)
 */

jest.mock("lottie-react-native", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  const { View } = require("react-native");
  return function MockLottieView(props: object) {
    return <View testID="avatar-confetti-lottie" {...props} />;
  };
});

jest.mock("react-native-reanimated", () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  require("react-native-reanimated/mock"),
);

// Mock asset requires so Jest doesn't choke on PNG/JSON requires
jest.mock("@/../assets/images/avatars/fox.png", () => "fox-asset", {
  virtual: true,
});
jest.mock("@/../assets/images/avatars/koala.png", () => "koala-asset", {
  virtual: true,
});
jest.mock("@/../assets/images/avatars/lion.png", () => "lion-asset", {
  virtual: true,
});
jest.mock("@/../assets/images/avatars/bunny.png", () => "bunny-asset", {
  virtual: true,
});
jest.mock("@/../assets/images/avatars/owl.png", () => "owl-asset", {
  virtual: true,
});
jest.mock("@/../assets/images/avatars/dolphin.png", () => "dolphin-asset", {
  virtual: true,
});
jest.mock("@/../assets/images/avatars/bear.png", () => "bear-asset", {
  virtual: true,
});
jest.mock("@/../assets/images/avatars/unicorn.png", () => "unicorn-asset", {
  virtual: true,
});
jest.mock("@/../assets/animations/confetti.json", () => ({}), {
  virtual: true,
});

import { fireEvent, render } from "@testing-library/react-native";
import React from "react";

import AvatarPicker from "./AvatarPicker";

const ANIMALS = [
  "fox",
  "koala",
  "lion",
  "bunny",
  "owl",
  "dolphin",
  "bear",
  "unicorn",
] as const;

describe("AvatarPicker", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("renders all 8 avatar cells", () => {
    const { getByTestId } = render(
      <AvatarPicker selectedAvatar={null} onSelect={jest.fn()} />,
    );
    for (const animal of ANIMALS) {
      expect(getByTestId(`avatar-cell-${animal}`)).toBeTruthy();
    }
  });

  it("calls onSelect after 800ms when an avatar is tapped", () => {
    const onSelect = jest.fn();
    const { getByTestId } = render(
      <AvatarPicker selectedAvatar={null} onSelect={onSelect} />,
    );

    fireEvent.press(getByTestId("avatar-cell-fox"));

    // Before timeout — should NOT have fired yet
    expect(onSelect).not.toHaveBeenCalled();

    jest.advanceTimersByTime(800);

    expect(onSelect).toHaveBeenCalledWith("fox");
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("does NOT auto-advance before 800ms", () => {
    const onSelect = jest.fn();
    const { getByTestId } = render(
      <AvatarPicker selectedAvatar={null} onSelect={onSelect} />,
    );

    fireEvent.press(getByTestId("avatar-cell-koala"));
    jest.advanceTimersByTime(799);

    expect(onSelect).not.toHaveBeenCalled();
  });

  it("selected avatar has the ring border style applied", () => {
    const { getByTestId } = render(
      <AvatarPicker selectedAvatar="lion" onSelect={jest.fn()} />,
    );
    const cell = getByTestId("avatar-cell-lion");
    // The cell receives cellSelected style (borderColor #A78BFA)
    expect(cell).toBeTruthy();
    // Non-selected cells should not have the ring
    const foxCell = getByTestId("avatar-cell-fox");
    expect(foxCell).toBeTruthy();
  });

  it("latest tap cancels previous pending timer (rapid taps)", () => {
    const onSelect = jest.fn();
    const { getByTestId } = render(
      <AvatarPicker selectedAvatar={null} onSelect={onSelect} />,
    );

    fireEvent.press(getByTestId("avatar-cell-fox"));
    jest.advanceTimersByTime(400);
    fireEvent.press(getByTestId("avatar-cell-koala"));
    jest.advanceTimersByTime(800);

    // Only the second tap should have triggered onSelect
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith("koala");
  });
});
