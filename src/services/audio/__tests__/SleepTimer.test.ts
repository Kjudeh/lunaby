/**
 * SleepTimer service tests
 */

jest.mock("react-native-track-player", () => {
  const listeners: Record<string, (() => void)[]> = {};
  const playerMock = {
    setVolume: jest.fn().mockResolvedValue(undefined),
    addEventListener: jest.fn((event: string, handler: () => void) => {
      if (!listeners[event]) listeners[event] = [];
      listeners[event].push(handler);
      return { remove: jest.fn() };
    }),
    __fireEvent: (event: string) => {
      (listeners[event] ?? []).forEach((h) => h());
    },
  };
  return {
    default: playerMock,
    ...playerMock,
    Event: {
      PlaybackQueueEnded: "playback-queue-ended",
    },
  };
});

jest.mock("expo-brightness", () => ({
  requestPermissionsAsync: jest
    .fn()
    .mockResolvedValue({ status: "granted", granted: true }),
  setBrightnessAsync: jest.fn().mockResolvedValue(undefined),
  getBrightnessAsync: jest.fn().mockResolvedValue(1.0),
}));

jest.mock("@/services/audio/AudioService", () => ({
  pause: jest.fn().mockResolvedValue(undefined),
  setNarrationVolume: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("@/services/audio/AudioQueue", () => ({
  setAmbientVolume: jest.fn().mockResolvedValue(undefined),
}));

import * as Brightness from "expo-brightness";
import TrackPlayer from "react-native-track-player";

import * as AudioService from "@/services/audio/AudioService";
import { useAudioStore } from "@/stores/audioStore";

import * as SleepTimer from "../SleepTimer";

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  useAudioStore.getState().reset();
  SleepTimer.cancel();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("SleepTimer.start() — numeric options", () => {
  it("sets sleepTimerOption in audioStore", () => {
    SleepTimer.start(
      5,
      () => 300,
      () => 0,
    );
    expect(useAudioStore.getState().state.sleepTimerOption).toBe(5);
  });

  it("isActive returns true after start", () => {
    SleepTimer.start(
      10,
      () => 600,
      () => 0,
    );
    expect(SleepTimer.isActive()).toBe(true);
  });

  it("fires _beginFade after the configured minutes elapse", async () => {
    SleepTimer.start(
      5,
      () => 300,
      () => 0,
    );
    // Advance past 5 minutes to trigger the poll interval
    jest.advanceTimersByTime(5 * 60 * 1000 + 5000);
    // Flush the async requestPermissionsAsync inside _beginFade
    await Promise.resolve();
    await Promise.resolve();
    // Advance one fade step so setNarrationVolume is called
    jest.advanceTimersByTime(500);
    expect(AudioService.setNarrationVolume).toHaveBeenCalled();
  });
});

describe("SleepTimer.cancel()", () => {
  it("sets sleepTimerOption to null in audioStore", () => {
    SleepTimer.start(
      15,
      () => 900,
      () => 0,
    );
    SleepTimer.cancel();
    expect(useAudioStore.getState().state.sleepTimerOption).toBeNull();
  });

  it("isActive returns false after cancel", () => {
    SleepTimer.start(
      30,
      () => 1800,
      () => 0,
    );
    SleepTimer.cancel();
    expect(SleepTimer.isActive()).toBe(false);
  });

  it("restores brightness to 1.0 on cancel", () => {
    SleepTimer.start(
      5,
      () => 300,
      () => 0,
    );
    SleepTimer.cancel();
    expect(Brightness.setBrightnessAsync).toHaveBeenCalledWith(1.0);
  });
});

describe("SleepTimer._beginFade()", () => {
  it("reduces narration volume to 0 over 30 seconds (60 steps)", async () => {
    SleepTimer.start(
      5,
      () => 300,
      () => 0,
    );
    // Trigger the timer poll
    jest.advanceTimersByTime(5 * 60 * 1000 + 5000);
    // Flush async requestPermissionsAsync
    await Promise.resolve();
    await Promise.resolve();
    // Run all 60 fade steps
    jest.advanceTimersByTime(30_000);
    await Promise.resolve();
    const calls = (AudioService.setNarrationVolume as jest.Mock).mock.calls;
    const lastCall = calls[calls.length - 1];
    expect(lastCall?.[0]).toBe(0);
  });

  it("calls AudioService.pause() after fade completes", async () => {
    SleepTimer.start(
      5,
      () => 300,
      () => 0,
    );
    jest.advanceTimersByTime(5 * 60 * 1000 + 5000);
    await Promise.resolve();
    await Promise.resolve();
    jest.advanceTimersByTime(30_000);
    await Promise.resolve();
    expect(AudioService.pause).toHaveBeenCalled();
  });

  it("dims brightness progressively during fade", async () => {
    SleepTimer.start(
      5,
      () => 300,
      () => 0,
    );
    jest.advanceTimersByTime(5 * 60 * 1000 + 5000);
    await Promise.resolve();
    await Promise.resolve();
    jest.advanceTimersByTime(30_000);
    await Promise.resolve();
    expect(Brightness.setBrightnessAsync).toHaveBeenCalledWith(
      expect.any(Number),
    );
    // Final brightness step should be 0
    const calls = (Brightness.setBrightnessAsync as jest.Mock).mock.calls;
    const lastArg = calls[calls.length - 1]?.[0] as number;
    expect(lastArg).toBeLessThanOrEqual(0.05);
  });
});

describe("SleepTimer 'end-of-story' option", () => {
  it("starts fade when PlaybackQueueEnded event fires", async () => {
    SleepTimer.start(
      "end-of-story",
      () => 300,
      () => 0,
    );
    expect(TrackPlayer.addEventListener).toHaveBeenCalledWith(
      "playback-queue-ended",
      expect.any(Function),
    );
    // Fire the event
    (
      TrackPlayer as unknown as { __fireEvent: (e: string) => void }
    ).__fireEvent("playback-queue-ended");
    // Flush requestPermissionsAsync
    await Promise.resolve();
    await Promise.resolve();
    // One fade step
    jest.advanceTimersByTime(500);
    expect(AudioService.setNarrationVolume).toHaveBeenCalled();
  });
});

describe("SleepTimer.getRemaining()", () => {
  it("returns approximate remaining ms when active", () => {
    SleepTimer.start(
      5,
      () => 300,
      () => 0,
    );
    // Just started — should be close to 5 minutes
    const remaining = SleepTimer.getRemaining();
    expect(remaining).not.toBeNull();
    expect(remaining!).toBeGreaterThan(4 * 60 * 1000);
  });

  it("returns null when inactive", () => {
    expect(SleepTimer.getRemaining()).toBeNull();
  });
});
