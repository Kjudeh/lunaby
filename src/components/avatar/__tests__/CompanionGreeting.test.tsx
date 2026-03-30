import { render } from "@testing-library/react-native";

jest.mock("lottie-react-native", () => {
  const React = require("react");
  const { View } = require("react-native");
  return {
    __esModule: true,
    default: React.forwardRef(function MockLottie(
      { testID }: { testID?: string },
      _ref: unknown,
    ) {
      return React.createElement(View, { testID });
    }),
  };
});

import CompanionGreeting from "../CompanionGreeting";
import type { GreetingResult } from "@/services/companion/CompanionGreetingService";

const lastStoryGreeting: GreetingResult = {
  scenario: "last_story",
  storyTitle: "The Fox and the Moon",
  text: "Good evening, Emma! I've been thinking about The Fox and the Moon since last night...",
};

const missedNightGreeting: GreetingResult = {
  scenario: "missed_night",
  text: "I missed you, Emma! Ready for tonight's adventure?",
};

const firstOpenGreeting: GreetingResult = {
  scenario: "first_open",
  text: "Hello, Emma! I'm so happy you're here. Let's begin!",
};

describe("CompanionGreeting", () => {
  it("renders container testID", () => {
    const { getByTestId } = render(
      <CompanionGreeting greeting={firstOpenGreeting} />,
    );
    expect(getByTestId("companion-greeting")).toBeTruthy();
  });

  it("renders the Roxy avatar", () => {
    const { getByTestId } = render(
      <CompanionGreeting greeting={firstOpenGreeting} />,
    );
    expect(getByTestId("companion-roxy-avatar")).toBeTruthy();
  });

  it("shows skeleton while loading (greeting = null)", () => {
    const { getByTestId, queryByTestId } = render(
      <CompanionGreeting greeting={null} />,
    );
    expect(getByTestId("greeting-skeleton")).toBeTruthy();
    expect(queryByTestId("greeting-text")).toBeNull();
  });

  it("shows greeting text for last_story scenario", () => {
    const { getByTestId, getByText } = render(
      <CompanionGreeting greeting={lastStoryGreeting} />,
    );
    expect(getByTestId("greeting-text")).toBeTruthy();
    expect(getByText(lastStoryGreeting.text)).toBeTruthy();
  });

  it("shows greeting text for missed_night scenario", () => {
    const { getByText } = render(
      <CompanionGreeting greeting={missedNightGreeting} />,
    );
    expect(getByText(missedNightGreeting.text)).toBeTruthy();
  });

  it("shows greeting text for first_open scenario", () => {
    const { getByText } = render(
      <CompanionGreeting greeting={firstOpenGreeting} />,
    );
    expect(getByText(firstOpenGreeting.text)).toBeTruthy();
  });

  it("shows fallback text when greeting is undefined", () => {
    const { getByTestId } = render(
      <CompanionGreeting greeting={undefined} />,
    );
    expect(getByTestId("greeting-text")).toBeTruthy();
  });

  it("accepts custom testID", () => {
    const { getByTestId } = render(
      <CompanionGreeting greeting={firstOpenGreeting} testID="my-greeting" />,
    );
    expect(getByTestId("my-greeting")).toBeTruthy();
  });
});
