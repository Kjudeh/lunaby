/**
 * BedtimePicker tests
 * - 9 time stops render (18:00–22:00)
 * - onChange fires with correct HH:MM string on slider change
 * - formatBedtime converts correctly
 */

jest.mock("@react-native-community/slider", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  const { View } = require("react-native");
  return function MockSlider(props: {
    testID?: string;
    onValueChange?: (v: number) => void;
    value?: number;
  }) {
    return (
      <View
        testID={props.testID}
        accessibilityValue={{ now: props.value }}
        // Expose onValueChange so tests can fire it
        onLayout={() => props.onValueChange?.(props.value ?? 0)}
      />
    );
  };
});

import { fireEvent, render } from "@testing-library/react-native";
import React from "react";

import BedtimePicker, { BEDTIME_STOPS, formatBedtime } from "./BedtimePicker";

describe("formatBedtime", () => {
  it("converts 18:00 to 6:00 PM", () => {
    expect(formatBedtime("18:00")).toBe("6:00 PM");
  });

  it("converts 19:30 to 7:30 PM", () => {
    expect(formatBedtime("19:30")).toBe("7:30 PM");
  });

  it("converts 22:00 to 10:00 PM", () => {
    expect(formatBedtime("22:00")).toBe("10:00 PM");
  });
});

describe("BedtimePicker", () => {
  it("renders 9 stop labels (18:00–22:00)", () => {
    const { getByTestId } = render(
      <BedtimePicker value={null} onChange={jest.fn()} />,
    );
    expect(BEDTIME_STOPS).toHaveLength(9);
    for (const stop of BEDTIME_STOPS) {
      expect(getByTestId(`bedtime-stop-${stop}`)).toBeTruthy();
    }
  });

  it("displays the passed value as formatted time", () => {
    const { getByTestId } = render(
      <BedtimePicker value="20:00" onChange={jest.fn()} />,
    );
    expect(getByTestId("bedtime-display")).toHaveTextContent("8:00 PM");
  });

  it("defaults to 7:30 PM when value is null", () => {
    const { getByTestId } = render(
      <BedtimePicker value={null} onChange={jest.fn()} />,
    );
    expect(getByTestId("bedtime-display")).toHaveTextContent("7:30 PM");
  });

  it("calls onChange with correct HH:MM stop when slider value changes", () => {
    const onChange = jest.fn();
    const { getByTestId } = render(
      <BedtimePicker value="19:30" onChange={onChange} />,
    );
    // Simulate slider moving to index 4 (20:00)
    fireEvent(getByTestId("bedtime-slider"), "valueChange", 4);
    expect(onChange).toHaveBeenCalledWith("20:00");
  });
});
