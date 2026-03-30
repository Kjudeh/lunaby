/**
 * CompanionBadge — unit tests
 */
import React from "react";
import { render } from "@testing-library/react-native";
import CompanionBadge from "../CompanionBadge";
import type { BadgeAward } from "@/services/progression/BadgeEvaluator";

function makeBadge(
  id: string,
  icon: string,
  badgeType: "dream" | "globe_trotter" = "dream",
): BadgeAward {
  return { badgeId: id as never, badgeName: id, icon, awardedAt: "2026-01-01", badgeType };
}

const BADGES: BadgeAward[] = [
  makeBadge("first_dream", "⭐"),
  makeBadge("dream_keeper", "🌙"),
  makeBadge("star_collector", "✨"),
];

describe("CompanionBadge", () => {
  it("returns null when badges is empty", () => {
    const { toJSON } = render(<CompanionBadge badges={[]} />);
    expect(toJSON()).toBeNull();
  });

  it("renders container with testID", () => {
    const { getByTestId } = render(<CompanionBadge badges={BADGES} />);
    expect(getByTestId("companion-badge")).toBeTruthy();
  });

  it("renders one charm per badge", () => {
    const { getByTestId } = render(<CompanionBadge badges={BADGES} />);
    BADGES.forEach((b) => {
      expect(getByTestId(`badge-charm-${b.badgeId}`)).toBeTruthy();
    });
  });

  it("shows at most 6 dream charms + 6 globe trotter charms (12 total)", () => {
    const dreamMany = Array.from({ length: 8 }, (_, i) =>
      makeBadge(`dream_${i}`, "🏅", "dream"),
    );
    const globeMany = Array.from({ length: 8 }, (_, i) =>
      makeBadge(`globe_${i}`, "🌍", "globe_trotter"),
    );
    const { getAllByTestId } = render(<CompanionBadge badges={[...dreamMany, ...globeMany]} />);
    const charms = getAllByTestId(/^badge-charm-/);
    expect(charms.length).toBe(12);
  });

  it("uses custom testID", () => {
    const { getByTestId } = render(
      <CompanionBadge badges={BADGES} testID="my-badges" />,
    );
    expect(getByTestId("my-badges")).toBeTruthy();
  });

  it("sets accessibilityLabel on each charm", () => {
    const { getByLabelText } = render(<CompanionBadge badges={BADGES} />);
    expect(getByLabelText("first_dream")).toBeTruthy();
  });

  it("renders Globe Trotter charm alongside Dream charm", () => {
    const mixed = [
      makeBadge("first_dream", "⭐", "dream"),
      makeBadge("explorer", "🗺️", "globe_trotter"),
    ];
    const { getByTestId } = render(<CompanionBadge badges={mixed} />);
    expect(getByTestId("badge-charm-first_dream")).toBeTruthy();
    expect(getByTestId("badge-charm-explorer")).toBeTruthy();
  });
});
