/**
 * SpeedController tests
 */

const _mmkvStore: Record<string, unknown> = {};
jest.mock("react-native-mmkv", () => {
  const mockMmkv = {
    set: jest.fn((key: string, value: unknown) => {
      _mmkvStore[key] = value;
    }),
    getNumber: jest.fn((key: string) => _mmkvStore[key] ?? undefined),
    getString: jest.fn((key: string) => _mmkvStore[key] ?? undefined),
    _store: _mmkvStore,
  };
  return {
    MMKV: jest.fn().mockImplementation(() => mockMmkv),
    __mockMmkv: mockMmkv,
  };
});

jest.mock("react-native-track-player", () => {
  const playerMock = {
    setRate: jest.fn().mockResolvedValue(undefined),
  };
  return { default: playerMock, ...playerMock };
});

import TrackPlayer from "react-native-track-player";

import { useAudioStore } from "@/stores/audioStore";

import * as SpeedController from "../SpeedController";

// eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
const { __mockMmkv: mockMmkv } = require("react-native-mmkv") as {
  __mockMmkv: {
    set: jest.Mock;
    getNumber: jest.Mock;
    getString: jest.Mock;
    _store: Record<string, unknown>;
  };
};

beforeEach(() => {
  jest.clearAllMocks();
  Object.keys(_mmkvStore).forEach((k) => delete _mmkvStore[k]);
  useAudioStore.getState().reset();
});

describe("SpeedController.cycleSpeed()", () => {
  it("advances from 1.0 → 1.25", () => {
    useAudioStore.getState().setSpeed(1.0);
    const next = SpeedController.cycleSpeed();
    expect(next).toBe(1.25);
  });

  it("advances from 1.25 → 0.75 (wrap)", () => {
    useAudioStore.getState().setSpeed(1.25);
    const next = SpeedController.cycleSpeed();
    expect(next).toBe(0.75);
  });

  it("advances from 0.75 → 1.0", () => {
    useAudioStore.getState().setSpeed(0.75);
    const next = SpeedController.cycleSpeed();
    expect(next).toBe(1.0);
  });
});

describe("SpeedController.applySpeed()", () => {
  it("calls TrackPlayer.setRate with the given speed", async () => {
    await SpeedController.applySpeed(0.75);
    expect(TrackPlayer.setRate).toHaveBeenCalledWith(0.75);
  });

  it("updates audioStore.speedLevel", async () => {
    await SpeedController.applySpeed(1.25);
    expect(useAudioStore.getState().state.speedLevel).toBe(1.25);
  });
});

describe("SpeedController.saveSpeed() / loadSpeed()", () => {
  it("saveSpeed writes to MMKV under speed_[childId] key", () => {
    SpeedController.saveSpeed("child-123", 0.75);
    expect(mockMmkv.set).toHaveBeenCalledWith("speed_child-123", 0.75);
  });

  it("loadSpeed returns saved value", () => {
    SpeedController.saveSpeed("child-abc", 1.25);
    mockMmkv.getNumber.mockReturnValueOnce(1.25);
    const speed = SpeedController.loadSpeed("child-abc");
    expect(speed).toBe(1.25);
  });

  it("loadSpeed returns 1.0 when key is absent", () => {
    mockMmkv.getNumber.mockReturnValueOnce(undefined);
    const speed = SpeedController.loadSpeed("child-missing");
    expect(speed).toBe(1.0);
  });

  it("loadSpeed returns 1.0 for out-of-range saved values", () => {
    mockMmkv.getNumber.mockReturnValueOnce(2.5);
    const speed = SpeedController.loadSpeed("child-bad");
    expect(speed).toBe(1.0);
  });
});

describe("SpeedController.restoreForChild()", () => {
  it("applies the loaded speed to TrackPlayer and store", async () => {
    mockMmkv.getNumber.mockReturnValueOnce(0.75);
    await SpeedController.restoreForChild("child-xyz");
    expect(TrackPlayer.setRate).toHaveBeenCalledWith(0.75);
    expect(useAudioStore.getState().state.speedLevel).toBe(0.75);
  });
});
