/**
 * MoodCard component tests
 */
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

import MoodCard from "../MoodCard";

describe("MoodCard", () => {
  it("renders label and emoji", () => {
    render(
      <MoodCard
        id="cozy_calm"
        label="Cozy & Calm"
        emoji="🍵"
        enabled
        onPress={jest.fn()}
        testID="mood-card-cozy"
      />,
    );
    expect(screen.getByText("Cozy & Calm")).toBeTruthy();
    expect(screen.getByText("🍵")).toBeTruthy();
  });

  it("is hidden when enabled=false", () => {
    render(
      <MoodCard
        id="giggles"
        label="Giggles"
        emoji="😄"
        enabled={false}
        onPress={jest.fn()}
        testID="mood-card-giggles"
      />,
    );
    expect(screen.queryByTestId("mood-card-giggles")).toBeNull();
  });

  it("calls onPress when tapped", () => {
    const onPress = jest.fn();
    render(
      <MoodCard
        id="magical_dreams"
        label="Magical Dreams"
        emoji="🌟"
        enabled
        onPress={onPress}
        testID="mood-card-magical"
      />,
    );
    fireEvent.press(screen.getByTestId("mood-card-magical"));
    expect(onPress).toHaveBeenCalledWith("magical_dreams");
  });
});
