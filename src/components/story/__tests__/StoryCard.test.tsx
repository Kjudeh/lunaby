/**
 * StoryCard component tests
 */

jest.mock("expo-image", () => ({
  Image: "Image",
}));

jest.mock("expo-haptics", () => ({
  impactAsync: jest.fn().mockResolvedValue(undefined),
  ImpactFeedbackStyle: { Medium: "Medium" },
}));

jest.mock("@/services/download/DownloadService", () => ({
  downloadStory: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("@/stores/libraryStore", () => ({
  useLibraryStore: jest.fn((selector: (s: unknown) => unknown) =>
    selector({
      state: { downloadStates: {}, downloadProgress: {} },
    }),
  ),
}));

import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

import StoryCard from "../StoryCard";

const STORY = {
  id: "s1",
  title: "The Sleepy Fox",
  durationSeconds: 480,
  mood: "cozy_calm" as const,
  ageBand: "explorer" as const,
  audioUrl: "",
  coverUrl: "https://example.com/fox.webp",
  colorThemeKey: "cozy-calm",
};

describe("StoryCard", () => {
  it("renders title", () => {
    render(<StoryCard story={STORY} onPress={jest.fn()} />);
    expect(screen.getByText("The Sleepy Fox")).toBeTruthy();
  });

  it("renders duration in minutes", () => {
    render(<StoryCard story={STORY} onPress={jest.fn()} />);
    expect(screen.getByText("8 min")).toBeTruthy();
  });

  it("renders age-band pill", () => {
    render(<StoryCard story={STORY} onPress={jest.fn()} />);
    expect(screen.getByText("Explorer")).toBeTruthy();
  });

  it("calls onPress with story id", () => {
    const onPress = jest.fn();
    render(<StoryCard story={STORY} onPress={onPress} />);
    fireEvent.press(screen.getByTestId("story-card-s1"));
    expect(onPress).toHaveBeenCalledWith("s1");
  });
});
