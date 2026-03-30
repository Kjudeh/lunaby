/**
 * CompanionBadge — renders Dream Badge and Globe Trotter charms on the companion avatar.
 * Dream badges: warm amber/gold border. Globe Trotter badges: cool teal/blue border.
 * Shows up to 6 badges per type (12 total).
 */
import { StyleSheet, Text, View } from "react-native";

import type { BadgeAward } from "@/services/progression/BadgeEvaluator";

interface CompanionBadgeProps {
  badges: BadgeAward[];
  testID?: string;
}

export default function CompanionBadge({
  badges,
  testID = "companion-badge",
}: CompanionBadgeProps) {
  if (badges.length === 0) return null;

  const dreamBadges = badges.filter((b) => b.badgeType !== "globe_trotter").slice(0, 6);
  const globeBadges = badges.filter((b) => b.badgeType === "globe_trotter").slice(0, 6);

  const allVisible = [...dreamBadges, ...globeBadges];

  return (
    <View style={styles.container} testID={testID}>
      {allVisible.map((badge) => (
        <View
          key={badge.badgeId}
          style={[
            styles.charm,
            badge.badgeType === "globe_trotter" ? styles.charmGlobe : styles.charmDream,
          ]}
          testID={`badge-charm-${badge.badgeId}`}
          accessibilityLabel={badge.badgeName}
        >
          <Text style={styles.icon}>{badge.icon}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  charm: {
    alignItems: "center",
    backgroundColor: "#1E0A47",
    borderRadius: 12,
    borderWidth: 1.5,
    height: 24,
    justifyContent: "center",
    margin: 2,
    width: 24,
  },
  charmDream: {
    borderColor: "#F59E0B", // amber/gold for Dream Badges
  },
  charmGlobe: {
    borderColor: "#0EA5E9", // sky-blue for Globe Trotter Badges
  },
  container: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    paddingVertical: 4,
  },
  icon: { fontSize: 12 },
});
