import { render } from "@testing-library/react-native";

import StreakDisplay from "../StreakDisplay";

describe("StreakDisplay", () => {
  it("renders nothing when currentStreak is 0", () => {
    const { queryByTestId } = render(
      <StreakDisplay currentStreak={0} bestStreak={0} />,
    );
    expect(queryByTestId("streak-display")).toBeNull();
  });

  it("renders the container when currentStreak > 0", () => {
    const { getByTestId } = render(
      <StreakDisplay currentStreak={5} bestStreak={10} />,
    );
    expect(getByTestId("streak-display")).toBeTruthy();
  });

  it("displays the correct streak count", () => {
    const { getByTestId } = render(
      <StreakDisplay currentStreak={5} bestStreak={5} />,
    );
    expect(getByTestId("streak-count").props.children).toBe(5);
  });

  it("shows 'night in a row' label for streak of 1", () => {
    const { getByText } = render(
      <StreakDisplay currentStreak={1} bestStreak={1} />,
    );
    expect(getByText("night in a row")).toBeTruthy();
  });

  it("shows 'nights in a row' label for streak > 1", () => {
    const { getByText } = render(
      <StreakDisplay currentStreak={5} bestStreak={5} />,
    );
    expect(getByText("nights in a row")).toBeTruthy();
  });

  it("shows best streak", () => {
    const { getByTestId } = render(
      <StreakDisplay currentStreak={5} bestStreak={12} />,
    );
    expect(getByTestId("streak-best")).toBeTruthy();
    expect(getByTestId("streak-best").props.children).toEqual(["Best: ", 12]);
  });

  it("does not show best streak section when bestStreak is 0", () => {
    const { queryByTestId } = render(
      <StreakDisplay currentStreak={1} bestStreak={0} />,
    );
    expect(queryByTestId("streak-best")).toBeNull();
  });

  it("renders correctly for streak of 30", () => {
    const { getByTestId, getByText } = render(
      <StreakDisplay currentStreak={30} bestStreak={30} />,
    );
    expect(getByTestId("streak-count").props.children).toBe(30);
    expect(getByText("nights in a row")).toBeTruthy();
  });

  it("accepts custom testID", () => {
    const { getByTestId } = render(
      <StreakDisplay currentStreak={3} bestStreak={5} testID="my-streak" />,
    );
    expect(getByTestId("my-streak")).toBeTruthy();
  });
});
