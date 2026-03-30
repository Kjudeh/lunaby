/**
 * SpeedControl component tests
 */

jest.mock("react-native-reanimated", () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("react-native-reanimated/mock"),
);

import { fireEvent, render } from "@testing-library/react-native";
import React from "react";

import SpeedControl from "../SpeedControl";

describe("SpeedControl component", () => {
  it("renders turtle icon at 0.75x", () => {
    const { getByText } = render(
      <SpeedControl speed={0.75} onPress={jest.fn()} />,
    );
    expect(getByText("🐢")).toBeTruthy();
  });

  it("renders rabbit icon at 1.25x", () => {
    const { getByText } = render(
      <SpeedControl speed={1.25} onPress={jest.fn()} />,
    );
    expect(getByText("🐇")).toBeTruthy();
  });

  it("renders no animal icon at 1.0x", () => {
    const { queryByText, getByTestId } = render(
      <SpeedControl speed={1.0} onPress={jest.fn()} />,
    );
    expect(queryByText("🐢")).toBeNull();
    expect(queryByText("🐇")).toBeNull();
    expect(getByTestId("speed-control-label")).toBeTruthy();
  });

  it("calls onPress when tapped", () => {
    const onPress = jest.fn();
    const { getByTestId } = render(
      <SpeedControl speed={1.0} onPress={onPress} />,
    );
    fireEvent.press(getByTestId("speed-control-button"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
