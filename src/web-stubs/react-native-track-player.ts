/**
 * Web stub for react-native-track-player.
 * Audio playback is not supported on web — all methods are no-ops.
 */

export enum Capability {
  Play = 0,
  Pause = 1,
  Stop = 2,
  SeekTo = 3,
  Skip = 4,
  SkipToNext = 5,
  SkipToPrevious = 6,
}

export enum State {
  None = "none",
  Ready = "ready",
  Playing = "playing",
  Paused = "paused",
  Stopped = "stopped",
  Buffering = "buffering",
  Loading = "loading",
}

export enum Event {
  PlaybackState = "playback-state",
  PlaybackError = "playback-error",
  PlaybackQueueEnded = "playback-queue-ended",
  PlaybackTrackChanged = "playback-track-changed",
  RemotePlay = "remote-play",
  RemotePause = "remote-pause",
  RemoteStop = "remote-stop",
  RemoteSeek = "remote-seek",
  RemoteNext = "remote-next",
  RemotePrevious = "remote-previous",
}

export enum AppKilledPlaybackBehavior {
  ContinuePlayback = 0,
  StopPlaybackAndRemoveNotification = 1,
  PausePlayback = 2,
}

const noopSub = { remove: () => {} };

const TrackPlayer = {
  setupPlayer: async () => {},
  add: async () => {},
  play: async () => {},
  pause: async () => {},
  stop: async () => {},
  reset: async () => {},
  skip: async () => {},
  skipToNext: async () => {},
  skipToPrevious: async () => {},
  seekTo: async () => {},
  setRate: async () => {},
  getState: async () => State.None,
  getPosition: async () => 0,
  getDuration: async () => 0,
  getActiveTrack: async () => null,
  updateOptions: async () => {},
  addEventListener: (_event: Event, _handler: () => void) => noopSub,
};

export default TrackPlayer;
