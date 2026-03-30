import { FlashList } from "@shopify/flash-list";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import StoryCard from "@/components/story/StoryCard";
import type { StoryMood } from "@/constants/moods";
import { MOODS } from "@/constants/moods";
import { useOfflineStatus } from "@/hooks/useOfflineStatus";
import { useProfileStore } from "@/stores";
import { useLibraryStore } from "@/stores/libraryStore";
import { checkCanPlay } from "@/services/subscriptions/EntitlementGuard";
import { useSubscriptionStore } from "@/stores/subscriptionStore";
import type { StoryMetadata } from "@/types/story";

export default function MoodStoryListScreen() {
  const { mood } = useLocalSearchParams<{ mood: string }>();
  const router = useRouter();
  const { state, loadLibrary, getVisibleStories, syncFromSupabase } =
    useLibraryStore();
  const { state: profileState } = useProfileStore();

  const { isOffline } = useOfflineStatus();
  const moodId = mood as StoryMood;
  const ageBand = profileState.activeChild?.ageBand ?? "dreamer";
  const moodMeta = MOODS.find((m) => m.id === moodId);

  useEffect(() => {
    if (state.status === "idle") {
      void loadLibrary();
    }
    // Background sync — non-blocking
    void syncFromSupabase();
  }, [loadLibrary, syncFromSupabase, state.status]);

  const hasPremium = useSubscriptionStore((s) => s.state.hasPremium);

  if (state.status === "loading" || state.status === "idle") {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#A78BFA" size="large" />
      </View>
    );
  }

  const stories = getVisibleStories(moodId, ageBand, isOffline);

  async function handleStoryPress(id: string) {
    const story = stories.find((s) => s.id === id);
    if (!story) return;
    const permission = await checkCanPlay(story);
    if (!permission.allowed) {
      void router.push({
        pathname: "/(child)/story/upsell",
        params: {
          storyId: story.id,
          storyTitle: story.title,
          coverUrl: story.coverUrl ?? "",
        },
      });
      return;
    }
    void router.push({ pathname: "/(child)/story/[id]", params: { id } });
  }

  return (
    <View style={styles.container} testID="mood-list-screen">
      <Pressable style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backText}>←</Text>
      </Pressable>
      <Text style={styles.heading}>
        {moodMeta ? `${moodMeta.emoji} ${moodMeta.label}` : moodId}
      </Text>
      {stories.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>
            {"No stories here yet — check back soon!"}
          </Text>
        </View>
      ) : (
        <FlashList
          data={stories}
          renderItem={({ item }: { item: StoryMetadata }) => (
            <StoryCard
              story={item}
              onPress={(id) => { void handleStoryPress(id); }}
              isOffline={isOffline}
              isLocked={!item.is_free && !hasPremium}
            />
          )}
          numColumns={2}
          keyExtractor={(item: StoryMetadata) => item.id}
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  backButton: {
    left: 16,
    padding: 8,
    position: "absolute",
    top: 48,
    zIndex: 10,
  },
  backText: { color: "#F9FAFB", fontSize: 24 },
  center: {
    alignItems: "center",
    backgroundColor: "#0B0E1A",
    flex: 1,
    justifyContent: "center",
  },
  container: { backgroundColor: "#0B0E1A", flex: 1 },
  empty: { alignItems: "center", flex: 1, justifyContent: "center" },
  emptyText: { color: "#9CA3AF", fontSize: 16, textAlign: "center" },
  heading: {
    color: "#F9FAFB",
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 8,
    marginTop: 80,
    paddingHorizontal: 16,
  },
  listContent: { padding: 8 },
});
