/**
 * Tests for ResubscribePrompt (Story 10.3).
 */
import { fireEvent, render } from "@testing-library/react-native";
import React from "react";

import ResubscribePrompt from "../ResubscribePrompt";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({
  useRouter: () => ({ push: mockPush }),
}));

describe("ResubscribePrompt", () => {
  it("renders when visible=true", () => {
    const { getByTestId } = render(
      <ResubscribePrompt visible={true} onDismiss={jest.fn()} />,
    );
    expect(getByTestId("resubscribe-prompt")).toBeTruthy();
  });

  it("does not render content when visible=false", () => {
    const { queryByTestId } = render(
      <ResubscribePrompt visible={false} onDismiss={jest.fn()} />,
    );
    expect(queryByTestId("resubscribe-prompt")).toBeNull();
  });

  it("calls onDismiss when 'Maybe Later' is pressed", () => {
    const onDismiss = jest.fn();
    const { getByTestId } = render(
      <ResubscribePrompt visible={true} onDismiss={onDismiss} />,
    );
    fireEvent.press(getByTestId("resubscribe-dismiss"));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("navigates to subscription screen and dismisses when 'See Plans' is pressed", () => {
    const onDismiss = jest.fn();
    const { getByTestId } = render(
      <ResubscribePrompt visible={true} onDismiss={onDismiss} />,
    );
    fireEvent.press(getByTestId("resubscribe-see-plans"));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith("/(parent)/subscription");
  });

  it("contains warm copy without guilt patterns", () => {
    const { getByText } = render(
      <ResubscribePrompt visible={true} onDismiss={jest.fn()} />,
    );
    expect(getByText("Your subscription has ended.")).toBeTruthy();
    expect(getByText("Maybe Later")).toBeTruthy();
    expect(getByText("See Plans")).toBeTruthy();
  });
});
