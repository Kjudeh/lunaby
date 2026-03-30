/**
 * DownloadService tests
 */

jest.mock("expo-network", () => ({
  getNetworkStateAsync: jest.fn(),
  NetworkStateType: { WIFI: "WIFI", CELLULAR: "CELLULAR", NONE: "NONE" },
}));

jest.mock("expo-file-system/legacy", () => ({
  documentDirectory: "file:///documents/",
  makeDirectoryAsync: jest.fn(),
  createDownloadResumable: jest.fn(),
  getInfoAsync: jest.fn(),
  deleteAsync: jest.fn(),
  writeAsStringAsync: jest.fn(),
}));

jest.mock("@/stores/libraryStore", () => ({
  useLibraryStore: {
    getState: jest.fn(),
  },
}));

jest.mock("expo-sqlite", () => ({
  openDatabaseAsync: jest.fn().mockResolvedValue({
    execAsync: jest.fn().mockResolvedValue(undefined),
    runAsync: jest.fn().mockResolvedValue({ changes: 1 }),
  }),
}));

jest.mock("expo-haptics", () => ({
  impactAsync: jest.fn().mockResolvedValue(undefined),
  ImpactFeedbackStyle: { Medium: "Medium" },
}));

import * as FileSystem from "expo-file-system/legacy";
import * as Network from "expo-network";

import { useLibraryStore } from "@/stores/libraryStore";

import * as DownloadService from "./DownloadService";

process.env["EXPO_PUBLIC_CDN_URL"] = "https://cdn.example.com";

// Typed helpers
function getFs() {
  return jest.requireMock("expo-file-system/legacy") as {
    makeDirectoryAsync: jest.Mock;
    createDownloadResumable: jest.Mock;
    getInfoAsync: jest.Mock;
    deleteAsync: jest.Mock;
    writeAsStringAsync: jest.Mock;
  };
}

function getNetwork() {
  return jest.requireMock("expo-network") as {
    getNetworkStateAsync: jest.Mock;
  };
}

function mockStore(downloadStates: Record<string, string> = {}) {
  const setDownloadState = jest.fn();
  const setDownloadProgress = jest.fn();
  (useLibraryStore.getState as jest.Mock).mockReturnValue({
    state: { downloadStates },
    setDownloadState,
    setDownloadProgress,
  });
  return { setDownloadState, setDownloadProgress };
}

const mockResumable = { downloadAsync: jest.fn() };

beforeEach(() => {
  jest.clearAllMocks();
  getFs().makeDirectoryAsync.mockResolvedValue(undefined);
  getFs().deleteAsync.mockResolvedValue(undefined);
  getFs().writeAsStringAsync.mockResolvedValue(undefined);
  getFs().getInfoAsync.mockResolvedValue({ exists: false });
  getFs().createDownloadResumable.mockReturnValue(mockResumable);
  mockResumable.downloadAsync.mockResolvedValue({
    status: 200,
    uri: "file:///x",
  });
  getNetwork().getNetworkStateAsync.mockResolvedValue({
    type: "CELLULAR",
    isConnected: true,
  });
  mockStore();
});

describe("DownloadService.downloadStory()", () => {
  it("sets download state to downloading then downloaded on success", async () => {
    const { setDownloadState } = mockStore();
    await DownloadService.downloadStory("s1");
    expect(setDownloadState).toHaveBeenCalledWith("s1", "downloading");
    expect(setDownloadState).toHaveBeenCalledWith("s1", "downloaded");
  });

  it("creates the story directory before downloading", async () => {
    mockStore();
    await DownloadService.downloadStory("s1");
    expect(getFs().makeDirectoryAsync).toHaveBeenCalledWith(
      expect.stringContaining("lunaby/stories/s1"),
      { intermediates: true },
    );
  });

  it("calls cleanupPartialDownload and sets error state on file failure", async () => {
    const { setDownloadState } = mockStore();
    getFs().createDownloadResumable.mockReturnValue({
      downloadAsync: jest.fn().mockResolvedValue({ status: 404 }),
    });
    getFs().getInfoAsync.mockResolvedValue({ exists: true });
    await DownloadService.downloadStory("s1");
    expect(setDownloadState).toHaveBeenCalledWith("s1", "error");
    expect(getFs().deleteAsync).toHaveBeenCalled();
  });

  it("skips download if story is already downloaded", async () => {
    mockStore({ s1: "downloaded" });
    await DownloadService.downloadStory("s1");
    expect(getFs().createDownloadResumable).not.toHaveBeenCalled();
  });

  it("updates progress during download", async () => {
    const { setDownloadProgress } = mockStore();
    type ProgressCb = (p: {
      totalBytesWritten: number;
      totalBytesExpectedToWrite: number;
    }) => void;
    let capturedCb: ProgressCb | null = null;
    getFs().createDownloadResumable.mockImplementation(
      (_url: unknown, _path: unknown, _opts: unknown, cb: ProgressCb) => {
        capturedCb = cb;
        return mockResumable;
      },
    );
    await DownloadService.downloadStory("s1");
    (capturedCb as ProgressCb | null)?.({
      totalBytesWritten: 50,
      totalBytesExpectedToWrite: 100,
    });
    expect(setDownloadProgress).toHaveBeenCalledWith("s1", 0.5);
  });
});

describe("DownloadService.autoDownloadTonightStory()", () => {
  it("skips auto-download on cellular", async () => {
    getNetwork().getNetworkStateAsync.mockResolvedValue({
      type: "CELLULAR",
      isConnected: true,
    });
    mockStore();
    await DownloadService.autoDownloadTonightStory("s1");
    expect(getFs().createDownloadResumable).not.toHaveBeenCalled();
  });

  it("triggers download on WiFi", async () => {
    getNetwork().getNetworkStateAsync.mockResolvedValue({
      type: "WIFI",
      isConnected: true,
    });
    const { setDownloadState } = mockStore();
    await DownloadService.autoDownloadTonightStory("s1");
    expect(setDownloadState).toHaveBeenCalledWith("s1", "downloading");
  });

  it("skips if story already downloaded", async () => {
    getNetwork().getNetworkStateAsync.mockResolvedValue({
      type: "WIFI",
      isConnected: true,
    });
    mockStore({ s1: "downloaded" });
    await DownloadService.autoDownloadTonightStory("s1");
    expect(getFs().createDownloadResumable).not.toHaveBeenCalled();
  });
});

describe("DownloadService.cleanupPartialDownload()", () => {
  it("deletes directory if it exists", async () => {
    getFs().getInfoAsync.mockResolvedValue({ exists: true });
    await DownloadService.cleanupPartialDownload("s1");
    expect(getFs().deleteAsync).toHaveBeenCalledWith(
      expect.stringContaining("lunaby/stories/s1"),
      { idempotent: true },
    );
  });

  it("does nothing if directory does not exist", async () => {
    getFs().getInfoAsync.mockResolvedValue({ exists: false });
    await DownloadService.cleanupPartialDownload("s1");
    expect(getFs().deleteAsync).not.toHaveBeenCalled();
  });
});

// Suppress unused import warnings — FileSystem and Network are needed for type reference
void FileSystem;
void Network;
