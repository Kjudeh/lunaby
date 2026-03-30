/**
 * WordHighlight component tests
 */

jest.mock("react-native-reanimated", () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("react-native-reanimated/mock"),
);

import { render } from "@testing-library/react-native";
import React from "react";

import WordHighlight from "../WordHighlight";

const WORDS = ["Once", "upon", "a", "time"];

describe("WordHighlight component", () => {
  it("renders all words", () => {
    const { getByText } = render(
      <WordHighlight words={WORDS} activeIndex={0} />,
    );
    WORDS.forEach((w) => expect(getByText(w)).toBeTruthy());
  });

  it("active word has highlighted testID", () => {
    const { getByTestId } = render(
      <WordHighlight words={WORDS} activeIndex={1} />,
    );
    expect(getByTestId("word-active-1")).toBeTruthy();
  });

  it("non-active words have normal testID", () => {
    const { getByTestId } = render(
      <WordHighlight words={WORDS} activeIndex={1} />,
    );
    expect(getByTestId("word-normal-0")).toBeTruthy();
    expect(getByTestId("word-normal-2")).toBeTruthy();
    expect(getByTestId("word-normal-3")).toBeTruthy();
  });

  it("all words have normal testID when activeIndex is -1", () => {
    const { getByTestId } = render(
      <WordHighlight words={WORDS} activeIndex={-1} />,
    );
    WORDS.forEach((_, i) => {
      expect(getByTestId(`word-normal-${i}`)).toBeTruthy();
    });
  });
});
