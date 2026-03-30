import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { downloadStory } from "@/services/download/DownloadService";
import { useLibraryStore } from "@/stores/libraryStore";
import { AGE_BANDS } from "@/types/profile";
import type { StoryMetadata } from "@/types/story";

interface Props {
  story: StoryMetadata;
  onPress: (id: string) => void;
  isOffline?: boolean;
  /** When true, shows a premium lock overlay (Story 10.1) */
  isLocked?: boolean;
}

function formatDuration(seconds: number): string {
  return `${Math.round(seconds / 60)} min`;
}

function ageBandLabel(ageBand: StoryMetadata["ageBand"]): string {
  return AGE_BANDS.find((b) => b.id === ageBand)?.label ?? ageBand;
}

export default function StoryCard({
  story,
  onPress,
  isOffline = false,
  isLocked = false,
}: Props) {
  const downloadState = useLibraryStore(
    (s) => s.state.downloadStates[story.id] ?? "idle",
  );
  const downloadProgress = useLibraryStore(
    (s) => s.state.downloadProgress[story.id] ?? 0,
  );

  const isUnavailableOffline = isOffline && downloadState !== "downloaded";

  function handleLongPress() {
    // P-3: Allow long-press download trigger even when offline (queued for when back online)
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    void downloadStory(story.id);
  }

  return (
    <Pressable
      style={[styles.card, isUnavailableOffline && styles.cardDisabled]}
      onPress={() => !isUnavailableOffline && onPress(story.id)}
      onLongPress={handleLongPress}
      testID={`story-card-${story.id}`}
    >
      <Image
        source={{ uri: story.coverUrl }}
        style={styles.cover}
        contentFit="cover"
      />

      {downloadState === "downloading" && (
        <View style={styles.progressOverlay} testID="download-progress-overlay">
          <ActivityIndicator color="#fff" size="small" />
          <Text style={styles.progressText}>
            {Math.round(downloadProgress * 100)}%
          </Text>
        </View>
      )}

      {downloadState === "downloaded" && (
        <View style={styles.downloadedBadge} testID="downloaded-badge">
          <Text style={styles.badgeText}>✓</Text>
        </View>
      )}

      {downloadState === "error" && (
        // P-6: Show prominent error overlay so the failure is not missed
        <Pressable
          style={styles.errorOverlay}
          onPress={() => void downloadStory(story.id)}
          testID="download-error-badge"
        >
          <Text style={styles.errorOverlayIcon}>😴</Text>
          <Text style={styles.errorOverlayText}>Tap to retry download</Text>
        </Pressable>
      )}

      {isUnavailableOffline && (
        <View
          style={styles.offlineOverlay}
          testID="offline-unavailable-overlay"
        >
          <Text style={styles.offlineLockIcon}>🔒</Text>
          <Text style={styles.offlineText}>
            Download needed for offline play
          </Text>
        </View>
      )}

      {isLocked && (
        <View style={styles.lockBadge} testID="premium-lock-badge">
          <Text style={styles.lockIcon}>🔒</Text>
        </View>
      )}

      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>
          {story.title}
        </Text>
        <View style={styles.meta}>
          <Text style={styles.duration}>
            {formatDuration(story.durationSeconds)}
          </Text>
          <View style={styles.pill}>
            <Text style={styles.pillText}>{ageBandLabel(story.ageBand)}</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badgeText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },
  card: {
    backgroundColor: "#1A1D2E",
    borderRadius: 12,
    flex: 1,
    margin: 8,
    overflow: "hidden",
  },
  cardDisabled: {
    opacity: 0.6,
  },
  cover: {
    height: 120,
    width: "100%",
  },
  downloadedBadge: {
    alignItems: "center",
    backgroundColor: "#059669",
    borderRadius: 12,
    height: 24,
    justifyContent: "center",
    position: "absolute",
    right: 8,
    top: 8,
    width: 24,
  },
  duration: {
    color: "#9CA3AF",
    fontSize: 12,
  },
  errorOverlay: {
    alignItems: "center",
    backgroundColor: "rgba(220,38,38,0.75)",
    bottom: 0,
    justifyContent: "center",
    left: 0,
    padding: 8,
    position: "absolute",
    right: 0,
    top: 0,
  },
  errorOverlayIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  errorOverlayText: {
    color: "#F9FAFB",
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
  info: {
    gap: 6,
    padding: 10,
  },
  meta: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  pill: {
    backgroundColor: "#7C3AED",
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  pillText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "600",
  },
  progressOverlay: {
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.55)",
    bottom: 0,
    justifyContent: "center",
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  offlineLockIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  offlineOverlay: {
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.65)",
    bottom: 0,
    justifyContent: "center",
    left: 0,
    padding: 8,
    position: "absolute",
    right: 0,
    top: 0,
  },
  offlineText: {
    color: "#E5E7EB",
    fontSize: 11,
    fontWeight: "500",
    textAlign: "center",
  },
  lockBadge: {
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 12,
    bottom: 8,
    height: 24,
    justifyContent: "center",
    position: "absolute",
    right: 8,
    width: 24,
  },
  lockIcon: { fontSize: 12 },
  progressText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
    marginTop: 4,
  },
  title: {
    color: "#F9FAFB",
    fontSize: 13,
    fontWeight: "600",
  },
});
