/**
 * ChildCard — displays a child's dashboard summary card in the parent dashboard.
 */
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import type { AvatarAnimal } from "@/types/profile";
import type { ChildDashboardItem, TonightStatus } from "@/stores/parentStore";
import StreakWidget from "./StreakWidget";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const AVATAR_IMAGES: Record<AvatarAnimal, ReturnType<typeof require>> = {
  fox: require("@/../assets/images/avatars/fox.png"),
  koala: require("@/../assets/images/avatars/koala.png"),
  lion: require("@/../assets/images/avatars/lion.png"),
  bunny: require("@/../assets/images/avatars/bunny.png"),
  owl: require("@/../assets/images/avatars/owl.png"),
  dolphin: require("@/../assets/images/avatars/dolphin.png"),
  bear: require("@/../assets/images/avatars/bear.png"),
  unicorn: require("@/../assets/images/avatars/unicorn.png"),
};

const STATUS_CONFIG: Record<
  TonightStatus,
  { label: string; bg: string; fg: string }
> = {
  not_started: { label: "Not started", bg: "#1F2937", fg: "#9CA3AF" },
  in_progress: { label: "In progress", bg: "#1E3A5F", fg: "#60A5FA" },
  completed: { label: "Done ✓", bg: "#14532D", fg: "#4ADE80" },
};

interface Props {
  child: ChildDashboardItem;
  onPress: () => void;
}

export default function ChildCard({ child, onPress }: Props) {
  const statusCfg = STATUS_CONFIG[child.tonightStatus];
  const avatarSource = AVATAR_IMAGES[child.avatarAnimal];

  return (
    <Pressable
      style={styles.card}
      onPress={onPress}
      testID={`child-card-${child.id}`}
    >
      {/* Header row: avatar + name + streak */}
      <View style={styles.header}>
        <Image
          source={avatarSource}
          style={styles.avatar}
          testID={`child-avatar-${child.id}`}
        />
        <View style={styles.nameCol}>
          <Text style={styles.name} testID={`child-name-${child.id}`}>
            {child.name}
          </Text>
          {child.currentStreak > 0 && (
            <Text style={styles.streak} testID={`child-streak-${child.id}`}>
              🔥 {child.currentStreak} night streak
            </Text>
          )}
        </View>
        {/* Tonight status pill */}
        <View style={[styles.pill, { backgroundColor: statusCfg.bg }]}>
          <Text
            style={[styles.pillText, { color: statusCfg.fg }]}
            testID={`tonight-status-${child.id}`}
          >
            {statusCfg.label}
          </Text>
        </View>
      </View>

      {/* Last story */}
      {child.lastStory && (
        <Text style={styles.lastStory} numberOfLines={1} testID={`last-story-${child.id}`}>
          Last: {child.lastStory.title}
        </Text>
      )}

      {/* Weekly consistency bar */}
      <StreakWidget
        days={child.weeklyConsistency}
        testID={`streak-widget-${child.id}`}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  avatar: { borderRadius: 20, height: 40, width: 40 },
  card: {
    backgroundColor: "#111827",
    borderRadius: 14,
    gap: 12,
    marginHorizontal: 16,
    marginVertical: 6,
    padding: 16,
  },
  header: { alignItems: "center", flexDirection: "row", gap: 12 },
  lastStory: { color: "#6B7280", fontSize: 12 },
  name: { color: "#F9FAFB", fontSize: 16, fontWeight: "600" },
  nameCol: { flex: 1 },
  pill: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4 },
  pillText: { fontSize: 11, fontWeight: "600" },
  streak: { color: "#F59E0B", fontSize: 12, marginTop: 2 },
});
