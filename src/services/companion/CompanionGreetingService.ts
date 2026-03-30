/**
 * CompanionGreetingService — resolves the nightly companion greeting.
 *
 * Reads exclusively from SQLite (offline-first, no network call).
 * Determines which greeting scenario applies, picks a variant (avoiding
 * immediate repeat), and interpolates the final greeting text.
 */
import * as SQLite from "expo-sqlite";

import { mmkv } from "@/lib/storage";
import type { GreetingScenario } from "@/constants/greetings";
import { pickGreeting } from "@/constants/greetings";

export interface GreetingResult {
  scenario: GreetingScenario;
  storyTitle?: string;
  text: string;
}

type ProgressRow = {
  story_id: string;
  title: string | null;
  position_seconds: number;
  completed_at: string | null;
  updated_at: string;
};

/** Returns [yesterdayStartMs, todayStartMs] in local time */
function getPreviousNightWindow(): [number, number] {
  const now = new Date();
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0, 0, 0, 0,
  ).getTime();
  // P-6: Derive yesterday's midnight from date components instead of subtracting a
  // fixed 86 400 000 ms — the fixed offset is wrong on DST transition nights (±1 h).
  const yesterdayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0, 0);
  const yesterdayStart = yesterdayDate.getTime();
  return [yesterdayStart, todayStart];
}

export async function resolveGreeting(
  childId: string,
  childName: string,
  locale = "en",
): Promise<GreetingResult> {
  const db = await SQLite.openDatabaseAsync("lunaby.db");

  // Fetch most recent story progress rows for this profile
  const rows = await db.getAllAsync<ProgressRow>(
    `SELECT sp.story_id, s.title, sp.position_seconds, sp.completed_at, sp.updated_at
     FROM story_progress sp
     LEFT JOIN stories s ON sp.story_id = s.id
     WHERE sp.profile_id = ?
     ORDER BY sp.updated_at DESC
     LIMIT 10`,
    [childId],
  );

  const mmkvKey = `greeting_variant_${childId}`;
  const lastVariantIndex = mmkv.getNumber(mmkvKey) ?? null;

  let scenario: GreetingScenario;
  let storyTitle: string | undefined;

  if (rows.length === 0) {
    // First-ever open
    scenario = "first_open";
  } else {
    // Check for a qualifying previous-night record
    const [yesterdayStart, todayStart] = getPreviousNightWindow();

    const lastNightRow = rows.find((row) => {
      const ts = new Date(row.updated_at).getTime();
      if (ts < yesterdayStart || ts >= todayStart) return false;
      // Qualifying: completed OR listened for > 60 seconds
      return row.completed_at !== null || row.position_seconds > 60;
    });

    if (lastNightRow) {
      scenario = "last_story";
      storyTitle = lastNightRow.title ?? undefined;
    } else {
      scenario = "missed_night";
    }
  }

  const { text, variantIndex } = pickGreeting(
    scenario,
    locale,
    lastVariantIndex,
    { name: childName, storyTitle },
  );

  // Persist the variant index synchronously (MMKV is sync)
  mmkv.set(mmkvKey, variantIndex);

  return { scenario, storyTitle, text };
}
