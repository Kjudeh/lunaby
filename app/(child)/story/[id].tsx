import * as FileSystem from "expo-file-system/legacy";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  type AppStateStatus,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import TrackPlayer, { Event } from "react-native-track-player";

import RoxyAvatar from "@/components/avatar/RoxyAvatar";
import LanguagePill from "@/components/story/LanguagePill";
import SleepTimerButton from "@/components/story/SleepTimerButton";
import StoryIllustration from "@/components/story/StoryIllustration";
import StoryPlayer from "@/components/story/StoryPlayer";
import WordHighlightComponent, {
  SubtitleOverlay,
} from "@/components/story/WordHighlight";
import type { AppTheme } from "@/constants/theme";
import { MetadataSchema } from "@/schemas/metadata.schema";
import * as AudioQueue from "@/services/audio/AudioQueue";
import * as AudioService from "@/services/audio/AudioService";
import * as BackgroundMode from "@/services/audio/BackgroundMode";
import * as SleepTimer from "@/services/audio/SleepTimer";
import * as SpeedController from "@/services/audio/SpeedController";
import * as WordHighlight from "@/services/audio/WordHighlight";
import {
  loadSubtitles,
  clearSubtitleCache,
  type SubtitleEntry,
} from "@/services/subtitleLoader";
import { useSubtitleSync } from "@/hooks/useSubtitleSync";
import { supabase } from "@/lib/supabase";
import * as NotificationService from "@/services/NotificationService";
import * as SleepEventService from "@/services/SleepEventService";
import { evaluatePostSession } from "@/services/progression/ProgressionService";
import { useProfileStore } from "@/stores";
import { useAudioStore } from "@/stores/audioStore";
import { useLibraryStore } from "@/stores/libraryStore";
import { useUIStore } from "@/stores/uiStore";

export default function StoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const storyId = Array.isArray(id) ? id[0] : id ?? "";

  const { state, setState, setStoryId } = useAudioStore();
  const { state: profileState } = useProfileStore();
  const loadAttempted = useRef(false);
  const positionRef = useRef(state.positionSeconds);
  const speedRef = useRef(state.speedLevel);

  const [words, setWords] = useState<string[]>([]);
  const [activeWordIndex, setActiveWordIndex] = useState(-1);
  const [hasTimings, setHasTimings] = useState(false);
  const [availableLanguages, setAvailableLanguages] = useState<string[]>([]);
  const [activeLanguage, setActiveLanguage] = useState(
    () => profileState.activeChild?.language ?? "en",
  );
  const [isSwitchingLanguage, setIsSwitchingLanguage] = useState(false);
  const [subtitles, setSubtitles] = useState<SubtitleEntry[]>([]);
  const [subtitlesVisible, setSubtitlesVisible] = useState(false);

  const ageBand = profileState.activeChild?.ageBand ?? null;
  // Secondary subtitle language: opposite of primary (en↔es fallback)
  const childPrimaryLang = profileState.activeChild?.language ?? "en";
  const secondaryLang = childPrimaryLang === "en" ? "es" : "en";
  const lang = activeLanguage;
  const showHighlight =
    hasTimings && (ageBand === "explorer" || ageBand === "adventurer");
  const positionMs = state.positionSeconds * 1000;
  const subtitleActiveIndex = useSubtitleSync(positionMs, subtitles);

  const { setTheme, resetTheme } = useUIStore();

  // ── Mount: load audio ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!storyId || loadAttempted.current) return;
    loadAttempted.current = true;

    async function initPlayer() {
      setState((s) => {
        s.status = "loading";
      });
      try {
        await AudioService.setup();
        await BackgroundMode.enable();
        await AudioService.loadStory(storyId);
        await AudioQueue.loadAmbient(storyId);

        // Load story metadata, apply color theme, and read available languages
        try {
          const base = FileSystem.documentDirectory ?? "file:///";
          const metaPath = `${base}lunaby/stories/${storyId}/metadata.json`;
          const raw = await FileSystem.readAsStringAsync(metaPath);
          const parsed = JSON.parse(raw) as Record<string, unknown>;
          const meta = MetadataSchema.safeParse(parsed);
          setTheme(
            meta.success ? (meta.data.theme as AppTheme) : "default-night",
          );
          const langs =
            Array.isArray(parsed.available_languages) &&
            parsed.available_languages.length > 0
              ? (parsed.available_languages as string[])
              : ["en"];
          setAvailableLanguages(langs);
          // Pre-select child's preferred language if the track is available
          if (langs.includes(childPrimaryLang)) {
            setActiveLanguage(childPrimaryLang);
          }
        } catch {
          setTheme("default-night");
          setAvailableLanguages(["en"]);
        }

        // Load word timings (non-fatal if missing)
        if (ageBand === "explorer" || ageBand === "adventurer") {
          await WordHighlight.load(storyId, lang);
          const wordList = WordHighlight.getWords();
          if (wordList.length > 0) {
            setWords(wordList);
            setHasTimings(true);
          }
        }

        // Load subtitle track for secondary language (non-blocking)
        void loadSubtitles(storyId, secondaryLang).then(setSubtitles);

        setState((s) => {
          s.status = "success";
        });
        const childId = profileState.activeChild?.id ?? "default";
        await SpeedController.restoreForChild(childId);
        await AudioService.play();
        await AudioQueue.playAmbient();
      } catch {
        setState((s) => {
          s.status = "error";
        });
      }
    }

    void initPlayer();
  }, [
    storyId,
    setState,
    ageBand,
    lang,
    secondaryLang,
    childPrimaryLang,
    profileState.activeChild?.id,
    setTheme,
  ]);

  // Keep refs in sync so the polling callbacks always read the latest values
  // without adding them to the polling useEffect's dependency array
  useEffect(() => { positionRef.current = state.positionSeconds; }, [state.positionSeconds]);
  useEffect(() => { speedRef.current = state.speedLevel; }, [state.speedLevel]);

  // ── Polling lifecycle: start on play, stop on pause ────────────────────────
  useEffect(() => {
    if (!showHighlight) return;

    if (state.isPlaying) {
      WordHighlight.startPolling(
        () => positionRef.current,
        () => speedRef.current,
        (idx) => setActiveWordIndex(idx),
      );
    } else {
      WordHighlight.stopPolling();
    }

    return () => {
      WordHighlight.stopPolling();
    };
  }, [state.isPlaying, showHighlight]);

  // ── AppState: stop highlight polling in background, resync on foreground ───
  useEffect(() => {
    function handleAppStateChange(nextState: AppStateStatus) {
      if (nextState === "background" || nextState === "inactive") {
        WordHighlight.stopPolling();
      } else if (nextState === "active") {
        void AudioService.getPosition().then((pos) => {
          useAudioStore.getState().setPosition(pos);
        });
      }
    }

    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange,
    );
    return () => subscription.remove();
  }, []);

  // ── Story completion ────────────────────────────────────────────────────────
  useEffect(() => {
    const sub = TrackPlayer.addEventListener(Event.PlaybackQueueEnded, () => {
      const child = profileState.activeChild;
      const audioState = useAudioStore.getState().state;
      const storyTitle =
        useLibraryStore.getState().state.stories.find((s) => s.id === storyId)?.title ?? storyId;

      const durationSec = audioState.durationSeconds;
      const positionSec = audioState.positionSeconds;
      const percentComplete = durationSec > 0
        ? Math.round((positionSec / durationSec) * 100)
        : 0;

      if (SleepTimer.isActive()) {
        // SleepTimer owns the fade — don't navigate, but still record, notify, and evaluate
        void SleepEventService.record({
          childId: child?.id ?? "",
          storyId,
          completedAt: new Date().toISOString(),
          positionAtStop: positionSec,
          duration: durationSec,
          didComplete: true,
        });
        void NotificationService.sendLocalNotification({
          title: `${child?.name ?? "Your child"} finished "${storyTitle}" ⭐`,
          body: "Tap to open the parent dashboard",
        });
        // P-5: Run post-session progression even when sleep timer suppresses navigation
        evaluatePostSession({
          childId: child?.id ?? "",
          childName: child?.name ?? "",
          percentComplete,
          durationSeconds: durationSec,
          childPrimaryLanguage: child?.language ?? "en",
        });
        return;
      }

      void router.push({
        pathname: "/(child)/story/complete",
        params: {
          storyId,
          childId: child?.id ?? "",
          storyTitle,
          childName: child?.name ?? "",
          childLanguage: child?.language ?? "en",
          positionAtStop: String(positionSec),
          duration: String(durationSec),
        },
      });
    });
    return () => sub.remove();
  }, [storyId, router, profileState.activeChild]);

  // ── Unmount: pause and clear ───────────────────────────────────────────────
  useEffect(() => {
    return () => {
      void AudioService.pause();
      void AudioQueue.unloadAmbient();
      WordHighlight.reset();
      SleepTimer.cancel();
      AudioService.destroy();
      clearSubtitleCache();
      resetTheme();
      setStoryId(null);
    };
  }, [setStoryId, resetTheme]);

  // ── Handlers ───────────────────────────────────────────────────────────────
  async function handlePlay() {
    await AudioService.play();
    await AudioQueue.syncWithNarration(true);
  }

  async function handlePause() {
    await AudioService.pause();
    await AudioQueue.syncWithNarration(false);
  }

  async function handleSeek(position: number) {
    await AudioService.seekTo(position);
  }

  async function handleLanguageChange(langCode: string) {
    if (isSwitchingLanguage) return;
    const previousLanguage = activeLanguage;
    setIsSwitchingLanguage(true);
    try {
      const positionSeconds = useAudioStore.getState().state.positionSeconds;
      await AudioService.switchLanguage(storyId, langCode, positionSeconds);
      setActiveLanguage(langCode);
      const childId = profileState.activeChild?.id;
      if (childId) {
        void supabase
          .from("child_profiles")
          .update({ preferred_language: langCode })
          .eq("id", childId);
      }
    } catch {
      setActiveLanguage(previousLanguage); // restore on failure
    } finally {
      setIsSwitchingLanguage(false);
    }
  }

  function handleSpeedPress() {
    const childId = profileState.activeChild?.id ?? "default";
    const next = SpeedController.cycleSpeed();
    SpeedController.saveSpeed(childId, next);
  }

  async function handleRetry() {
    loadAttempted.current = false;
    setState((s) => {
      s.status = "loading";
    });
    try {
      await AudioService.setup();
      await BackgroundMode.enable();
      await AudioService.loadStory(storyId);
      await AudioQueue.loadAmbient(storyId);
      setState((s) => {
        s.status = "success";
      });
      await AudioService.play();
      await AudioQueue.playAmbient();
    } catch {
      setState((s) => {
        s.status = "error";
      });
    }
  }

  // ── Render states ──────────────────────────────────────────────────────────
  if (state.status === "loading" || state.status === "idle") {
    return (
      <View style={styles.center} testID="story-screen-loading">
        <ActivityIndicator color="#A78BFA" size="large" />
      </View>
    );
  }

  if (state.status === "error") {
    const storyMeta = useLibraryStore.getState().state.stories.find(
      (s) => s.id === storyId,
    );
    const childName = profileState.activeChild?.name ?? "friend";
    const storyBody = storyMeta?.body?.replace(/\{\{childName\}\}/g, childName);

    if (storyBody) {
      return (
        <View style={styles.container} testID="story-screen-text-mode">
          <View style={styles.textModeHeader}>
            <Pressable onPress={() => router.back()} style={styles.backButton}>
              <Text style={styles.backText}>←</Text>
            </Pressable>
            <Text style={styles.textModeTitle} numberOfLines={1}>
              {storyMeta?.title ?? ""}
            </Text>
            <View style={styles.textModeBadge}>
              <Text style={styles.textModeBadgeText}>📖 Read</Text>
            </View>
          </View>
          <ScrollView
            style={styles.textScroll}
            contentContainerStyle={styles.textScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {storyBody.split("\n\n").map((para, i) => (
              <Text key={i} style={styles.storyParagraph}>
                {para.trim()}
              </Text>
            ))}
            <View style={styles.textEndPad} />
          </ScrollView>
        </View>
      );
    }

    return (
      <View style={styles.center} testID="story-screen-error">
        <RoxyAvatar animation="sleep" style={styles.roxy} />
        <Text style={styles.errorText}>
          {"Hmm, I can't find that story. Let's try again?"}
        </Text>
        <Pressable style={styles.retryButton} onPress={handleRetry}>
          <Text style={styles.retryText}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  const hasSubtitles = subtitles.length > 0;

  return (
    <View style={styles.container} testID="story-screen-ready">
      {/* Back button */}
      <Pressable
        style={styles.backButton}
        onPress={() => router.back()}
        testID="story-screen-back"
      >
        <Text style={styles.backText}>←</Text>
      </Pressable>

      {/* Story illustration */}
      <StoryIllustration storyId={storyId} style={styles.illustration} />

      {/* Primary word highlighting (Explorer and Adventurer only) */}
      {showHighlight && (
        <View style={styles.highlightArea}>
          <WordHighlightComponent words={words} activeIndex={activeWordIndex} />
        </View>
      )}

      {/* Secondary-language subtitle overlay (AC: Story 9.2) */}
      {hasSubtitles && subtitlesVisible && (
        <View style={styles.subtitleArea} testID="subtitle-area">
          <SubtitleOverlay
            subtitles={subtitles}
            activeIndex={subtitleActiveIndex}
            language={secondaryLang}
          />
        </View>
      )}

      {/* Language pill (top-left) */}
      <View style={styles.languagePill}>
        <LanguagePill
          availableLanguages={availableLanguages}
          activeLanguage={activeLanguage}
          onSelect={handleLanguageChange}
          isSwitching={isSwitchingLanguage}
        />
      </View>

      {/* Subtitle toggle (CC button) — only shown when subtitle data is available */}
      {hasSubtitles && (
        <Pressable
          style={[styles.ccButton, subtitlesVisible && styles.ccButtonActive]}
          onPress={() => setSubtitlesVisible((v) => !v)}
          testID="subtitle-toggle"
          accessibilityRole="button"
          accessibilityLabel={
            subtitlesVisible ? "Hide subtitles" : "Show subtitles"
          }
          accessibilityState={{ selected: subtitlesVisible }}
        >
          <Text style={styles.ccText}>{"CC"}</Text>
        </Pressable>
      )}

      {/* Sleep timer (top-right) */}
      <View style={styles.sleepTimer}>
        <SleepTimerButton />
      </View>

      {/* Playback controls */}
      <View style={styles.controls}>
        <StoryPlayer
          storyId={storyId}
          isPlaying={state.isPlaying}
          position={state.positionSeconds}
          duration={state.durationSeconds}
          speed={state.speedLevel}
          onPlay={handlePlay}
          onPause={handlePause}
          onSeek={handleSeek}
          onSpeedPress={handleSpeedPress}
        />
      </View>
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
  ccButton: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 6,
    bottom: 170,
    justifyContent: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    position: "absolute",
    right: 16,
    zIndex: 10,
  },
  ccButtonActive: { backgroundColor: "rgba(167,139,250,0.5)" },
  ccText: { color: "#F9FAFB", fontSize: 13, fontWeight: "700" },
  center: {
    alignItems: "center",
    backgroundColor: "#0B0E1A",
    flex: 1,
    justifyContent: "center",
  },
  container: { backgroundColor: "#0B0E1A", flex: 1 },
  controls: { bottom: 0, left: 0, padding: 16, position: "absolute", right: 0 },
  errorText: {
    color: "#9CA3AF",
    fontSize: 16,
    marginBottom: 24,
    marginTop: 16,
    textAlign: "center",
  },
  highlightArea: {
    bottom: 260,
    left: 0,
    position: "absolute",
    right: 0,
  },
  illustration: { flex: 1, margin: 24, marginBottom: 280 },
  languagePill: { left: 16, position: "absolute", top: 48, zIndex: 10 },
  retryButton: {
    backgroundColor: "#7C3AED",
    borderRadius: 12,
    paddingHorizontal: 32,
    paddingVertical: 12,
  },
  retryText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  roxy: { height: 120, width: 120 },
  sleepTimer: { position: "absolute", right: 16, top: 48, zIndex: 10 },
  subtitleArea: {
    bottom: 210,
    left: 0,
    position: "absolute",
    right: 0,
  },
  textEndPad: { height: 60 },
  textModeHeader: {
    alignItems: "center",
    borderBottomColor: "#1E2235",
    borderBottomWidth: 1,
    flexDirection: "row",
    paddingBottom: 12,
    paddingHorizontal: 16,
    paddingTop: 52,
  },
  textModeBadge: {
    backgroundColor: "#1E2235",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  textModeBadgeText: { color: "#A78BFA", fontSize: 12, fontWeight: "600" },
  textModeTitle: {
    color: "#F9FAFB",
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    marginHorizontal: 12,
  },
  textScroll: { flex: 1 },
  textScrollContent: { paddingHorizontal: 28, paddingTop: 28 },
  storyParagraph: {
    color: "#E5E7EB",
    fontSize: 18,
    lineHeight: 32,
    marginBottom: 20,
  },
});
