/**
 * VocabSpotlightCard — render and interaction tests (Story 9.4)
 */
import React from "react";
import { render, fireEvent, act } from "@testing-library/react-native";

jest.mock("expo-image", () => {
  const { View } = require("react-native");
  return { Image: ({ testID }: { testID?: string }) => <View testID={testID} /> };
});

import VocabSpotlightCard from "../VocabSpotlightCard";
import type { VocabEntry } from "@/types/story";

jest.useFakeTimers();

const ENTRY: VocabEntry = {
  word: "bosque",
  language: "es",
  translation: "forest",
  illustrationUrl: "https://cdn/bosque.webp",
  triggerMs: 1000,
};

describe("VocabSpotlightCard — render", () => {
  it("renders the card container", () => {
    const { getByTestId } = render(
      <VocabSpotlightCard entry={ENTRY} onDismiss={jest.fn()} />,
    );
    expect(getByTestId("vocab-spotlight-card")).toBeTruthy();
  });

  it("shows the word in the story language", () => {
    const { getByTestId } = render(
      <VocabSpotlightCard entry={ENTRY} onDismiss={jest.fn()} />,
    );
    expect(getByTestId("vocab-card-word").props.children).toBe("bosque");
  });

  it("shows the translation", () => {
    const { getByTestId } = render(
      <VocabSpotlightCard entry={ENTRY} onDismiss={jest.fn()} />,
    );
    expect(getByTestId("vocab-card-translation").props.children).toBe("forest");
  });

  it("renders the illustration", () => {
    const { getByTestId } = render(
      <VocabSpotlightCard entry={ENTRY} onDismiss={jest.fn()} />,
    );
    expect(getByTestId("vocab-card-illustration")).toBeTruthy();
  });

  it("renders the dismiss button", () => {
    const { getByTestId } = render(
      <VocabSpotlightCard entry={ENTRY} onDismiss={jest.fn()} />,
    );
    expect(getByTestId("vocab-card-dismiss")).toBeTruthy();
  });
});

describe("VocabSpotlightCard — interaction", () => {
  it("calls onDismiss when dismiss button is pressed", () => {
    const onDismiss = jest.fn();
    const { getByTestId } = render(
      <VocabSpotlightCard entry={ENTRY} onDismiss={onDismiss} />,
    );
    fireEvent.press(getByTestId("vocab-card-dismiss"));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("calls onDismiss when backdrop is pressed", () => {
    const onDismiss = jest.fn();
    const { getByTestId } = render(
      <VocabSpotlightCard entry={ENTRY} onDismiss={onDismiss} />,
    );
    fireEvent.press(getByTestId("vocab-spotlight-card-backdrop"));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("auto-dismisses after 4000ms", () => {
    const onDismiss = jest.fn();
    render(<VocabSpotlightCard entry={ENTRY} onDismiss={onDismiss} />);
    act(() => {
      jest.advanceTimersByTime(4000);
    });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("does NOT auto-dismiss before 4000ms", () => {
    const onDismiss = jest.fn();
    render(<VocabSpotlightCard entry={ENTRY} onDismiss={onDismiss} />);
    act(() => {
      jest.advanceTimersByTime(3999);
    });
    expect(onDismiss).not.toHaveBeenCalled();
  });
});
