import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";

import type { StoryMood } from "@/constants/moods";

interface Props {
  id: StoryMood;
  label: string;
  emoji: string;
  enabled: boolean;
  onPress: (mood: StoryMood) => void;
  testID?: string;
}

export default function MoodCard({
  id,
  label,
  emoji,
  enabled,
  onPress,
  testID,
}: Props) {
  if (!enabled) return null;

  return (
    <Pressable style={styles.card} onPress={() => onPress(id)} testID={testID}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: "center",
    backgroundColor: "#1A1D2E",
    borderRadius: 16,
    flex: 1,
    gap: 8,
    justifyContent: "center",
    margin: 8,
    minHeight: 100,
    padding: 16,
  },
  emoji: {
    fontSize: 32,
  },
  label: {
    color: "#F9FAFB",
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
  },
});
