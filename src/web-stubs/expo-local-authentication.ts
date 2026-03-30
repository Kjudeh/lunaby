/**
 * Web stub for expo-local-authentication.
 * No biometric hardware on web — auto-grants the parent gate so the app
 * remains navigable during development and testing.
 */

export async function hasHardwareAsync(): Promise<boolean> {
  return false;
}

export async function isEnrolledAsync(): Promise<boolean> {
  return false;
}

export async function authenticateAsync(
  _options?: Record<string, unknown>,
): Promise<{ success: boolean }> {
  // Bypass biometric gate on web — dev/testing only
  return { success: true };
}

export async function supportedAuthenticationTypesAsync(): Promise<number[]> {
  return [];
}

export const AuthenticationType = {
  FINGERPRINT: 1,
  FACIAL_RECOGNITION: 2,
  IRIS: 3,
} as const;

export const SecurityLevel = {
  NONE: 0,
  SECRET: 1,
  BIOMETRIC_WEAK: 2,
  BIOMETRIC_STRONG: 3,
} as const;
