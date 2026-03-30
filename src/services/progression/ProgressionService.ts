/**
 * ProgressionService — post-session evaluation coordinator.
 *
 * Called after a story session ends; runs streak tracking and badge evaluation
 * non-blocking with respect to playback UI.
 */
import { InteractionManager } from "react-native";

import { recordListeningSession, type StreakResult } from "./StreakTracker";
import {
  evaluateDreamBadges,
  evaluateGlobeTrotterBadges,
  type BadgeAward,
} from "./BadgeEvaluator";
import * as SQLite from "expo-sqlite";

export interface SessionEndParams {
  childId: string;
  childName: string;
  percentComplete: number;
  durationSeconds: number;
  playedAt?: Date;
  /** Bilingual session fields — optional; defaults to non-bilingual */
  sessionLanguage?: string;
  childPrimaryLanguage?: string;
  bilingualModeActive?: boolean;
  vocabWordsHeardThisSession?: number;
  sessionLanguageIsSecondary?: boolean;
}

export interface PostSessionResult {
  streakResult: StreakResult;
  newBadges: BadgeAward[];
}

/**
 * Evaluates progression after a story session ends.
 * Must be called after the session-end event, not during playback.
 * Runs via InteractionManager to avoid janking UI transitions.
 */
export function evaluatePostSession(
  params: SessionEndParams,
  onComplete?: (result: PostSessionResult) => void,
): void {
  InteractionManager.runAfterInteractions(() => {
    void (async () => {
      const streakResult = await recordListeningSession(
        params.childId,
        params.percentComplete,
        params.playedAt ?? new Date(),
      );

      const sessionBase = {
        percentComplete: params.percentComplete,
        durationSeconds: params.durationSeconds,
        streakResult,
      };

      const dreamBadges = await evaluateDreamBadges(
        params.childId,
        params.childName,
        sessionBase,
      );

      // Bilingual tracking and Globe Trotter evaluation
      const bilingualModeActive = params.bilingualModeActive ?? false;
      const { bilingualNightsCount, bilingualStreak } = await updateBilingualCounters(
        params.childId,
        bilingualModeActive,
        params.percentComplete,
        params.playedAt ?? new Date(),
      );

      const globeBadges = await evaluateGlobeTrotterBadges(
        params.childId,
        params.childName,
        {
          ...sessionBase,
          sessionLanguage: params.sessionLanguage ?? params.childPrimaryLanguage ?? "en",
          bilingualModeActive,
          vocabWordsHeardThisSession: params.vocabWordsHeardThisSession ?? 0,
          sessionLanguageIsSecondary: params.sessionLanguageIsSecondary ?? false,
          childPrimaryLanguage: params.childPrimaryLanguage ?? "en",
          bilingualNightsCount,
          bilingualStreak,
        },
      );

      onComplete?.({ streakResult, newBadges: [...dreamBadges, ...globeBadges] });
    })();
  });
}

// ── Bilingual counter helper ──────────────────────────────────────────────────

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function updateBilingualCounters(
  childId: string,
  bilingualModeActive: boolean,
  percentComplete: number,
  playedAt: Date,
): Promise<{ bilingualNightsCount: number; bilingualStreak: number }> {
  // P-4: Always read the actual persisted counts so badge evaluation sees real values.
  // Only skip the increment when the session doesn't qualify.
  const shouldIncrement = bilingualModeActive && percentComplete > 50;

  const db = await SQLite.openDatabaseAsync("lunaby.db");

  type BilingualRow = {
    bilingual_nights_count: number;
    bilingual_streak: number;
    last_bilingual_date: string | null;
  };

  let result = { bilingualNightsCount: 0, bilingualStreak: 0 };

  await db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<BilingualRow>(
      `SELECT bilingual_nights_count, bilingual_streak, last_bilingual_date
       FROM child_profiles WHERE id = ?`,
      [childId],
    );
    if (!row) return;

    // P-4: Return real counts even if we're not incrementing
    if (!shouldIncrement) {
      result = { bilingualNightsCount: row.bilingual_nights_count, bilingualStreak: row.bilingual_streak };
      return;
    }

    const todayStr = toLocalDateStr(playedAt);
    if (row.last_bilingual_date === todayStr) {
      // Already counted today
      result = { bilingualNightsCount: row.bilingual_nights_count, bilingualStreak: row.bilingual_streak };
      return;
    }

    const newCount = row.bilingual_nights_count + 1;

    // Streak logic: consecutive if last date was yesterday
    let newStreak = 1;
    if (row.last_bilingual_date) {
      const lastDate = new Date(row.last_bilingual_date + "T00:00:00");
      const yesterday = new Date(playedAt);
      yesterday.setDate(yesterday.getDate() - 1);
      if (toLocalDateStr(lastDate) === toLocalDateStr(yesterday)) {
        newStreak = row.bilingual_streak + 1;
      }
    }

    await db.runAsync(
      `UPDATE child_profiles
       SET bilingual_nights_count = ?, bilingual_streak = ?, last_bilingual_date = ?
       WHERE id = ?`,
      [newCount, newStreak, todayStr, childId],
    );

    result = { bilingualNightsCount: newCount, bilingualStreak: newStreak };
  });

  return result;
}
