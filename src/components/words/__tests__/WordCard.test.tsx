/**
 * WordCard — snapshot / render tests (Story 9.5)
 */
import React from "react";
import { render } from "@testing-library/react-native";

jest.mock("expo-image", () => {
  const { View } = require("react-native");
  return { Image: ({ testID }: { testID?: string }) => <View testID={testID} /> };
});

import WordCard from "../WordCard";
import type { WordCollectionEntry } from "@/services/WordCollectionService";

const ENTRY: WordCollectionEntry = {
  id: "abc123",
  childId: "child1",
  storyId: "story-moon",
  word: "bosque",
  language: "es",
  translation: "forest",
  illustrationUrl: "https://cdn/bosque.webp",
  collectedAt: "2026-03-19T10:00:00Z",
};

describe("WordCard", () => {
  it("renders the card container", () => {
    const { getByTestId } = render(<WordCard entry={ENTRY} />);
    expect(getByTestId("word-card")).toBeTruthy();
  });

  it("displays the word in the story language", () => {
    const { getByTestId } = render(<WordCard entry={ENTRY} />);
    expect(getByTestId("word-card-word").props.children).toBe("bosque");
  });

  it("displays the translation", () => {
    const { getByTestId } = render(<WordCard entry={ENTRY} />);
    expect(getByTestId("word-card-translation").props.children).toBe("forest");
  });

  it("renders the illustration image", () => {
    const { getByTestId } = render(<WordCard entry={ENTRY} />);
    expect(getByTestId("word-card-illustration")).toBeTruthy();
  });

  it("renders story source caption", () => {
    const { getByTestId } = render(<WordCard entry={ENTRY} />);
    expect(
      getByTestId("word-card-source").props.children,
    ).toContain("story-moon");
  });

  it("accepts custom testID", () => {
    const { getByTestId } = render(
      <WordCard entry={ENTRY} testID="my-word-card" />,
    );
    expect(getByTestId("my-word-card")).toBeTruthy();
  });
});
