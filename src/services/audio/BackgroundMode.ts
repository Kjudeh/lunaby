/**
 * BackgroundMode — declares RNTP capabilities for background playback.
 *
 * iOS prerequisite: `UIBackgroundModes: ['audio']` must be present in app.json
 * (added in Story 3.1). This module does not manage the AVAudioSession directly;
 * RNTP handles that automatically when setupPlayer() is called.
 */
import TrackPlayer, {
  AppKilledPlaybackBehavior,
  Capability,
} from "react-native-track-player";

const FULL_CAPABILITIES = [
  Capability.Play,
  Capability.Pause,
  Capability.Stop,
  Capability.SeekTo,
  Capability.SkipToNext,
  Capability.SkipToPrevious,
];

/**
 * Enable background playback capabilities and lock screen controls.
 * Call once after `AudioService.setup()`, before starting playback.
 */
export async function enable(): Promise<void> {
  await TrackPlayer.updateOptions({
    capabilities: FULL_CAPABILITIES,
    notificationCapabilities: [Capability.Play, Capability.Pause],
    compactCapabilities: [Capability.Play, Capability.Pause],
    android: {
      appKilledPlaybackBehavior:
        AppKilledPlaybackBehavior.StopPlaybackAndRemoveNotification,
    },
  });
}

/**
 * Disable background controls (e.g. on story completion screen close).
 */
export async function disable(): Promise<void> {
  await TrackPlayer.updateOptions({
    capabilities: [],
    notificationCapabilities: [],
    compactCapabilities: [],
  });
}
