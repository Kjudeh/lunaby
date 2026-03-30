import { render, fireEvent, act } from "@testing-library/react-native";

import HandoffTransition from "../HandoffTransition";

describe("HandoffTransition", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it("renders the message", () => {
    const { getByTestId, getByText } = render(
      <HandoffTransition
        message="Now it's Lily's turn!"
        onDismiss={jest.fn()}
      />,
    );
    expect(getByTestId("handoff-card")).toBeTruthy();
    expect(getByText("Now it's Lily's turn!")).toBeTruthy();
  });

  it("calls onDismiss after 2000ms", () => {
    const onDismiss = jest.fn();
    render(
      <HandoffTransition
        message="Now it's Sam's turn!"
        onDismiss={onDismiss}
      />,
    );
    expect(onDismiss).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("calls onDismiss immediately when tapped", () => {
    const onDismiss = jest.fn();
    const { getByTestId } = render(
      <HandoffTransition
        message="Now it's Sam's turn!"
        onDismiss={onDismiss}
      />,
    );
    fireEvent.press(getByTestId("handoff-overlay"));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("renders testID handoff-message", () => {
    const { getByTestId } = render(
      <HandoffTransition
        message="Now it's Noah's turn!"
        onDismiss={jest.fn()}
      />,
    );
    expect(getByTestId("handoff-message")).toBeTruthy();
  });

  it("does not auto-dismiss before 2000ms", () => {
    const onDismiss = jest.fn();
    render(
      <HandoffTransition
        message="Now it's Emma's turn!"
        onDismiss={onDismiss}
      />,
    );
    act(() => {
      jest.advanceTimersByTime(1999);
    });
    expect(onDismiss).not.toHaveBeenCalled();
  });
});
