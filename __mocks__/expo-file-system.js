/**
 * Manual Jest mock for expo-file-system (and expo-file-system/legacy).
 * Provides the minimal API surface used by subtitleLoader and DownloadService.
 */
const documentDirectory = "file:///test/";
const cacheDirectory = "file:///cache/";

const getInfoAsync = jest.fn().mockResolvedValue({ exists: false, isDirectory: false });
const readAsStringAsync = jest.fn().mockResolvedValue("");
const writeAsStringAsync = jest.fn().mockResolvedValue(undefined);
const makeDirectoryAsync = jest.fn().mockResolvedValue(undefined);
const deleteAsync = jest.fn().mockResolvedValue(undefined);
const downloadAsync = jest.fn().mockResolvedValue({ status: 200 });
const createDownloadResumable = jest.fn(() => ({
  downloadAsync: jest.fn().mockResolvedValue({ status: 200 }),
  pauseAsync: jest.fn(),
  resumeAsync: jest.fn().mockResolvedValue({ status: 200 }),
}));
const StorageAccessFramework = {
  readDirectoryAsync: jest.fn().mockResolvedValue([]),
};

module.exports = {
  documentDirectory,
  cacheDirectory,
  getInfoAsync,
  readAsStringAsync,
  writeAsStringAsync,
  makeDirectoryAsync,
  deleteAsync,
  downloadAsync,
  createDownloadResumable,
  StorageAccessFramework,
};
