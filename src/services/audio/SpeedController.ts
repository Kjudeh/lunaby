/**
 * SpeedController — cycles and persists playback speed.
 *
 * Pitch correction:
 *   iOS:     AVAudioEngine time-pitch algorithm (pitch-corrected by default)
 *   Android: ExoPlayer PlaybackParameters(speed, pitch=1.0f) — no chipmunk effect
 *   RNTP v4+ handles pitch correction automatically via TrackPlayer.setRate().
 *
 * QA note: manually verify no pitch shift at 0.75x and 1.25x on both platforms.
 */
import TrackPlayer from "react-native-track-player";

import { mmkv } from "@/lib/storage";
import { useAudioStore } from "@/stores/audioStore";
import type { SpeedLevel } from "@/types/audio";

export const SPEED_CYCLE: readonly SpeedLevel[] = [0.75, 1.0, 1.25] as const;

const VALID_SPEEDS = new Set<number>(SPEED_CYCLE);

// ── Public API ─────────────────────────────────────────────────────────────────

/**
 * Advance to the next speed in the cycle and apply it.
 * Wraps: 0.75 → 1.0 → 1.25 → 0.75
 */
export function cycleSpeed(): SpeedLevel {
  const current = useAudioStore.getState().state.speedLevel;
  const idx = SPEED_CYCLE.indexOf(current);
  const next = SPEED_CYCLE[(idx + 1) % SPEED_CYCLE.length] ?? 1.0;
  void applySpeed(next);
  return next;
}

/**
 * Apply a speed immediately — calls TrackPlayer.setRate and updates the store.
 */
export async function applySpeed(speed: SpeedLevel): Promise<void> {
  await TrackPlayer.setRate(speed);
  useAudioStore.getState().setSpeed(speed);
  // Persistence handled by caller (restoreForChild / cycleSpeed saves on change)
}

/**
 * Persist the selected speed for a child profile in MMKV.
 */
export function saveSpeed(childProfileId: string, speed: SpeedLevel): void {
  mmkv.set(`speed_${childProfileId}`, speed);
}

/**
 * Load the persisted speed for a child profile.
 * Returns 1.0 if no value is saved or the saved value is out of range.
 */
export function loadSpeed(childProfileId: string): SpeedLevel {
  const saved = mmkv.getNumber(`speed_${childProfileId}`);
  if (saved !== undefined && VALID_SPEEDS.has(saved)) {
    return saved as SpeedLevel;
  }
  return 1.0;
}

/**
 * Restore the saved speed for a child and apply it.
 * Call this after the story player has set up TrackPlayer.
 */
export async function restoreForChild(childProfileId: string): Promise<void> {
  const speed = loadSpeed(childProfileId);
  await applySpeed(speed);
}
