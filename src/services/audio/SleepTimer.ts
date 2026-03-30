/**
 * SleepTimer — fades narration + ambient volume and dims brightness over 30s.
 *
 * Fade timeline: 60 steps × 500ms = 30 seconds, linear interpolation.
 * Both narration and ambient fade in sync for a consistent bedtime wind-down.
 */
import * as Brightness from "expo-brightness";
import TrackPlayer, { Event } from "react-native-track-player";

import * as AudioQueue from "@/services/audio/AudioQueue";
import * as AudioService from "@/services/audio/AudioService";
import { useAudioStore } from "@/stores/audioStore";
import type { SleepTimerOption } from "@/types/audio";

// ── Module-level state ─────────────────────────────────────────────────────────
let _timerInterval: ReturnType<typeof setInterval> | null = null;
let _countdownInterval: ReturnType<typeof setInterval> | null = null;
let _fadeInterval: ReturnType<typeof setInterval> | null = null;
let _expiresAt: number | null = null;
let _queueEndedSub: { remove: () => void } | null = null;
let _active = false;
let _brightnessPermissionGranted = false;

const FADE_STEPS = 60;
const FADE_STEP_MS = 500;
const POLL_INTERVAL_MS = 5_000;

// ── Public API ─────────────────────────────────────────────────────────────────

/** Whether the sleep timer is currently active */
export function isActive(): boolean {
  return _active;
}

/**
 * Start the sleep timer.
 * @param option 5 | 10 | 15 | 30 (minutes) or 'end-of-story'
 * @param getDuration callback returning total story duration in seconds
 * @param getPosition callback returning current playback position in seconds
 */
export function start(
  option: SleepTimerOption,
  _getDuration: () => number,
  _getPosition: () => number,
): void {
  cancel(); // clear any existing timer first

  _active = true;
  useAudioStore.getState().setSleepTimerOption(option);

  if (option === "end-of-story") {
    _queueEndedSub = TrackPlayer.addEventListener(
      Event.PlaybackQueueEnded,
      () => {
        void _beginFade();
      },
    );
    return;
  }

  // Numeric option — set expiry and poll every 5 seconds
  _expiresAt = Date.now() + option * 60_000;
  useAudioStore.getState().setSleepTimerRemaining(option * 60);

  // Countdown display — 1-second ticks
  _countdownInterval = setInterval(() => {
    const remaining = _expiresAt ? Math.max(0, _expiresAt - Date.now()) : 0;
    useAudioStore
      .getState()
      .setSleepTimerRemaining(Math.ceil(remaining / 1000));
  }, 1_000);

  // Main timer check — 5-second polling
  _timerInterval = setInterval(() => {
    if (_expiresAt !== null && Date.now() >= _expiresAt) {
      _clearTimerIntervals();
      void _beginFade();
    }
  }, POLL_INTERVAL_MS);
}

/**
 * Cancel the sleep timer — clears all intervals and restores state.
 */
export function cancel(): void {
  _clearAll();
  void Brightness.setBrightnessAsync(1.0);
  useAudioStore.getState().setSleepTimerOption(null);
  useAudioStore.getState().setSleepTimerRemaining(null);
}

/**
 * Returns remaining milliseconds, or null if inactive.
 */
export function getRemaining(): number | null {
  if (!_active || _expiresAt === null) return null;
  return Math.max(0, _expiresAt - Date.now());
}

// ── Internal ──────────────────────────────────────────────────────────────────

async function _beginFade(): Promise<void> {
  if (_fadeInterval !== null) return; // re-entry guard: ignore if fade already running

  // Request brightness permission once
  if (!_brightnessPermissionGranted) {
    const result = await Brightness.requestPermissionsAsync();
    _brightnessPermissionGranted = result.granted;
  }

  // Guard: cancel() may have been called during the async permission request
  if (!_active) return;

  let step = 0;

  _fadeInterval = setInterval(() => {
    step++;
    const progress = step / FADE_STEPS; // 0 → 1
    const volume = Math.max(0, 1 - progress);
    const brightness = Math.max(0, 1 - progress);

    void AudioService.setNarrationVolume(volume);
    void AudioQueue.setAmbientVolume(volume);

    if (_brightnessPermissionGranted) {
      void Brightness.setBrightnessAsync(brightness);
    }

    if (step >= FADE_STEPS) {
      _clearFadeInterval();
      void AudioService.pause();
      useAudioStore.getState().setSleepTimerOption(null);
      useAudioStore.getState().setSleepTimerRemaining(null);
      _active = false;
    }
  }, FADE_STEP_MS);
}

function _clearTimerIntervals(): void {
  if (_timerInterval !== null) {
    clearInterval(_timerInterval);
    _timerInterval = null;
  }
  if (_countdownInterval !== null) {
    clearInterval(_countdownInterval);
    _countdownInterval = null;
  }
  _expiresAt = null;
}

function _clearFadeInterval(): void {
  if (_fadeInterval !== null) {
    clearInterval(_fadeInterval);
    _fadeInterval = null;
  }
}

function _clearAll(): void {
  _clearTimerIntervals();
  _clearFadeInterval();
  if (_queueEndedSub !== null) {
    _queueEndedSub.remove();
    _queueEndedSub = null;
  }
  _active = false;
}
