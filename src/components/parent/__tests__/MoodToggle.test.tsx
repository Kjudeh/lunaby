import { render, fireEvent } from "@testing-library/react-native";

import MoodToggle from "../MoodToggle";

describe("MoodToggle", () => {
  it("renders mood label and emoji", () => {
    const { getByTestId, getByText } = render(
      <MoodToggle
        mood="cozy_calm"
        enabled={true}
        onToggle={jest.fn()}
        isUpdating={false}
      />,
    );
    expect(getByTestId("mood-toggle-cozy_calm")).toBeTruthy();
    expect(getByText("Cozy & Calm")).toBeTruthy();
  });

  it("renders switch when not updating", () => {
    const { getByTestId, queryByTestId } = render(
      <MoodToggle
        mood="cozy_calm"
        enabled={true}
        onToggle={jest.fn()}
        isUpdating={false}
      />,
    );
    expect(getByTestId("mood-switch-cozy_calm")).toBeTruthy();
    expect(queryByTestId("mood-toggle-spinner-cozy_calm")).toBeNull();
  });

  it("renders spinner and hides switch when isUpdating is true", () => {
    const { getByTestId, queryByTestId } = render(
      <MoodToggle
        mood="cozy_calm"
        enabled={true}
        onToggle={jest.fn()}
        isUpdating={true}
      />,
    );
    expect(getByTestId("mood-toggle-spinner-cozy_calm")).toBeTruthy();
    expect(queryByTestId("mood-switch-cozy_calm")).toBeNull();
  });

  it("calls onToggle with mood and new value when switch changes", () => {
    const onToggle = jest.fn();
    const { getByTestId } = render(
      <MoodToggle
        mood="giggles"
        enabled={true}
        onToggle={onToggle}
        isUpdating={false}
      />,
    );
    fireEvent(getByTestId("mood-switch-giggles"), "valueChange", false);
    expect(onToggle).toHaveBeenCalledWith("giggles", false);
  });

  it("renders all 6 mood variants without errors", () => {
    const moods = [
      "cozy_calm",
      "magical_dreams",
      "giggles",
      "nature_animals",
      "brave_kind",
      "dreamy_sleepy",
    ] as const;
    for (const mood of moods) {
      const { getByTestId } = render(
        <MoodToggle
          mood={mood}
          enabled={true}
          onToggle={jest.fn()}
          isUpdating={false}
        />,
      );
      expect(getByTestId(`mood-toggle-${mood}`)).toBeTruthy();
    }
  });
});
