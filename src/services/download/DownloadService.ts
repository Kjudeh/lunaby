/**
 * DownloadService — downloads story packages to device storage for offline playback.
 *
 * Package path: <documentDirectory>/lunaby/stories/<storyId>/
 * Completion sentinel: metadata.json (last file written)
 */
import * as FileSystem from "expo-file-system/legacy";
import * as Network from "expo-network";
import * as SQLite from "expo-sqlite";

import { useLibraryStore } from "@/stores/libraryStore";
import { useProfileStore } from "@/stores";

import { getStoryAssetUrl } from "./cdn";
import { runEviction } from "./StorageManager";

// Files downloaded for every story package (in order)
const PACKAGE_ASSETS: Array<Parameters<typeof getStoryAssetUrl>[1]> = [
  "audio",
  "timings",
  "subtitles",
];

const ILLUSTRATION_COUNT = 3; // default; in future derive from story metadata

function storyDir(storyId: string): string {
  return `${
    FileSystem.documentDirectory ?? "file:///"
  }lunaby/stories/${storyId}/`;
}

function storyFilePath(storyId: string, filename: string): string {
  return `${storyDir(storyId)}${filename}`;
}

function assetFilename(
  assetType: Parameters<typeof getStoryAssetUrl>[1],
  opts: { language?: string; illustrationIndex?: number } = {},
): string {
  const lang = opts.language ?? "en";
  switch (assetType) {
    case "audio":
      return `audio_${lang}.aac`;
    case "timings":
      return `timings_${lang}.json`;
    case "subtitles":
      return `subtitles_${lang}.json`;
    case "illustration":
      return `illustration_${String(opts.illustrationIndex ?? 1).padStart(
        2,
        "0",
      )}.webp`;
    case "metadata":
      return "metadata.json";
  }
}

export async function cleanupPartialDownload(storyId: string): Promise<void> {
  const dir = storyDir(storyId);
  const info = await FileSystem.getInfoAsync(dir);
  if (info.exists) {
    await FileSystem.deleteAsync(dir, { idempotent: true });
  }
}

export function getDownloadProgress(storyId: string): number | null {
  const progress = useLibraryStore.getState().state.downloadProgress[storyId];
  return progress ?? null;
}

async function downloadFile(
  storyId: string,
  cdnUrl: string,
  localPath: string,
): Promise<void> {
  const { setDownloadProgress } = useLibraryStore.getState();
  const resumable = FileSystem.createDownloadResumable(
    cdnUrl,
    localPath,
    {},
    (progress) => {
      if (progress.totalBytesExpectedToWrite > 0) {
        setDownloadProgress(
          storyId,
          progress.totalBytesWritten / progress.totalBytesExpectedToWrite,
        );
      }
    },
  );
  const result = await resumable.downloadAsync();
  if (!result || result.status !== 200) {
    throw new Error(
      `Download failed for ${cdnUrl} (status ${result?.status ?? "null"})`,
    );
  }
}

export async function downloadStory(storyId: string): Promise<void> {
  const store = useLibraryStore.getState();
  const currentState = store.state.downloadStates[storyId];
  if (currentState === "downloaded" || currentState === "downloading") return;

  store.setDownloadState(storyId, "downloading");
  // P-4: Reset progress before starting so stale % is never shown
  store.setDownloadProgress(storyId, 0);

  try {
    const dir = storyDir(storyId);
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });

    // Download core assets
    for (const assetType of PACKAGE_ASSETS) {
      const url = getStoryAssetUrl(storyId, assetType, { language: "en" });
      const filename = assetFilename(assetType, { language: "en" });
      await downloadFile(storyId, url, storyFilePath(storyId, filename));
    }

    // Download illustrations
    for (let i = 1; i <= ILLUSTRATION_COUNT; i++) {
      const url = getStoryAssetUrl(storyId, "illustration", {
        illustrationIndex: i,
      });
      const filename = assetFilename("illustration", { illustrationIndex: i });
      await downloadFile(storyId, url, storyFilePath(storyId, filename));
    }

    // Write metadata.json last — completion sentinel
    const metaUrl = getStoryAssetUrl(storyId, "metadata");
    await downloadFile(
      storyId,
      metaUrl,
      storyFilePath(storyId, "metadata.json"),
    );

    useLibraryStore.getState().setDownloadState(storyId, "downloaded");

    // P-1: Persist is_downloaded flag to SQLite so orphan cleanup and eviction work correctly
    try {
      const db = await SQLite.openDatabaseAsync("lunaby.db");
      await db.runAsync("UPDATE stories SET is_downloaded = 1 WHERE id = ?", [storyId]);
    } catch {
      // Non-fatal — store state already reflects downloaded; SQLite will be corrected on next sync
    }

    // P-2: Fire-and-forget eviction using the active child's profileId
    const profileId =
      useProfileStore.getState().state.activeChild?.id ?? "";
    runEviction(profileId).catch((err: unknown) =>
      console.warn("[StorageManager] post-download eviction failed:", err),
    );
  } catch {
    await cleanupPartialDownload(storyId);
    useLibraryStore.getState().setDownloadState(storyId, "error");
  }
}

export async function autoDownloadTonightStory(storyId: string): Promise<void> {
  const state = await Network.getNetworkStateAsync();
  // P-5: Also check isInternetReachable so captive portals don't trigger downloads
  if (
    state.type !== Network.NetworkStateType.WIFI ||
    !state.isConnected ||
    state.isInternetReachable === false
  ) {
    return;
  }

  const currentState = useLibraryStore.getState().state.downloadStates[storyId];
  if (currentState === "downloaded") return;

  await downloadStory(storyId);
}

export function cancelDownload(_storyId: string): void {
  // expo-file-system DownloadResumable.pauseAsync() would be called here.
  // For now this is a no-op placeholder — full cancel support is in Story 5.2.
}
