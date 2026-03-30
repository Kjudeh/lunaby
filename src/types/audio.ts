export type LoadingState = "idle" | "loading" | "success" | "error";

export type SpeedLevel = 0.75 | 1.0 | 1.25;

export type SleepTimerOption = 5 | 10 | 15 | 30 | "end-of-story";

export interface AudioState {
  status: LoadingState;
  isPlaying: boolean;
  currentStoryId: string | null;
  positionSeconds: number;
  durationSeconds: number;
  speedLevel: SpeedLevel;
  sleepTimerMinutes: number | null;
  sleepTimerOption: SleepTimerOption | null;
  sleepTimerRemainingSeconds: number | null;
  ambientVolume: number; // 0–1
  activeWordIndex: number | null;
}
