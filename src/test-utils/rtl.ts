/**
 * RTL test utilities — Story 9.7.
 * Helpers for testing components under Arabic RTL locale.
 */
import { I18nManager } from "react-native";

/** Force RTL on (call in beforeEach for RTL-specific test suites). */
export function enableRTL(): void {
  I18nManager.forceRTL(true);
}

/** Restore LTR (call in afterEach). */
export function disableRTL(): void {
  I18nManager.forceRTL(false);
}

/** Run a block with RTL enabled, restoring LTR afterwards. */
export async function withRTL(fn: () => void | Promise<void>): Promise<void> {
  enableRTL();
  try {
    await fn();
  } finally {
    disableRTL();
  }
}
