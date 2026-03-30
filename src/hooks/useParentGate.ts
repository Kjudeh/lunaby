import * as LocalAuthentication from "expo-local-authentication";
import { MMKV } from "react-native-mmkv";

let _mmkv: MMKV | null = null;
function getMmkv(): MMKV {
  if (!_mmkv) _mmkv = new MMKV({ id: "parent-gate" });
  return _mmkv;
}

const TTL_KEY = "parent_gate_expiry";
const TTL_DURATION_MS = 5 * 60 * 1000; // 5 minutes

async function authenticate(): Promise<boolean> {
  // Fast path: check TTL first
  const expiry = getMmkv().getNumber(TTL_KEY) ?? 0;
  if (Date.now() < expiry) return true;

  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();

    if (!hasHardware || !isEnrolled) {
      // No biometric — attempt device passcode fallback
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Unlock parent controls",
        disableDeviceFallback: false,
      });
      if (result.success) {
        getMmkv().set(TTL_KEY, Date.now() + TTL_DURATION_MS);
        return true;
      }
      return false;
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: "Unlock parent controls",
      fallbackLabel: "Use PIN",
      disableDeviceFallback: false,
    });

    if (result.success) {
      getMmkv().set(TTL_KEY, Date.now() + TTL_DURATION_MS);
      return true;
    }

    return false;
  } catch {
    // No lock screen set up at all — bypass (best-effort security)
    // eslint-disable-next-line no-console
    console.warn("[ParentGate] No lock screen configured — bypassing gate");
    return true;
  }
}

export function useParentGate(): { authenticate: () => Promise<boolean> } {
  return { authenticate };
}

export function useParentGateTTL(): {
  isValid: boolean;
  expiresAt: number | null;
} {
  const expiresAt = getMmkv().getNumber(TTL_KEY) ?? 0;
  return {
    isValid: Date.now() < expiresAt,
    expiresAt,
  };
}
