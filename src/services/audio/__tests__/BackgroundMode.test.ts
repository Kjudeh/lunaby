/**
 * BackgroundMode tests
 */

jest.mock("react-native-track-player", () => {
  const playerMock = {
    updateOptions: jest.fn().mockResolvedValue(undefined),
  };
  return {
    default: playerMock,
    ...playerMock,
    Capability: {
      Play: "play",
      Pause: "pause",
      Stop: "stop",
      SeekTo: "seek-to",
      SkipToNext: "skip-to-next",
      SkipToPrevious: "skip-to-previous",
    },
    AppKilledPlaybackBehavior: {
      StopPlaybackAndRemoveNotification: "stop-and-remove",
    },
  };
});

import TrackPlayer, {
  AppKilledPlaybackBehavior,
  Capability,
} from "react-native-track-player";

import * as BackgroundMode from "../BackgroundMode";

beforeEach(() => {
  jest.clearAllMocks();
});

describe("BackgroundMode.enable()", () => {
  it("calls TrackPlayer.updateOptions with full capability set", async () => {
    await BackgroundMode.enable();

    expect(TrackPlayer.updateOptions).toHaveBeenCalledTimes(1);
    const opts = (TrackPlayer.updateOptions as jest.Mock).mock.calls[0][0];

    expect(opts.capabilities).toEqual(
      expect.arrayContaining([
        Capability.Play,
        Capability.Pause,
        Capability.Stop,
        Capability.SeekTo,
        Capability.SkipToNext,
        Capability.SkipToPrevious,
      ]),
    );
  });

  it("includes notificationCapabilities with Play and Pause", async () => {
    await BackgroundMode.enable();

    const opts = (TrackPlayer.updateOptions as jest.Mock).mock.calls[0][0];
    expect(opts.notificationCapabilities).toEqual(
      expect.arrayContaining([Capability.Play, Capability.Pause]),
    );
  });

  it("sets android appKilledPlaybackBehavior to stop and remove notification", async () => {
    await BackgroundMode.enable();

    const opts = (TrackPlayer.updateOptions as jest.Mock).mock.calls[0][0];
    expect(opts.android?.appKilledPlaybackBehavior).toBe(
      AppKilledPlaybackBehavior.StopPlaybackAndRemoveNotification,
    );
  });
});

describe("BackgroundMode.disable()", () => {
  it("calls TrackPlayer.updateOptions with empty capabilities", async () => {
    await BackgroundMode.disable();

    expect(TrackPlayer.updateOptions).toHaveBeenCalledTimes(1);
    const opts = (TrackPlayer.updateOptions as jest.Mock).mock.calls[0][0];
    expect(opts.capabilities).toEqual([]);
    expect(opts.notificationCapabilities).toEqual([]);
    expect(opts.compactCapabilities).toEqual([]);
  });
});
