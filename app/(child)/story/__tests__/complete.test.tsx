/**
 * Story completion screen tests
 */

jest.mock("react-native-reanimated", () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  require("react-native-reanimated/mock"),
);

jest.mock("lottie-react-native", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  const { View } = require("react-native");
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  const React = require("react");
  return React.forwardRef(function MockLottie(
    props: { testID?: string; style?: object },
    _ref: unknown,
  ) {
    return React.createElement(View, { testID: props.testID });
  });
});

jest.mock("expo-router", () => ({
  useLocalSearchParams: jest.fn().mockReturnValue({
    storyId: "story-001",
    childId: "child-123",
    storyTitle: "The Sleepy Fox",
    childName: "Luna",
  }),
  Stack: {
    Screen: jest.fn().mockReturnValue(null),
  },
}));

jest.mock("expo-av", () => ({
  Audio: {
    Sound: {
      createAsync: jest.fn().mockResolvedValue({
        sound: {
          setVolumeAsync: jest.fn().mockResolvedValue(undefined),
          playAsync: jest.fn().mockResolvedValue(undefined),
          stopAsync: jest.fn().mockResolvedValue(undefined),
          unloadAsync: jest.fn().mockResolvedValue(undefined),
        },
      }),
    },
    setAudioModeAsync: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock("@/services/SleepEventService", () => ({
  record: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("@/services/NotificationService", () => ({
  sendLocalNotification: jest.fn().mockResolvedValue(undefined),
}));

import { render } from "@testing-library/react-native";
import React from "react";

import * as NotificationService from "@/services/NotificationService";
import * as SleepEventService from "@/services/SleepEventService";

import CompletionScreen from "../complete";

describe("CompletionScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("renders Roxy in sleep state", () => {
    const { getByTestId } = render(<CompletionScreen />);
    expect(getByTestId("roxy-avatar-sleep")).toBeTruthy();
  });

  it("renders goodnight message containing child name", () => {
    const { getByTestId } = render(<CompletionScreen />);
    const msg = getByTestId("goodnight-message");
    expect(msg.props.children).toMatch(/Luna/);
  });

  it("does not render a back navigation button", () => {
    const { queryByTestId } = render(<CompletionScreen />);
    expect(queryByTestId("back-button")).toBeNull();
  });

  it("calls SleepEventService.record on mount", async () => {
    render(<CompletionScreen />);
    await Promise.resolve();
    expect(SleepEventService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        childId: "child-123",
        storyId: "story-001",
        didComplete: true,
      }),
    );
  });

  it("calls NotificationService.sendLocalNotification on mount", async () => {
    render(<CompletionScreen />);
    await Promise.resolve();
    expect(NotificationService.sendLocalNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        title: expect.stringContaining("Luna"),
      }),
    );
  });

  it("does not auto-navigate away after 30s", () => {
    const { getByTestId } = render(<CompletionScreen />);
    jest.advanceTimersByTime(35_000);
    // Screen should still be present
    expect(getByTestId("completion-screen")).toBeTruthy();
  });
});
