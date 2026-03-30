import * as FileSystem from "expo-file-system/legacy";

import { useAudioStore } from "@/stores/audioStore";

// Ambient audio runs as a secondary layer alongside RNTP narration.
// expo-av was removed due to ObjC header incompatibilities with expo-modules-core v55.
// TODO: replace with a lightweight native AVAudioPlayer wrapper (Story 7.x).

/**
 * Load and start the ambient audio layer for a story.
 * Currently a no-op stub — ambient audio requires a secondary audio engine
 * that is independent of the RNTP queue.
 */
export async function loadAmbient(storyId: string): Promise<void> {
  const base = FileSystem.documentDirectory ?? "file:///";
  const ambientPath = `${base}lunaby/stories/${storyId}/ambient_en.aac`;
  const info = await FileSystem.getInfoAsync(ambientPath);
  // File presence check kept for future integration; playback deferred.
  void info;
}

export async function playAmbient(): Promise<void> {
  // no-op until secondary audio engine is implemented
}

export async function pauseAmbient(): Promise<void> {
  // no-op until secondary audio engine is implemented
}

export async function unloadAmbient(): Promise<void> {
  // no-op until secondary audio engine is implemented
}

/** Clamp volume to 0.0–1.0 and apply to the ambient sound and store */
export async function setAmbientVolume(volume: number): Promise<void> {
  const clamped = Math.min(1.0, Math.max(0.0, volume));
  useAudioStore.getState().setAmbientVolume(clamped);
}

/** Sync ambient playback state with narration (play/pause together) */
export async function syncWithNarration(isPlaying: boolean): Promise<void> {
  if (isPlaying) {
    await playAmbient();
  } else {
    await pauseAmbient();
  }
}
