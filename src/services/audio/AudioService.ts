import * as FileSystem from "expo-file-system/legacy";
import TrackPlayer, {
  Capability,
  Event,
  State,
} from "react-native-track-player";

import { getStoryAssetUrl } from "@/services/download/cdn";
import { useAudioStore } from "@/stores/audioStore";
import { useLibraryStore } from "@/stores/libraryStore";

// ── Setup guard ───────────────────────────────────────────────────────────────
let _setupCalled = false;
let _subscriptions: { remove: () => void }[] = [];

/** Test helper — allows resetting setup state between unit tests */
export function resetSetupState(): void {
  _setupCalled = false;
  _subscriptions = [];
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Initialise TrackPlayer once. Safe to call multiple times (idempotent).
 * Must be called before any other AudioService method.
 */
export async function setup(): Promise<void> {
  if (_setupCalled) return;

  await TrackPlayer.setupPlayer({
    maxCacheSize: 1024 * 5, // 5 MB
    minBuffer: 2,
  });
  _setupCalled = true; // only set after setupPlayer resolves; failure leaves flag false so setup can be retried

  await TrackPlayer.updateOptions({
    capabilities: [Capability.Play, Capability.Pause, Capability.SeekTo],
    compactCapabilities: [Capability.Play, Capability.Pause],
    notificationCapabilities: [
      Capability.Play,
      Capability.Pause,
      Capability.SeekTo,
    ],
  });

  // ── Playback state ──────────────────────────────────────────────────────────
  _subscriptions.push(
    TrackPlayer.addEventListener(Event.PlaybackState, (event) => {
      const isPlaying = event.state === State.Playing;
      useAudioStore.getState().setPlaying(isPlaying);
      if (event.state === State.Playing || event.state === State.Paused) {
        useAudioStore.getState().setState((s) => {
          s.status = "success";
        });
      }
    }),
  );

  // ── Progress updates ────────────────────────────────────────────────────────
  _subscriptions.push(
    TrackPlayer.addEventListener(Event.PlaybackProgressUpdated, (event) => {
      useAudioStore.getState().setPosition(event.position);
      useAudioStore.getState().setDuration(event.duration);
    }),
  );

  // ── Remote / lock screen controls ──────────────────────────────────────────
  _subscriptions.push(
    TrackPlayer.addEventListener(Event.RemotePlay, () => {
      void play();
    }),
  );

  _subscriptions.push(
    TrackPlayer.addEventListener(Event.RemotePause, () => {
      void pause();
    }),
  );

  _subscriptions.push(
    TrackPlayer.addEventListener(Event.RemoteStop, () => {
      void pause();
    }),
  );

  _subscriptions.push(
    TrackPlayer.addEventListener(Event.RemoteSeek, (event) => {
      void seekTo(event.position as number);
    }),
  );

  // Skip previous → restart story; skip next → no-op
  _subscriptions.push(
    TrackPlayer.addEventListener(Event.RemotePrevious, () => {
      void seekTo(0);
    }),
  );

  _subscriptions.push(
    TrackPlayer.addEventListener(Event.RemoteNext, () => {
      // No-op: no next story in single-story player
    }),
  );
}

/**
 * Remove all event listeners. Call from story screen's unmount cleanup.
 */
export function destroy(): void {
  _subscriptions.forEach((s) => s.remove());
  _subscriptions = [];
  _setupCalled = false;
}

/**
 * Resolve the audio file path for a story.
 * Returns the local `file://` path if the story package is downloaded,
 * otherwise falls back to the CDN URL.
 */
export async function resolveAudioPath(
  storyId: string,
  language = "en",
): Promise<string> {
  const base = FileSystem.documentDirectory ?? "file:///";
  const localPath = `${base}lunaby/stories/${storyId}/audio_${language}.aac`;
  const info = await FileSystem.getInfoAsync(localPath);
  const downloadState =
    useLibraryStore.getState().state.downloadStates[storyId];
  if (info.exists && downloadState === "downloaded") {
    return localPath;
  }
  return getStoryAssetUrl(storyId, "audio", { language });
}

/**
 * Load a story's narration audio into the TrackPlayer queue.
 * Uses local file if downloaded, otherwise streams from CDN.
 */
export async function loadStory(
  storyId: string,
  language = "en",
): Promise<void> {
  const base = FileSystem.documentDirectory ?? "file:///";
  const audioPath = await resolveAudioPath(storyId, language);
  const artworkPath = `${base}lunaby/stories/${storyId}/illustration_01.webp`;

  const storyTitle =
    useLibraryStore.getState().state.stories.find((s) => s.id === storyId)?.title ?? storyId;

  await TrackPlayer.reset();
  await TrackPlayer.add({
    id: storyId,
    url: audioPath,
    title: storyTitle,
    artist: "Lunaby",
    artwork: artworkPath,
  });

  useAudioStore.getState().setStoryId(storyId);
  useAudioStore.getState().setState((s) => {
    s.positionSeconds = 0;
  });
}

export async function play(): Promise<void> {
  await TrackPlayer.play();
  useAudioStore.getState().setPlaying(true);
}

export async function pause(): Promise<void> {
  await TrackPlayer.pause();
  useAudioStore.getState().setPlaying(false);
}

export async function seekTo(positionSeconds: number): Promise<void> {
  await TrackPlayer.seekTo(positionSeconds);
  useAudioStore.getState().setPosition(positionSeconds);
}

export async function getDuration(): Promise<number> {
  const progress = await TrackPlayer.getProgress();
  return progress.duration;
}

export async function getPosition(): Promise<number> {
  const progress = await TrackPlayer.getProgress();
  return progress.position;
}

/** Set narration volume (0–1). Used by SleepTimer fade. */
export async function setNarrationVolume(volume: number): Promise<void> {
  const clamped = Math.max(0, Math.min(1, volume));
  await TrackPlayer.setVolume(clamped);
}

/**
 * Switch the narration language mid-playback.
 * Captures current position, loads the new language track, seeks back, resumes.
 */
export async function switchLanguage(
  storyId: string,
  langCode: string,
  positionSeconds: number,
): Promise<void> {
  await loadStory(storyId, langCode);
  if (positionSeconds > 0) {
    await TrackPlayer.seekTo(positionSeconds);
    useAudioStore.getState().setPosition(positionSeconds);
  }
  await play();
}
