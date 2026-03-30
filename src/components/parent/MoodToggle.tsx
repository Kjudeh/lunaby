import { ActivityIndicator, StyleSheet, Switch, Text, View } from "react-native";

import { MOODS } from "@/constants/moods";
import type { StoryMood } from "@/constants/moods";

interface MoodToggleProps {
  mood: StoryMood;
  enabled: boolean;
  onToggle: (mood: StoryMood, enabled: boolean) => void;
  isUpdating: boolean;
}

export default function MoodToggle({
  mood,
  enabled,
  onToggle,
  isUpdating,
}: MoodToggleProps) {
  const meta = MOODS.find((m) => m.id === mood);
  const label = meta?.label ?? mood;
  const emoji = meta?.emoji ?? "";

  return (
    <View style={styles.row} testID={`mood-toggle-${mood}`}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.label}>{label}</Text>
      {isUpdating ? (
        <ActivityIndicator
          size="small"
          color="#A78BFA"
          testID={`mood-toggle-spinner-${mood}`}
        />
      ) : (
        <Switch
          value={enabled}
          onValueChange={(val) => onToggle(mood, val)}
          disabled={isUpdating}
          trackColor={{ false: "#374151", true: "#7C3AED" }}
          thumbColor={enabled ? "#A78BFA" : "#9CA3AF"}
          accessibilityRole="switch"
          accessibilityState={{ checked: enabled }}
          testID={`mood-switch-${mood}`}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  emoji: { fontSize: 20, width: 28 },
  label: { color: "#E5E7EB", flex: 1, fontSize: 14 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
});
