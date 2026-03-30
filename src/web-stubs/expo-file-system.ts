/**
 * Web stub for expo-file-system (and expo-file-system/legacy).
 * File system access is not available in browsers.
 * All operations are no-ops / return safe defaults so the app doesn't crash.
 * Downloads are not supported on web — the app should hide download UI in that case.
 */

export const documentDirectory: string | null = null;
export const cacheDirectory: string | null = null;
export const bundleDirectory: string | null = null;

export interface FileInfo {
  exists: boolean;
  isDirectory: boolean;
  uri: string;
  size?: number;
  modificationTime?: number;
}

export async function getInfoAsync(
  _fileUri: string,
  _options?: { md5?: boolean; size?: boolean },
): Promise<FileInfo> {
  return { exists: false, isDirectory: false, uri: _fileUri };
}

export async function readAsStringAsync(
  _fileUri: string,
  _options?: unknown,
): Promise<string> {
  return "";
}

export async function writeAsStringAsync(
  _fileUri: string,
  _contents: string,
  _options?: unknown,
): Promise<void> {}

export async function deleteAsync(
  _fileUri: string,
  _options?: { idempotent?: boolean },
): Promise<void> {}

export async function moveAsync(_options: {
  from: string;
  to: string;
}): Promise<void> {}

export async function copyAsync(_options: {
  from: string;
  to: string;
}): Promise<void> {}

export async function makeDirectoryAsync(
  _fileUri: string,
  _options?: { intermediates?: boolean },
): Promise<void> {}

export async function readDirectoryAsync(
  _fileUri: string,
): Promise<string[]> {
  return [];
}

export async function downloadAsync(
  _uri: string,
  _fileUri: string,
  _options?: unknown,
): Promise<{ uri: string; status: number; headers: Record<string, string> }> {
  return { uri: _fileUri, status: 200, headers: {} };
}

export function createDownloadResumable(
  _uri: string,
  _fileUri: string,
  _options?: unknown,
  _progressCallback?: (progress: {
    totalBytesWritten: number;
    totalBytesExpectedToWrite: number;
  }) => void,
) {
  return {
    async downloadAsync() {
      return { uri: _fileUri, status: 200, headers: {} };
    },
    async pauseAsync() {},
    async resumeAsync() {
      return { uri: _fileUri, status: 200, headers: {} };
    },
    async cancelAsync() {},
    savable() {
      return { url: _uri, fileUri: _fileUri, options: {}, resumeData: "" };
    },
  };
}

export async function uploadAsync(
  _url: string,
  _fileUri: string,
  _options?: unknown,
): Promise<{ status: number; body: string; headers: Record<string, string> }> {
  return { status: 200, body: "", headers: {} };
}

export async function getFreeDiskStorageAsync(): Promise<number> {
  return 0;
}

export async function getTotalDiskCapacityAsync(): Promise<number> {
  return 0;
}

// EncodingType enum used by some callers
export const EncodingType = {
  UTF8: "utf8",
  Base64: "base64",
} as const;
