import { create } from "zustand";
import { immer } from "zustand/middleware/immer";

import type { AudioState, SleepTimerOption, SpeedLevel } from "@/types/audio";

interface AudioStore {
  state: AudioState;
  setState: (updater: (draft: AudioState) => void) => void;
  // Named actions (AC: #5)
  setPlaying: (isPlaying: boolean) => void;
  setPosition: (positionSeconds: number) => void;
  setDuration: (durationSeconds: number) => void;
  setStoryId: (storyId: string | null) => void;
  setSpeed: (speed: SpeedLevel) => void;
  setSleepTimer: (minutes: number | null) => void;
  setSleepTimerOption: (option: SleepTimerOption | null) => void;
  setSleepTimerRemaining: (seconds: number | null) => void;
  setAmbientVolume: (volume: number) => void;
  reset: () => void;
}

const defaultAudioState: AudioState = {
  status: "idle",
  isPlaying: false,
  currentStoryId: null,
  positionSeconds: 0,
  durationSeconds: 0,
  speedLevel: 1.0,
  sleepTimerMinutes: null,
  sleepTimerOption: null,
  sleepTimerRemainingSeconds: null,
  ambientVolume: 0.4,
  activeWordIndex: null,
};

export const useAudioStore = create<AudioStore>()(
  immer((set) => ({
    state: defaultAudioState,
    setState: (updater) =>
      set((store) => {
        updater(store.state);
      }),
    setPlaying: (isPlaying) =>
      set((store) => {
        store.state.isPlaying = isPlaying;
      }),
    setPosition: (positionSeconds) =>
      set((store) => {
        store.state.positionSeconds = positionSeconds;
      }),
    setDuration: (durationSeconds) =>
      set((store) => {
        store.state.durationSeconds = durationSeconds;
      }),
    setStoryId: (storyId) =>
      set((store) => {
        store.state.currentStoryId = storyId;
      }),
    setSpeed: (speed) =>
      set((store) => {
        store.state.speedLevel = speed;
      }),
    setSleepTimer: (minutes) =>
      set((store) => {
        store.state.sleepTimerMinutes = minutes;
      }),
    setSleepTimerOption: (option) =>
      set((store) => {
        store.state.sleepTimerOption = option;
      }),
    setSleepTimerRemaining: (seconds) =>
      set((store) => {
        store.state.sleepTimerRemainingSeconds = seconds;
      }),
    setAmbientVolume: (volume) =>
      set((store) => {
        store.state.ambientVolume = volume;
      }),
    reset: () =>
      set((store) => {
        store.state = defaultAudioState;
      }),
  })),
);
