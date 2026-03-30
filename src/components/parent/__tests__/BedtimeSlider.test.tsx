import { render } from "@testing-library/react-native";

jest.mock("@react-native-community/slider", () => {
  const React = require("react");
  const { View } = require("react-native");
  return {
    __esModule: true,
    default: function MockSlider({ testID }: { testID?: string }) {
      return React.createElement(View, { testID });
    },
  };
});

import BedtimeSlider, {
  formatBedtime,
  BEDTIME_MIN,
  BEDTIME_MAX,
  BEDTIME_STEP,
} from "../BedtimeSlider";

describe("formatBedtime", () => {
  it("formats 1080 as 6:00 PM", () => {
    expect(formatBedtime(1080)).toBe("6:00 PM");
  });
  it("formats 1200 as 8:00 PM", () => {
    expect(formatBedtime(1200)).toBe("8:00 PM");
  });
  it("formats 1170 as 7:30 PM", () => {
    expect(formatBedtime(1170)).toBe("7:30 PM");
  });
  it("formats 1320 as 10:00 PM", () => {
    expect(formatBedtime(1320)).toBe("10:00 PM");
  });
});

describe("BedtimeSlider constants", () => {
  it("BEDTIME_MIN is 1080 (6pm)", () => {
    expect(BEDTIME_MIN).toBe(1080);
  });
  it("BEDTIME_MAX is 1320 (10pm)", () => {
    expect(BEDTIME_MAX).toBe(1320);
  });
  it("BEDTIME_STEP is 30", () => {
    expect(BEDTIME_STEP).toBe(30);
  });
});

describe("BedtimeSlider component", () => {
  it("renders container and time label", () => {
    const { getByTestId } = render(
      <BedtimeSlider value={1200} onSlidingComplete={jest.fn()} />,
    );
    expect(getByTestId("bedtime-slider-container")).toBeTruthy();
    expect(getByTestId("bedtime-time-label")).toBeTruthy();
  });

  it("displays the formatted time from value", () => {
    const { getByText } = render(
      <BedtimeSlider value={1170} onSlidingComplete={jest.fn()} />,
    );
    expect(getByText("7:30 PM")).toBeTruthy();
  });

  it("clamps values below BEDTIME_MIN to 6:00 PM", () => {
    const { getAllByText } = render(
      <BedtimeSlider value={900} onSlidingComplete={jest.fn()} />,
    );
    // Both time label and range label show "6:00 PM" when clamped
    expect(getAllByText("6:00 PM").length).toBeGreaterThanOrEqual(2);
  });

  it("clamps values above BEDTIME_MAX to 10:00 PM", () => {
    const { getAllByText } = render(
      <BedtimeSlider value={1500} onSlidingComplete={jest.fn()} />,
    );
    // Both time label and range label show "10:00 PM" when clamped
    expect(getAllByText("10:00 PM").length).toBeGreaterThanOrEqual(2);
  });

  it("shows range labels 6:00 PM and 10:00 PM", () => {
    const { getAllByText } = render(
      <BedtimeSlider value={1200} onSlidingComplete={jest.fn()} />,
    );
    // "6:00 PM" appears as time label (if value=1080) or as range label
    // We check range labels specifically by checking there are two range-specific texts
    expect(getAllByText("6:00 PM").length).toBeGreaterThanOrEqual(1);
    expect(getAllByText("10:00 PM").length).toBeGreaterThanOrEqual(1);
  });

  it("renders the slider testID", () => {
    const { getByTestId } = render(
      <BedtimeSlider value={1200} onSlidingComplete={jest.fn()} />,
    );
    expect(getByTestId("bedtime-slider")).toBeTruthy();
  });

  it("time label has correct accessibilityLabel", () => {
    const { getByLabelText } = render(
      <BedtimeSlider value={1200} onSlidingComplete={jest.fn()} />,
    );
    expect(getByLabelText("Bedtime set to 8:00 PM")).toBeTruthy();
  });
});
