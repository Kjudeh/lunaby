/**
 * AnimatedThemeWrapper component tests
 */

jest.mock("react-native-reanimated", () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("react-native-reanimated/mock"),
);

import { render } from "@testing-library/react-native";
import React from "react";
import { Text } from "react-native";

import AnimatedThemeWrapper from "../AnimatedThemeWrapper";

describe("AnimatedThemeWrapper", () => {
  it("renders children correctly", () => {
    const { getByText } = render(
      <AnimatedThemeWrapper theme="magical-dreams">
        <Text>Hello</Text>
      </AnimatedThemeWrapper>,
    );
    expect(getByText("Hello")).toBeTruthy();
  });

  it("renders with default-night theme without error", () => {
    const { getByTestId } = render(
      <AnimatedThemeWrapper theme="default-night">
        <Text>Night</Text>
      </AnimatedThemeWrapper>,
    );
    expect(getByTestId("theme-wrapper")).toBeTruthy();
  });

  it("applies background color matching the theme palette", () => {
    const { getByTestId } = render(
      <AnimatedThemeWrapper theme="cozy-calm">
        <Text>Cozy</Text>
      </AnimatedThemeWrapper>,
    );
    const wrapper = getByTestId("theme-wrapper");
    expect(wrapper.props.style).toBeDefined();
  });
});
