/**
 * LanguageSchedulerService — resolves tonight's story language from the
 * child's language calendar (Story 9.6).
 *
 * Fallback chain:
 *   tonight_override → language_calendar[todayKey] → child.language → 'en'
 */
import { supabase } from "@/lib/supabase";

export type DayKey = "sun" | "mon" | "tue" | "wed" | "thu" | "fri" | "sat";

export interface LanguageCalendar {
  sun?: string;
  mon?: string;
  tue?: string;
  wed?: string;
  thu?: string;
  fri?: string;
  sat?: string;
}

export type CalendarPreset = "english_only" | "70_30" | "50_50" | "custom";

const DAY_KEYS: DayKey[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

/** Get today's day key using local device time. */
export function todayKey(): DayKey {
  return DAY_KEYS[new Date().getDay()] ?? "sun";
}

/**
 * Build a LanguageCalendar from a preset.
 * langA = primary, langB = secondary (e.g. "en", "es").
 */
export function buildPreset(
  preset: CalendarPreset,
  langA: string,
  langB: string,
): LanguageCalendar {
  switch (preset) {
    case "english_only":
      return { sun: langA, mon: langA, tue: langA, wed: langA, thu: langA, fri: langA, sat: langA };
    case "70_30":
      // Mon–Fri = langA (5 days), Sat–Sun = langB (2 days) ≈ 70/30
      return { sun: langB, mon: langA, tue: langA, wed: langA, thu: langA, fri: langA, sat: langB };
    case "50_50":
      // P-7: Strict alternating — 4 langA : 3 langB (closest to 50/50 with a 7-day week)
      return { sun: langA, mon: langB, tue: langA, wed: langB, thu: langA, fri: langB, sat: langA };
    case "custom":
      return {}; // caller fills manually
  }
}

/**
 * Resolve the language to use for tonight's story for a given child.
 * Reads from Supabase; falls back gracefully when offline.
 */
export async function getTonightLanguage(
  childId: string,
  defaultLanguage = "en",
): Promise<string> {
  try {
    const { data, error } = await supabase
      .from("child_profiles")
      .select("language_calendar, tonight_override, preferred_language")
      .eq("id", childId)
      .single();

    if (error || !data) return defaultLanguage;

    // 1. tonight_override takes precedence; clear it after use (P-4: spec says "clear after playback")
    if (data.tonight_override) {
      void setTonightOverride(childId, null);
      return data.tonight_override as string;
    }

    // 2. language_calendar for today
    const calendar = (data.language_calendar ?? {}) as LanguageCalendar;
    const dayLang = calendar[todayKey()];
    if (dayLang) return dayLang;

    // 3. child's preferred_language
    return (data.preferred_language as string | undefined) ?? defaultLanguage;
  } catch {
    return defaultLanguage;
  }
}

/**
 * Set (or clear) the tonight_override for a child.
 * Pass null to clear the override.
 */
export async function setTonightOverride(
  childId: string,
  langCode: string | null,
): Promise<void> {
  await supabase
    .from("child_profiles")
    .update({ tonight_override: langCode })
    .eq("id", childId);
}

/**
 * Save a language calendar for a child.
 */
export async function saveLanguageCalendar(
  childId: string,
  calendar: LanguageCalendar,
): Promise<void> {
  await supabase
    .from("child_profiles")
    .update({ language_calendar: calendar })
    .eq("id", childId);
}
