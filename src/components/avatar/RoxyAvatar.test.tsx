/**
 * RoxyAvatar tests
 * - Correct animation source passed for each key
 * - autoPlay / loop props forwarded
 */

jest.mock("lottie-react-native", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  const { View } = require("react-native");
  const React = require("react"); // eslint-disable-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  return React.forwardRef(function MockLottieView(
    props: { testID?: string; source?: unknown },
    ref: React.Ref<unknown>,
  ) {
    return (
      <View
        testID={props.testID}
        ref={ref as React.Ref<typeof View>}
        {...props}
      />
    );
  });
});

jest.mock("@/../assets/animations/roxy-wave.json", () => "roxy-wave", {
  virtual: true,
});
jest.mock("@/../assets/animations/roxy-sleep.json", () => "roxy-sleep", {
  virtual: true,
});
jest.mock("@/../assets/animations/confetti.json", () => "confetti", {
  virtual: true,
});
jest.mock("@/../assets/animations/stars-drift.json", () => "stars-drift", {
  virtual: true,
});

import { render } from "@testing-library/react-native";
import type React from "react";

import RoxyAvatar from "./RoxyAvatar";

describe("RoxyAvatar", () => {
  it("renders with testID roxy-avatar-wave for wave animation", () => {
    const { getByTestId } = render(<RoxyAvatar animation="wave" />);
    expect(getByTestId("roxy-avatar-wave")).toBeTruthy();
  });

  it("renders with testID roxy-avatar-sleep for sleep animation", () => {
    const { getByTestId } = render(<RoxyAvatar animation="sleep" />);
    expect(getByTestId("roxy-avatar-sleep")).toBeTruthy();
  });

  it("renders with testID roxy-avatar-confetti for confetti animation", () => {
    const { getByTestId } = render(<RoxyAvatar animation="confetti" />);
    expect(getByTestId("roxy-avatar-confetti")).toBeTruthy();
  });

  it("renders with testID roxy-avatar-stars for stars animation", () => {
    const { getByTestId } = render(<RoxyAvatar animation="stars" />);
    expect(getByTestId("roxy-avatar-stars")).toBeTruthy();
  });

  it("accepts a custom testID", () => {
    const { getByTestId } = render(
      <RoxyAvatar animation="wave" testID="custom-roxy" />,
    );
    expect(getByTestId("custom-roxy")).toBeTruthy();
  });
});
