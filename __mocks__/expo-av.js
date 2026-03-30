/**
 * Manual Jest mock for expo-av.
 * The project migrated to react-native-track-player but some legacy tests still
 * reference expo-av. This stub prevents module-not-found errors.
 */
const Sound = {
  createAsync: jest.fn().mockResolvedValue({
    sound: {
      playAsync: jest.fn().mockResolvedValue(undefined),
      pauseAsync: jest.fn().mockResolvedValue(undefined),
      stopAsync: jest.fn().mockResolvedValue(undefined),
      unloadAsync: jest.fn().mockResolvedValue(undefined),
      setPositionAsync: jest.fn().mockResolvedValue(undefined),
      setRateAsync: jest.fn().mockResolvedValue(undefined),
      setOnPlaybackStatusUpdate: jest.fn(),
      getStatusAsync: jest.fn().mockResolvedValue({
        isLoaded: true,
        isPlaying: false,
        positionMillis: 0,
        durationMillis: 60000,
      }),
    },
    status: { isLoaded: true },
  }),
};

module.exports = {
  Audio: {
    Sound,
    setAudioModeAsync: jest.fn().mockResolvedValue(undefined),
    requestPermissionsAsync: jest.fn().mockResolvedValue({ status: "granted" }),
  },
  Video: {},
  ResizeMode: { CONTAIN: "contain", COVER: "cover" },
  AVPlaybackStatus: {},
};
