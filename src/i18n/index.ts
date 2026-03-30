/**
 * i18n — minimal locale/RTL manager for Story 9.7.
 * Applies I18nManager.forceRTL when the active locale is Arabic.
 * Call `applyLocaleRTL(langCode)` from the language selection save flow.
 * A reload (via expo-updates or DevSettings) is required for the RTL change to take effect.
 */
import { I18nManager } from "react-native";

import en from "./en.json";
import ar from "./ar.json";

// P-8: Only en and ar have translation files loaded. Listing unsupported locales
// here implied full i18n support and caused silent English fallbacks for all others.
// Expand this union as translation JSON files are added to this directory.
export type LocaleCode = "en" | "ar";

const RTL_LOCALES: Set<string> = new Set(["ar"]);

const translations: Record<string, Record<string, string>> = { en, ar };

type TranslationKey = keyof typeof en;

/**
 * Apply or remove RTL layout for the given language code.
 * Must be called before the first render; requires an app reload to take effect.
 * Returns true if a reload is needed (RTL state changed).
 */
export function applyLocaleRTL(langCode: string): boolean {
  const shouldBeRTL = RTL_LOCALES.has(langCode);
  if (I18nManager.isRTL !== shouldBeRTL) {
    I18nManager.forceRTL(shouldBeRTL);
    return true; // caller should trigger app reload
  }
  return false;
}

/**
 * Translate a key with optional interpolation values.
 * Falls back to the English string if the locale doesn't have the key.
 */
export function t(
  key: TranslationKey,
  locale: LocaleCode = "en",
  vars?: Record<string, string>,
): string {
  const dict = translations[locale] ?? translations["en"];
  let str = (dict?.[key] ?? translations["en"]?.[key] ?? key) as string;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replace(new RegExp(`\\{\\{${k}\\}\\}`, "g"), v);
    }
  }
  return str;
}

/** Whether the current I18nManager state is RTL. */
export function isRTL(): boolean {
  return I18nManager.isRTL;
}
