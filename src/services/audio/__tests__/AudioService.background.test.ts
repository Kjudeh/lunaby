/**
 * AudioService — remote event listener tests (background / lock screen controls)
 */

const _listeners: Record<string, ((event: Record<string, unknown>) => void)[]> =
  {};

jest.mock("react-native-track-player", () => {
  const playerMock = {
    setupPlayer: jest.fn().mockResolvedValue(undefined),
    add: jest.fn().mockResolvedValue(undefined),
    reset: jest.fn().mockResolvedValue(undefined),
    play: jest.fn().mockResolvedValue(undefined),
    pause: jest.fn().mockResolvedValue(undefined),
    seekTo: jest.fn().mockResolvedValue(undefined),
    getProgress: jest
      .fn()
      .mockResolvedValue({ position: 0, duration: 0, buffered: 0 }),
    updateOptions: jest.fn().mockResolvedValue(undefined),
    addEventListener: jest.fn((event, handler) => {
      if (!_listeners[event]) _listeners[event] = [];
      _listeners[event].push(handler);
      return { remove: jest.fn() };
    }),
  };
  return {
    default: playerMock,
    ...playerMock,
    Event: {
      PlaybackState: "playback-state",
      PlaybackProgressUpdated: "playback-progress-updated",
      RemotePlay: "remote-play",
      RemotePause: "remote-pause",
      RemoteStop: "remote-stop",
      RemoteSeek: "remote-seek",
      RemoteNext: "remote-next",
      RemotePrevious: "remote-previous",
    },
    State: {
      Playing: "playing",
      Paused: "paused",
      Ready: "ready",
      Stopped: "stopped",
    },
    Capability: {
      Play: "play",
      Pause: "pause",
      Stop: "stop",
      SeekTo: "seek-to",
      SkipToNext: "skip-to-next",
      SkipToPrevious: "skip-to-previous",
    },
  };
});

jest.mock("expo-file-system/legacy", () => ({
  documentDirectory: "file:///documents/",
  getInfoAsync: jest.fn().mockResolvedValue({ exists: true }),
}));

jest.mock("expo-sqlite", () => ({
  openDatabaseAsync: jest.fn().mockResolvedValue({
    execAsync: jest.fn().mockResolvedValue(undefined),
    runAsync: jest.fn().mockResolvedValue({ changes: 1 }),
  }),
}));

jest.mock("@/stores/libraryStore", () => ({
  useLibraryStore: {
    getState: jest.fn().mockReturnValue({
      state: { downloadStates: {} },
    }),
  },
}));

jest.mock("@/services/download/cdn", () => ({
  getStoryAssetUrl: jest.fn(
    (storyId: string) => `https://cdn.example.com/stories/${storyId}/audio_en.aac`,
  ),
}));

import TrackPlayer, { State } from "react-native-track-player";

import { useAudioStore } from "@/stores/audioStore";

import * as AudioService from "../AudioService";

function fireEvent(event: string, payload: Record<string, unknown> = {}): void {
  (_listeners[event] ?? []).forEach((h) => h(payload));
}

beforeEach(async () => {
  // Clear listeners
  Object.keys(_listeners).forEach((k) => delete _listeners[k]);
  jest.clearAllMocks();
  useAudioStore.getState().reset();
  AudioService.resetSetupState();
  await AudioService.setup();
});

describe("Remote play / pause / stop events", () => {
  it("RemotePlay event calls play() and sets isPlaying=true in store", async () => {
    fireEvent("remote-play");
    // Give microtasks a tick
    await Promise.resolve();
    expect(TrackPlayer.play).toHaveBeenCalled();
    expect(useAudioStore.getState().state.isPlaying).toBe(true);
  });

  it("RemotePause event calls pause() and sets isPlaying=false in store", async () => {
    // Start playing first
    useAudioStore.getState().setPlaying(true);
    fireEvent("remote-pause");
    await Promise.resolve();
    expect(TrackPlayer.pause).toHaveBeenCalled();
    expect(useAudioStore.getState().state.isPlaying).toBe(false);
  });

  it("RemoteStop event calls pause() and sets isPlaying=false in store", async () => {
    useAudioStore.getState().setPlaying(true);
    fireEvent("remote-stop");
    await Promise.resolve();
    expect(TrackPlayer.pause).toHaveBeenCalled();
    expect(useAudioStore.getState().state.isPlaying).toBe(false);
  });
});

describe("RemoteSeek event", () => {
  it("calls seekTo() with the correct position", async () => {
    fireEvent("remote-seek", { position: 37.5 });
    await Promise.resolve();
    expect(TrackPlayer.seekTo).toHaveBeenCalledWith(37.5);
    expect(useAudioStore.getState().state.positionSeconds).toBe(37.5);
  });
});

describe("PlaybackState event mapping", () => {
  it("State.Playing maps to isPlaying=true", () => {
    fireEvent("playback-state", { state: State.Playing });
    expect(useAudioStore.getState().state.isPlaying).toBe(true);
  });

  it("State.Paused maps to isPlaying=false", () => {
    useAudioStore.getState().setPlaying(true);
    fireEvent("playback-state", { state: State.Paused });
    expect(useAudioStore.getState().state.isPlaying).toBe(false);
  });
});

describe("RemotePrevious / RemoteNext events", () => {
  it("RemotePrevious restarts playback (seekTo 0)", async () => {
    fireEvent("remote-previous");
    await Promise.resolve();
    expect(TrackPlayer.seekTo).toHaveBeenCalledWith(0);
  });

  it("RemoteNext is a no-op (does not seek or error)", async () => {
    expect(() => fireEvent("remote-next")).not.toThrow();
    await Promise.resolve();
    expect(TrackPlayer.seekTo).not.toHaveBeenCalled();
  });
});
