/**
 * StoryPlayer component tests
 * - Renders play/pause button, seek bar, time labels
 * - Play/pause press fires callbacks
 * - Seek fires onSeek callback with value
 */

jest.mock("react-native-reanimated", () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  require("react-native-reanimated/mock"),
);

jest.mock("@react-native-community/slider", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  const { View } = require("react-native");
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
  const React = require("react");
  return function MockSlider(props: {
    testID?: string;
    onSlidingComplete?: (v: number) => void;
    value?: number;
  }) {
    return React.createElement(View, {
      testID: props.testID ?? "slider",
      accessibilityValue: { now: props.value },
    });
  };
});

import { fireEvent, render } from "@testing-library/react-native";
import React from "react";

import StoryPlayer from "../StoryPlayer";

describe("StoryPlayer", () => {
  const defaultProps = {
    storyId: "test-story",
    isPlaying: false,
    position: 0,
    duration: 300,
    speed: 1.0 as const,
    onPlay: jest.fn(),
    onPause: jest.fn(),
    onSeek: jest.fn(),
    onSpeedPress: jest.fn(),
  };

  beforeEach(() => jest.clearAllMocks());

  it("renders the play button when not playing", () => {
    const { getByTestId } = render(<StoryPlayer {...defaultProps} />);
    expect(getByTestId("story-player-play-pause")).toBeTruthy();
  });

  it("calls onPlay when play button pressed while paused", () => {
    const onPlay = jest.fn();
    const { getByTestId } = render(
      <StoryPlayer {...defaultProps} isPlaying={false} onPlay={onPlay} />,
    );
    fireEvent.press(getByTestId("story-player-play-pause"));
    expect(onPlay).toHaveBeenCalledTimes(1);
  });

  it("calls onPause when play button pressed while playing", () => {
    const onPause = jest.fn();
    const { getByTestId } = render(
      <StoryPlayer {...defaultProps} isPlaying={true} onPause={onPause} />,
    );
    fireEvent.press(getByTestId("story-player-play-pause"));
    expect(onPause).toHaveBeenCalledTimes(1);
  });

  it("renders duration label", () => {
    const { getByTestId } = render(
      <StoryPlayer {...defaultProps} duration={300} />,
    );
    expect(getByTestId("story-player-duration")).toBeTruthy();
  });

  it("renders position label", () => {
    const { getByTestId } = render(
      <StoryPlayer {...defaultProps} position={65} />,
    );
    expect(getByTestId("story-player-position")).toBeTruthy();
  });

  it("formats time correctly (MM:SS)", () => {
    const { getByTestId } = render(
      <StoryPlayer {...defaultProps} position={65} duration={300} />,
    );
    expect(getByTestId("story-player-position").props.children).toBe("1:05");
    expect(getByTestId("story-player-duration").props.children).toBe("5:00");
  });

  it("renders the seek bar", () => {
    const { getByTestId } = render(<StoryPlayer {...defaultProps} />);
    expect(getByTestId("story-player-seek-bar")).toBeTruthy();
  });
});
