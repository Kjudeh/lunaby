import { Redirect, Stack, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  type AppStateStatus,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import ParentGateButton from "@/components/child/ParentGateButton";
import ProfileSwitcher from "@/components/profile/ProfileSwitcher";
import TonightStoryCard from "@/components/story/TonightStoryCard";
import CompanionGreeting from "@/components/avatar/CompanionGreeting";
import StreakDisplay from "@/components/streak/StreakDisplay";
import BadgeAwardOverlay from "@/components/badges/BadgeAwardOverlay";
import ChurnReEngagementScreen from "@/components/churn/ChurnReEngagementScreen";
import {
  shouldShowChurnScreen,
  markChurnScreenShown,
} from "@/services/churn/ChurnGuard";
import type { StoryMood } from "@/constants/moods";
import { useProfileSwitch, getPersistedActiveChildId } from "@/hooks/useProfileSwitch";
import { autoDownloadTonightStory } from "@/services/download/DownloadService";
import type { GreetingResult } from "@/services/companion/CompanionGreetingService";
import { resolveGreeting } from "@/services/companion/CompanionGreetingService";
import { readStreak } from "@/services/progression/StreakTracker";
import type { BadgeAward } from "@/services/progression/BadgeEvaluator";
import { readBadges } from "@/services/progression/BadgeEvaluator";
import { mmkv } from "@/lib/storage";
import { useProfileStore } from "@/stores";
import { useLibraryStore } from "@/stores/libraryStore";
import type { AvatarAnimal } from "@/types/profile";

// eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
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

export default function ChildHome() {
  const router = useRouter();
  const { state } = useProfileStore();
  const { switchProfile } = useProfileSwitch();
  const { state: libraryState, checkAndRefreshTonightStory, syncFromSupabase } =
    useLibraryStore();
  const [switcherVisible, setSwitcherVisible] = useState(false);
  // null = loading, undefined = not yet fetched / error
  const [greeting, setGreeting] = useState<GreetingResult | null | undefined>(
    undefined,
  );
  const [streak, setStreak] = useState<{ currentStreak: number; bestStreak: number } | null>(null);
  const [badgeQueue, setBadgeQueue] = useState<BadgeAward[]>([]);
  // Synchronous MMKV read — evaluated once at mount, no flash of home content
  const [showChurn, setShowChurn] = useState(() => shouldShowChurnScreen());

  const activeChild = state.activeChild;
  const isNewUser = !activeChild && !getPersistedActiveChildId();

  const avatarImage = activeChild
    ? AVATAR_IMAGES[activeChild.avatarAnimal]
    : null;
  const profileId = activeChild?.id ?? "";
  const ageBand = activeChild?.ageBand ?? "dreamer";
  const enabledMoods = activeChild?.enabledMoods as StoryMood[] | undefined;
  const preferredMood: StoryMood = (enabledMoods?.[0] ??
    "dreamy_sleepy") as StoryMood;

  // Resolve companion greeting and streak on every screen focus
  useFocusEffect(
    useCallback(() => {
      if (isNewUser || !activeChild) return;
      setGreeting(null); // loading
      resolveGreeting(
        activeChild.id,
        activeChild.name,
        activeChild.language ?? "en",
      )
        .then(setGreeting)
        .catch(() => setGreeting(undefined));
      readStreak(activeChild.id)
        .then(setStreak)
        .catch(() => {});
      // P-3: Only show badges that have not yet been celebrated
      readBadges(activeChild.id)
        .then((all) => {
          const shownKey = `shown_badges_${activeChild.id}`;
          const shownRaw = mmkv.getString(shownKey) ?? "[]";
          const shown = new Set<string>(JSON.parse(shownRaw) as string[]);
          const unseen = all.filter((b) => !shown.has(b.badgeId));
          if (unseen.length > 0) {
            setBadgeQueue(unseen);
          }
        })
        .catch(() => {});
    }, [activeChild, isNewUser]),
  );

  // Load tonight's story on mount — sync from Supabase first, then select
  const didInit = useRef(false);
  useEffect(() => {
    if (isNewUser) return;
    if (!didInit.current) {
      didInit.current = true;
      // Fire-and-forget Supabase sync, then re-select tonight's story with fresh data
      syncFromSupabase()
        .catch(() => {})
        .finally(() => {
          void checkAndRefreshTonightStory(profileId, ageBand, preferredMood, enabledMoods);
        });
    }

    function handleAppState(nextState: AppStateStatus) {
      if (nextState === "active") {
        void checkAndRefreshTonightStory(profileId, ageBand, preferredMood, enabledMoods);
      }
    }
    const sub = AppState.addEventListener("change", handleAppState);
    return () => sub.remove();
  }, [profileId, ageBand, preferredMood, checkAndRefreshTonightStory, syncFromSupabase, isNewUser]);

  // Auto-download tonight's story on WiFi (fire-and-forget)
  const tonightStoryId = libraryState.tonightStory?.id;
  useEffect(() => {
    if (!tonightStoryId) return;
    void autoDownloadTonightStory(tonightStoryId);
  }, [tonightStoryId]);

  async function handleSwitch(switchProfileId: string) {
    try {
      await switchProfile(switchProfileId);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn("[ChildHome] Profile switch failed", err);
    } finally {
      setSwitcherVisible(false);
    }
  }

  function handlePlayStory(id: string) {
    void router.push({ pathname: "/(child)/story/[id]", params: { id } });
  }

  function handleChooseDifferent() {
    void router.push("/(child)/library");
  }

  function handleMyWords() {
    void router.push("/(child)/words");
  }

  function handleChurnDismiss() {
    markChurnScreenShown();
    setShowChurn(false);
  }

  // New user — no child profile yet → send to onboarding (all hooks already called above)
  if (isNewUser) {
    return <Redirect href="/(child)/onboarding/welcome" />;
  }

  if (showChurn) {
    return (
      <ChurnReEngagementScreen
        childName={activeChild?.name}
        onDismiss={handleChurnDismiss}
      />
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerLeft: () =>
            avatarImage ? (
              <Pressable
                onPress={() => setSwitcherVisible(true)}
                testID="child-avatar-button"
                style={styles.avatarButton}
              >
                <Image source={avatarImage} style={styles.avatarImage} />
              </Pressable>
            ) : null,
          headerRight: () => <ParentGateButton />,
          headerStyle: { backgroundColor: "#0B0E1A" },
          headerTintColor: "#F9FAFB",
          title: activeChild ? `Hi, ${activeChild.name}!` : "Lunaby",
        }}
      />
      <ScrollView
        testID="child-home-screen"
        style={styles.container}
        contentContainerStyle={styles.content}
      >
        {/* My Words link (Story 9.5) */}
        <Pressable
          style={styles.myWordsButton}
          onPress={handleMyWords}
          testID="my-words-button"
        >
          <Text style={styles.myWordsText}>{"📖 My Words"}</Text>
        </Pressable>

        <CompanionGreeting greeting={greeting} />
        {streak && (
          <StreakDisplay
            currentStreak={streak.currentStreak}
            bestStreak={streak.bestStreak}
          />
        )}
        {libraryState.tonightStatus === "loading" ||
        libraryState.tonightStatus === "idle" ? (
          <View style={styles.center} testID="tonight-loading">
            <ActivityIndicator color="#A78BFA" size="large" />
          </View>
        ) : libraryState.tonightStatus === "error" ||
          !libraryState.tonightStory ? (
          <View style={styles.empty} testID="tonight-empty">
            <Text style={styles.emptyText}>
              {"No stories yet — check back soon!"}
            </Text>
          </View>
        ) : (
          <>
            <TonightStoryCard
              story={libraryState.tonightStory}
              onPlay={handlePlayStory}
            />
            <Pressable
              style={styles.chooseDifferent}
              onPress={handleChooseDifferent}
              testID="choose-different-button"
            >
              <Text style={styles.chooseDifferentText}>
                Choose a different story
              </Text>
            </Pressable>
          </>
        )}
      </ScrollView>

      {switcherVisible && state.allProfiles.length > 0 && (
        <ProfileSwitcher
          profiles={state.allProfiles}
          activeProfileId={activeChild?.id ?? ""}
          onSwitch={handleSwitch}
          onDismiss={() => setSwitcherVisible(false)}
        />
      )}

      {badgeQueue.length > 0 && (
        <BadgeAwardOverlay
          queue={badgeQueue}
          childName={activeChild?.name ?? ""}
          locale={activeChild?.language ?? "en"}
          onDismiss={() => {
            // P-3: Persist shown badge IDs so overlay doesn't re-fire on next focus
            if (activeChild) {
              const shownKey = `shown_badges_${activeChild.id}`;
              const shownRaw = mmkv.getString(shownKey) ?? "[]";
              const shown = new Set<string>(JSON.parse(shownRaw) as string[]);
              for (const b of badgeQueue) shown.add(b.badgeId);
              mmkv.set(shownKey, JSON.stringify([...shown]));
            }
            setBadgeQueue([]);
          }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  avatarButton: { marginLeft: 8 },
  avatarImage: { borderRadius: 16, height: 32, width: 32 },
  center: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    minHeight: 200,
  },
  chooseDifferent: { alignItems: "center", marginTop: 16 },
  chooseDifferentText: {
    color: "#A78BFA",
    fontSize: 15,
    fontWeight: "500",
    textDecorationLine: "underline",
  },
  container: { backgroundColor: "#0B0E1A", flex: 1 },
  content: { padding: 16 },
  empty: { alignItems: "center", marginTop: 40 },
  emptyText: { color: "#9CA3AF", fontSize: 16, textAlign: "center" },
  myWordsButton: { alignItems: "flex-end", marginBottom: 8 },
  myWordsText: { color: "#A78BFA", fontSize: 14, fontWeight: "600" },
});
