import { render, fireEvent } from "@testing-library/react-native";

import ChildCard from "../ChildCard";
import type { ChildDashboardItem } from "@/stores/parentStore";

jest.mock("@/../assets/images/avatars/fox.png", () => "fox-image");
jest.mock("@/../assets/images/avatars/koala.png", () => "koala-image");
jest.mock("@/../assets/images/avatars/lion.png", () => "lion-image");
jest.mock("@/../assets/images/avatars/bunny.png", () => "bunny-image");
jest.mock("@/../assets/images/avatars/owl.png", () => "owl-image");
jest.mock("@/../assets/images/avatars/dolphin.png", () => "dolphin-image");
jest.mock("@/../assets/images/avatars/bear.png", () => "bear-image");
jest.mock("@/../assets/images/avatars/unicorn.png", () => "unicorn-image");

const makeChild = (overrides: Partial<ChildDashboardItem> = {}): ChildDashboardItem => ({
  id: "child-1",
  name: "Emma",
  avatarAnimal: "fox",
  currentStreak: 3,
  tonightStatus: "completed",
  lastStory: { title: "The Brave Little Fox", listenedAt: "2026-03-19T20:00:00Z" },
  weeklyConsistency: [true, true, false, true, false, false, false],
  ...overrides,
});

describe("ChildCard", () => {
  it("renders child name", () => {
    const { getByTestId } = render(
      <ChildCard child={makeChild()} onPress={jest.fn()} />,
    );
    expect(getByTestId("child-name-child-1")).toBeTruthy();
  });

  it("renders avatar image", () => {
    const { getByTestId } = render(
      <ChildCard child={makeChild()} onPress={jest.fn()} />,
    );
    expect(getByTestId("child-avatar-child-1")).toBeTruthy();
  });

  it("renders tonight status pill — completed", () => {
    const { getByTestId } = render(
      <ChildCard child={makeChild({ tonightStatus: "completed" })} onPress={jest.fn()} />,
    );
    expect(getByTestId("tonight-status-child-1")).toBeTruthy();
  });

  it("renders tonight status pill — not_started", () => {
    const { getByTestId } = render(
      <ChildCard
        child={makeChild({ tonightStatus: "not_started" })}
        onPress={jest.fn()}
      />,
    );
    expect(getByTestId("tonight-status-child-1")).toBeTruthy();
  });

  it("renders tonight status pill — in_progress", () => {
    const { getByTestId } = render(
      <ChildCard
        child={makeChild({ tonightStatus: "in_progress" })}
        onPress={jest.fn()}
      />,
    );
    expect(getByTestId("tonight-status-child-1")).toBeTruthy();
  });

  it("renders weekly consistency bar", () => {
    const { getByTestId } = render(
      <ChildCard child={makeChild()} onPress={jest.fn()} />,
    );
    expect(getByTestId("streak-widget-child-1")).toBeTruthy();
  });

  it("renders streak badge when streak > 0", () => {
    const { getByTestId } = render(
      <ChildCard child={makeChild({ currentStreak: 5 })} onPress={jest.fn()} />,
    );
    expect(getByTestId("child-streak-child-1")).toBeTruthy();
  });

  it("does not render streak badge when streak is 0", () => {
    const { queryByTestId } = render(
      <ChildCard child={makeChild({ currentStreak: 0 })} onPress={jest.fn()} />,
    );
    expect(queryByTestId("child-streak-child-1")).toBeNull();
  });

  it("renders last story title", () => {
    const { getByTestId } = render(
      <ChildCard child={makeChild()} onPress={jest.fn()} />,
    );
    expect(getByTestId("last-story-child-1")).toBeTruthy();
  });

  it("calls onPress when tapped", () => {
    const onPress = jest.fn();
    const { getByTestId } = render(
      <ChildCard child={makeChild()} onPress={onPress} />,
    );
    fireEvent.press(getByTestId("child-card-child-1"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
