/**
 * ProfileSwitcher tests
 * - All profiles render as cards
 * - onSwitch fires with correct profile ID on tap
 * - onDismiss fires when "Done" is tapped
 * - Tapping active profile calls onDismiss, not onSwitch
 */

jest.mock("react-native-reanimated", () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("react-native-reanimated/mock"),
);

// Mock avatar images
jest.mock("@/../assets/images/avatars/fox.png", () => "fox-image", {
  virtual: true,
});
jest.mock("@/../assets/images/avatars/koala.png", () => "koala-image", {
  virtual: true,
});
jest.mock("@/../assets/images/avatars/bunny.png", () => "bunny-image", {
  virtual: true,
});

import { fireEvent, render } from "@testing-library/react-native";
import React from "react";

import type { ChildProfile } from "@/types/profile";

import ProfileSwitcher from "./ProfileSwitcher";

const makeProfile = (
  id: string,
  name: string,
  animal: "fox" | "koala" | "bunny",
): ChildProfile => ({
  id,
  parentId: "parent-1",
  name,
  companionName: "Roxy",
  avatarAnimal: animal,
  avatarKey: animal,
  ageBand: "explorer",
  language: "en",
  bedtime: "20:00",
  syncPending: false,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
});

const PROFILES = [
  makeProfile("p1", "Luna", "fox"),
  makeProfile("p2", "Max", "koala"),
  makeProfile("p3", "Lily", "bunny"),
];

describe("ProfileSwitcher", () => {
  it("renders a card for each profile", () => {
    const { getByTestId } = render(
      <ProfileSwitcher
        profiles={PROFILES}
        activeProfileId="p1"
        onSwitch={jest.fn()}
        onDismiss={jest.fn()}
      />,
    );

    expect(getByTestId("profile-card-p1")).toBeTruthy();
    expect(getByTestId("profile-card-p2")).toBeTruthy();
    expect(getByTestId("profile-card-p3")).toBeTruthy();
  });

  it("calls onSwitch with the correct profile ID when a non-active card is tapped", () => {
    const onSwitch = jest.fn();
    const { getByTestId } = render(
      <ProfileSwitcher
        profiles={PROFILES}
        activeProfileId="p1"
        onSwitch={onSwitch}
        onDismiss={jest.fn()}
      />,
    );

    fireEvent.press(getByTestId("profile-card-p2"));
    expect(onSwitch).toHaveBeenCalledWith("p2");
  });

  it("calls onDismiss when the Done button is tapped", () => {
    const onDismiss = jest.fn();
    const { getByTestId } = render(
      <ProfileSwitcher
        profiles={PROFILES}
        activeProfileId="p1"
        onSwitch={jest.fn()}
        onDismiss={onDismiss}
      />,
    );

    fireEvent.press(getByTestId("profile-switcher-dismiss"));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("calls onDismiss (not onSwitch) when the active profile card is tapped", () => {
    const onSwitch = jest.fn();
    const onDismiss = jest.fn();
    const { getByTestId } = render(
      <ProfileSwitcher
        profiles={PROFILES}
        activeProfileId="p1"
        onSwitch={onSwitch}
        onDismiss={onDismiss}
      />,
    );

    fireEvent.press(getByTestId("profile-card-p1"));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onSwitch).not.toHaveBeenCalled();
  });
});
