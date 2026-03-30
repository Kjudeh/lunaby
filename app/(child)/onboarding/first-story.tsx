import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { supabase } from "@/api/client";
import RoxyAvatar from "@/components/avatar/RoxyAvatar";
import { persistActiveChildId } from "@/hooks/useProfileSwitch";
import { createChildProfile } from "@/services/profile/ProfileService";
import { useProfileStore } from "@/stores";

import { useOnboarding } from "./_layout";

const FALLBACK_STORY_ID = "the-sleepy-fox-en";

interface StarterStory {
  id: string;
  title: string;
  duration_seconds: number;
}

export default function FirstStoryScreen() {
  const router = useRouter();
  const { onboarding } = useOnboarding();
  const { addProfile, setActiveChild, state: profileState } = useProfileStore();
  const parentId = profileState.parentSession?.user?.id ?? "";

  const [story, setStory] = useState<StarterStory | null>(null);
  const [loading, setLoading] = useState(true);
  const [finalizing, setFinalizing] = useState(false);

  useEffect(() => {
    async function fetchStarter() {
      try {
        const { data } = await supabase
          .from("stories")
          .select("id, title, duration_seconds")
          .eq("age_band", onboarding.ageBand ?? "explorer")
          .eq("language", onboarding.language ?? "en")
          .eq("is_starter", true)
          .single();
        setStory(
          data ?? {
            id: FALLBACK_STORY_ID,
            title: "The Sleepy Fox",
            duration_seconds: 480,
          },
        );
      } catch {
        setStory({
          id: FALLBACK_STORY_ID,
          title: "The Sleepy Fox",
          duration_seconds: 480,
        });
      } finally {
        setLoading(false);
      }
    }
    void fetchStarter();
  }, [onboarding.ageBand, onboarding.language]);

  async function finalizeOnboarding() {
    if (finalizing) return;
    setFinalizing(true);
    try {
      if (
        onboarding.ageBand &&
        onboarding.avatarAnimal &&
        onboarding.childName
      ) {
        // Profile is created here — the very end of onboarding (per story spec)
        const profile = await createChildProfile({
          parentId,
          childName: onboarding.childName,
          companionName: onboarding.companionName,
          avatarAnimal: onboarding.avatarAnimal,
          ageBand: onboarding.ageBand,
          language: onboarding.language,
          bedtime: onboarding.bedtime || undefined,
        });
        addProfile(profile);
        setActiveChild(profile);
        persistActiveChildId(profile.id);
      }
    } catch {
      // Non-fatal — profile will sync on next open
    }
  }

  async function handleStartStory() {
    await finalizeOnboarding();
    router.replace(`/(child)/story/${story?.id ?? FALLBACK_STORY_ID}`);
  }

  async function handleExploreLibrary() {
    await finalizeOnboarding();
    router.replace("/(child)");
  }

  const durationMin = Math.round((story?.duration_seconds ?? 480) / 60);

  return (
    <View style={styles.container}>
      <View style={[StyleSheet.absoluteFillObject, { pointerEvents: "none" }]}>
        <RoxyAvatar
          animation="stars"
          loop
          style={StyleSheet.absoluteFillObject}
          testID="first-story-stars"
        />
      </View>

      <View style={styles.content}>
        <Text style={styles.headline}>Your first story is ready! 🌙</Text>

        {loading ? (
          <ActivityIndicator color="#A78BFA" size="large" />
        ) : (
          <View style={styles.storyCard} testID="first-story-card">
            <Text style={styles.storyTitle}>{story?.title}</Text>
            <Text style={styles.storyMeta}>
              {durationMin} min · Starter story
            </Text>
          </View>
        )}

        <Pressable
          style={[
            styles.button,
            (loading || finalizing) && styles.buttonDisabled,
          ]}
          onPress={handleStartStory}
          disabled={loading || finalizing}
          testID="first-story-start-button"
        >
          {finalizing ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Start Story ▶</Text>
          )}
        </Pressable>

        <Pressable
          style={styles.secondaryButton}
          onPress={handleExploreLibrary}
          disabled={finalizing}
          testID="first-story-explore-button"
        >
          <Text style={styles.secondaryText}>Explore Library</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: "#7C3AED",
    borderRadius: 16,
    paddingHorizontal: 40,
    paddingVertical: 16,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: "#fff", fontSize: 18, fontWeight: "700" },
  content: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    padding: 32,
  },
  container: { backgroundColor: "#0B0E1A", flex: 1 },
  headline: {
    color: "#F9FAFB",
    fontSize: 26,
    fontWeight: "700",
    marginBottom: 32,
    textAlign: "center",
  },
  secondaryButton: { alignItems: "center", marginTop: 16, paddingVertical: 10 },
  secondaryText: { color: "#A78BFA", fontSize: 16 },
  storyCard: {
    alignItems: "center",
    backgroundColor: "#1E2235",
    borderColor: "#374151",
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 32,
    padding: 28,
    width: "100%",
  },
  storyMeta: { color: "#9CA3AF", fontSize: 14, marginTop: 6 },
  storyTitle: { color: "#F9FAFB", fontSize: 22, fontWeight: "700" },
});
