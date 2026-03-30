import { useRouter } from "expo-router";
import { useEffect } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import RoxyAvatar from "@/components/avatar/RoxyAvatar";
import MoodCard from "@/components/library/MoodCard";
import type { StoryMood } from "@/constants/moods";
import { MOODS } from "@/constants/moods";
import { useOfflineStatus } from "@/hooks/useOfflineStatus";
import { useProfileStore } from "@/stores";
import { useLibraryStore } from "@/stores/libraryStore";

export default function LibraryScreen() {
  const router = useRouter();
  const { state, loadLibrary } = useLibraryStore();
  const { state: profileState } = useProfileStore();
  const { isOffline } = useOfflineStatus();

  const enabledMoods =
    profileState.activeChild?.enabledMoods ?? MOODS.map((m) => m.id);

  useEffect(() => {
    void loadLibrary();
  }, [loadLibrary]);

  if (state.status === "loading" || state.status === "idle") {
    return (
      <View style={styles.center} testID="library-loading">
        <ActivityIndicator color="#A78BFA" size="large" />
      </View>
    );
  }

  if (state.status === "error") {
    return (
      <View style={styles.center} testID="library-error">
        <RoxyAvatar animation="sleep" style={styles.roxy} />
        <Text style={styles.errorText}>
          {"Hmm, I couldn't find the stories right now."}
        </Text>
        <Pressable
          style={styles.retryButton}
          onPress={() => void loadLibrary()}
        >
          <Text style={styles.retryText}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  function handleMoodPress(mood: StoryMood) {
    void router.push({
      pathname: "/(child)/library/mood/[mood]",
      params: { mood },
    });
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      testID="library-screen"
    >
      {isOffline && (
        <View style={styles.offlineBanner} testID="offline-banner">
          <Text style={styles.offlineBannerText}>
            {"You're offline — showing downloaded stories only"}
          </Text>
        </View>
      )}
      <Text style={styles.heading}>Choose a Mood</Text>
      <View style={styles.grid}>
        {MOODS.filter((m) => enabledMoods.includes(m.id)).map((m) => (
          <MoodCard
            key={m.id}
            id={m.id}
            label={m.label}
            emoji={m.emoji}
            enabled
            onPress={handleMoodPress}
            testID={`mood-card-${m.id}`}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: "center",
    backgroundColor: "#0B0E1A",
    flex: 1,
    justifyContent: "center",
  },
  container: { backgroundColor: "#0B0E1A", flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
  errorText: {
    color: "#9CA3AF",
    fontSize: 16,
    marginBottom: 24,
    marginTop: 16,
    textAlign: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  heading: {
    color: "#F9FAFB",
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 16,
    marginTop: 8,
  },
  retryButton: {
    backgroundColor: "#7C3AED",
    borderRadius: 12,
    paddingHorizontal: 32,
    paddingVertical: 12,
  },
  offlineBanner: {
    backgroundColor: "#374151",
    borderRadius: 8,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  offlineBannerText: {
    color: "#D1D5DB",
    fontSize: 13,
    textAlign: "center",
  },
  retryText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  roxy: { height: 120, width: 120 },
});
