/**
 * AudioService tests
 * - setup() idempotency
 * - loadStory() resolves correct file path
 * - play/pause toggle updates audioStore
 */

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
    addEventListener: jest.fn().mockReturnValue({ remove: jest.fn() }),
    updateOptions: jest.fn().mockResolvedValue(undefined),
  };
  return {
    default: playerMock,
    ...playerMock,
    Event: {
      PlaybackState: "playback-state",
      PlaybackProgressUpdated: "playback-progress-updated",
    },
    State: { Playing: "playing", Paused: "paused", Ready: "ready" },
    Capability: {
      Play: "play",
      Pause: "pause",
      SeekTo: "seek-to",
    },
  };
});

jest.mock("expo-file-system/legacy", () => ({
  documentDirectory: "file:///documents/",
  getInfoAsync: jest.fn().mockResolvedValue({ exists: true }),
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
    (storyId: string, _type: string, opts?: { language?: string }) =>
      `https://cdn.example.com/stories/${storyId}/audio_${opts?.language ?? "en"}.aac`,
  ),
}));

function getLibraryStore() {
  return jest.requireMock("@/stores/libraryStore") as {
    useLibraryStore: { getState: jest.Mock };
  };
}

import * as FileSystem from "expo-file-system/legacy";
import TrackPlayer from "react-native-track-player";

import { useAudioStore } from "@/stores/audioStore";

import * as AudioService from "../AudioService";

// Reset store and setup state between tests
beforeEach(() => {
  jest.clearAllMocks();
  useAudioStore.getState().reset();
  AudioService.resetSetupState();
});

describe("AudioService.setup()", () => {
  it("calls TrackPlayer.setupPlayer on first call", async () => {
    await AudioService.setup();
    expect(TrackPlayer.setupPlayer).toHaveBeenCalledTimes(1);
  });

  it("is idempotent — second call does not call setupPlayer again", async () => {
    await AudioService.setup();
    await AudioService.setup();
    expect(TrackPlayer.setupPlayer).toHaveBeenCalledTimes(1);
  });
});

describe("AudioService.loadStory()", () => {
  it("adds a track with the correct local file URI", async () => {
    await AudioService.setup();
    await AudioService.loadStory("sleepy-fox");

    expect(TrackPlayer.add).toHaveBeenCalledWith(
      expect.objectContaining({
        url: expect.stringContaining("sleepy-fox"),
      }),
    );
  });

  it("sets currentStoryId in audioStore", async () => {
    await AudioService.setup();
    await AudioService.loadStory("sleepy-fox");

    expect(useAudioStore.getState().state.currentStoryId).toBe("sleepy-fox");
  });
});

describe("AudioService.play() / pause()", () => {
  beforeEach(async () => {
    await AudioService.setup();
    await AudioService.loadStory("test-story");
  });

  it("play() calls TrackPlayer.play and sets isPlaying=true in store", async () => {
    await AudioService.play();
    expect(TrackPlayer.play).toHaveBeenCalledTimes(1);
    expect(useAudioStore.getState().state.isPlaying).toBe(true);
  });

  it("pause() calls TrackPlayer.pause and sets isPlaying=false in store", async () => {
    await AudioService.play();
    await AudioService.pause();
    expect(TrackPlayer.pause).toHaveBeenCalledTimes(1);
    expect(useAudioStore.getState().state.isPlaying).toBe(false);
  });
});

describe("AudioService.seekTo()", () => {
  it("calls TrackPlayer.seekTo with the given position", async () => {
    await AudioService.setup();
    await AudioService.seekTo(42);
    expect(TrackPlayer.seekTo).toHaveBeenCalledWith(42);
  });
});

describe("AudioService file path resolution", () => {
  it("uses local file path when story is downloaded", async () => {
    const fs = jest.requireMock("expo-file-system/legacy") as {
      getInfoAsync: jest.Mock;
    };
    fs.getInfoAsync.mockResolvedValue({ exists: true });
    getLibraryStore().useLibraryStore.getState.mockReturnValue({
      state: { downloadStates: { "another-story": "downloaded" } },
    });

    await AudioService.setup();
    await AudioService.loadStory("another-story");

    const call = (TrackPlayer.add as jest.Mock).mock.calls[0][0];
    expect(call.url).toContain(FileSystem.documentDirectory ?? "");
    expect(call.url).toContain("another-story");
  });
});

describe("AudioService.resolveAudioPath()", () => {
  function getFs() {
    return jest.requireMock("expo-file-system/legacy") as {
      getInfoAsync: jest.Mock;
    };
  }

  it("returns local file path when file exists and story is downloaded", async () => {
    getFs().getInfoAsync.mockResolvedValue({ exists: true });
    getLibraryStore().useLibraryStore.getState.mockReturnValue({
      state: { downloadStates: { s1: "downloaded" } },
    });
    const path = await AudioService.resolveAudioPath("s1");
    expect(path).toContain("s1");
    expect(path).toContain("audio_en.aac");
    expect(path).not.toContain("https://");
  });

  it("returns CDN URL when file does not exist locally", async () => {
    getFs().getInfoAsync.mockResolvedValue({ exists: false });
    const path = await AudioService.resolveAudioPath("s1");
    expect(path).toContain("https://cdn.example.com");
    expect(path).toContain("s1");
  });

  it("returns CDN URL when story is not marked as downloaded", async () => {
    getFs().getInfoAsync.mockResolvedValue({ exists: true });
    getLibraryStore().useLibraryStore.getState.mockReturnValue({
      state: { downloadStates: { s1: "idle" } },
    });
    const path = await AudioService.resolveAudioPath("s1");
    expect(path).toContain("https://cdn.example.com");
  });

  it("respects language parameter", async () => {
    getFs().getInfoAsync.mockResolvedValue({ exists: false });
    const path = await AudioService.resolveAudioPath("s1", "fr");
    expect(path).toContain("fr");
  });
});
