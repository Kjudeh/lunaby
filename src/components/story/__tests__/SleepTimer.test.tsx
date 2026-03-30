/**
 * SleepTimerButton component tests
 */

jest.mock("react-native-reanimated", () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("react-native-reanimated/mock"),
);

jest.mock("@/services/audio/SleepTimer", () => ({
  start: jest.fn(),
  cancel: jest.fn(),
  isActive: jest.fn().mockReturnValue(false),
  getRemaining: jest.fn().mockReturnValue(null),
}));

import { fireEvent, render } from "@testing-library/react-native";
import React from "react";

import { useAudioStore } from "@/stores/audioStore";

import SleepTimerButton from "../SleepTimerButton";

beforeEach(() => {
  jest.clearAllMocks();
  useAudioStore.getState().reset();
});

describe("SleepTimerButton", () => {
  it("renders moon icon when timer is inactive", () => {
    const { getByTestId } = render(<SleepTimerButton />);
    expect(getByTestId("sleep-timer-button")).toBeTruthy();
  });

  it("shows option sheet when moon icon tapped and timer is inactive", () => {
    const { getByTestId } = render(<SleepTimerButton />);
    fireEvent.press(getByTestId("sleep-timer-button"));
    expect(getByTestId("sleep-timer-options")).toBeTruthy();
  });

  it("shows countdown badge when sleepTimerOption is set in store", () => {
    useAudioStore.getState().setSleepTimerOption(5);
    useAudioStore.getState().setSleepTimerRemaining(240);
    const { getByTestId } = render(<SleepTimerButton />);
    expect(getByTestId("sleep-timer-remaining")).toBeTruthy();
  });

  it("shows cancel confirmation when timer is active and button tapped", () => {
    useAudioStore.getState().setSleepTimerOption(10);
    useAudioStore.getState().setSleepTimerRemaining(540);
    const { getByTestId } = render(<SleepTimerButton />);
    fireEvent.press(getByTestId("sleep-timer-button"));
    expect(getByTestId("sleep-timer-cancel-confirm")).toBeTruthy();
  });
});
