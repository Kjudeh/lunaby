import { Image } from "expo-image";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { MOODS } from "@/constants/moods";
import type { StoryMetadata } from "@/types/story";

interface Props {
  story: StoryMetadata;
  onPlay: (id: string) => void;
}

function formatDuration(seconds: number): string {
  return `${Math.round(seconds / 60)} min`;
}

function moodLabel(mood: StoryMetadata["mood"]): string {
  return MOODS.find((m) => m.id === mood)?.label ?? mood;
}

function moodEmoji(mood: StoryMetadata["mood"]): string {
  return MOODS.find((m) => m.id === mood)?.emoji ?? "";
}

export default function TonightStoryCard({ story, onPlay }: Props) {
  return (
    <View style={styles.card} testID="tonight-story-card">
      <Image
        source={{ uri: story.coverUrl }}
        style={styles.cover}
        contentFit="cover"
      />
      <View style={styles.body}>
        <Text style={styles.heading}>{"Tonight's Story"}</Text>
        <Text style={styles.title} numberOfLines={2}>
          {story.title}
        </Text>
        <View style={styles.badges}>
          <View style={styles.moodPill}>
            <Text style={styles.moodText}>
              {moodEmoji(story.mood)} {moodLabel(story.mood)}
            </Text>
          </View>
          <View style={styles.durationBadge}>
            <Text style={styles.durationText}>
              {formatDuration(story.durationSeconds)}
            </Text>
          </View>
        </View>
        <Pressable
          style={styles.playButton}
          onPress={() => onPlay(story.id)}
          testID="tonight-play-button"
        >
          <Text style={styles.playText}>▶ Play</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  badges: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  body: {
    padding: 16,
  },
  card: {
    backgroundColor: "#1A1D2E",
    borderRadius: 20,
    overflow: "hidden",
  },
  cover: {
    height: 200,
    width: "100%",
  },
  durationBadge: {
    backgroundColor: "#374151",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  durationText: {
    color: "#D1D5DB",
    fontSize: 12,
    fontWeight: "600",
  },
  heading: {
    color: "#A78BFA",
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.5,
    marginBottom: 4,
    textTransform: "uppercase",
  },
  moodPill: {
    backgroundColor: "#4C1D95",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  moodText: {
    color: "#DDD6FE",
    fontSize: 12,
    fontWeight: "600",
  },
  playButton: {
    alignItems: "center",
    backgroundColor: "#7C3AED",
    borderRadius: 14,
    paddingVertical: 14,
  },
  playText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  title: {
    color: "#F9FAFB",
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 12,
  },
});
