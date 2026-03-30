/**
 * TonightStoryCard component tests
 */

jest.mock("expo-image", () => ({
  Image: "Image",
}));

import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

import TonightStoryCard from "../TonightStoryCard";

const STORY = {
  id: "s1",
  title: "The Sleepy Fox",
  durationSeconds: 600,
  mood: "cozy_calm" as const,
  ageBand: "explorer" as const,
  audioUrl: "",
  coverUrl: "https://example.com/fox.webp",
  colorThemeKey: "cozy-calm",
};

describe("TonightStoryCard", () => {
  it("renders story title", () => {
    render(<TonightStoryCard story={STORY} onPlay={jest.fn()} />);
    expect(screen.getByText("The Sleepy Fox")).toBeTruthy();
  });

  it("renders mood label", () => {
    render(<TonightStoryCard story={STORY} onPlay={jest.fn()} />);
    expect(screen.getByText(/Cozy & Calm/)).toBeTruthy();
  });

  it("renders duration in minutes", () => {
    render(<TonightStoryCard story={STORY} onPlay={jest.fn()} />);
    expect(screen.getByText("10 min")).toBeTruthy();
  });

  it("calls onPlay when Play button pressed", () => {
    const onPlay = jest.fn();
    render(<TonightStoryCard story={STORY} onPlay={onPlay} />);
    fireEvent.press(screen.getByTestId("tonight-play-button"));
    expect(onPlay).toHaveBeenCalledWith("s1");
  });
});
