/**
 * Web stub for expo-brightness.
 * Brightness control is not available in browsers — all calls are no-ops.
 */

export async function getBrightnessAsync(): Promise<number> {
  return 1.0;
}

export async function setBrightnessAsync(_brightness: number): Promise<void> {
  // no-op on web
}

export async function requestPermissionsAsync(): Promise<{ granted: boolean }> {
  return { granted: true };
}

export async function getPermissionsAsync(): Promise<{ granted: boolean }> {
  return { granted: true };
}

export const BrightnessMode = { AUTOMATIC: 0, MANUAL: 1 };

export async function getBrightnessModeAsync(): Promise<number> {
  return BrightnessMode.MANUAL;
}

export async function setBrightnessModeAsync(_mode: number): Promise<void> {
  // no-op on web
}
