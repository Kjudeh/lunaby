/**
 * StreakTracker — records listening sessions and updates streak counters.
 *
 * SQLite-primary, Supabase best-effort sync.
 * Works entirely offline; never throws for Supabase failures.
 */
import * as SQLite from "expo-sqlite";

import { supabase } from "@/lib/supabase";
import type { MilestoneNight } from "@/constants/milestones";
import { isMilestone } from "@/constants/milestones";

export interface StreakResult {
  currentStreak: number;
  bestStreak: number;
  milestoneReached: MilestoneNight | null;
}

type StreakRow = {
  current_streak: number | null;
  best_streak: number | null;
  last_streak_date: string | null;
};

/** Returns local date string as 'YYYY-MM-DD' */
function toLocalDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

async function ensureStreakColumns(db: SQLite.SQLiteDatabase): Promise<void> {
  const cols = [
    "current_streak INTEGER DEFAULT 0",
    "best_streak INTEGER DEFAULT 0",
    "last_streak_date TEXT",
  ];
  for (const col of cols) {
    try {
      await db.execAsync(`ALTER TABLE child_profiles ADD COLUMN ${col}`);
    } catch (e) {
      // P-7: Only suppress "duplicate column" errors; rethrow anything else
      const msg = e instanceof Error ? e.message : String(e);
      if (!msg.includes("duplicate column") && !msg.includes("already exists")) throw e;
    }
  }
}

export async function readStreak(
  childId: string,
): Promise<{ currentStreak: number; bestStreak: number }> {
  const db = await SQLite.openDatabaseAsync("lunaby.db");
  await ensureStreakColumns(db);
  const row = await db.getFirstAsync<StreakRow>(
    `SELECT current_streak, best_streak, last_streak_date FROM child_profiles WHERE id = ?`,
    [childId],
  );
  return {
    currentStreak: row?.current_streak ?? 0,
    bestStreak: row?.best_streak ?? 0,
  };
}

export async function recordListeningSession(
  childId: string,
  percentComplete: number,
  playedAt: Date = new Date(),
): Promise<StreakResult> {
  // Guard: less than 50% played → return unchanged
  if (percentComplete <= 50) {
    const current = await readStreak(childId);
    return {
      ...current,
      milestoneReached: null,
    };
  }

  const db = await SQLite.openDatabaseAsync("lunaby.db");
  await ensureStreakColumns(db);

  const todayStr = toLocalDateStr(playedAt);
  const yesterday = new Date(playedAt);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = toLocalDateStr(yesterday);

  let newCurrentStreak = 1;
  let newBestStreak = 1;
  let milestoneReached: MilestoneNight | null = null;
  let alreadyCountedToday = false;

  await db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<StreakRow>(
      `SELECT current_streak, best_streak, last_streak_date FROM child_profiles WHERE id = ?`,
      [childId],
    );

    const prevStreak = row?.current_streak ?? 0;
    const prevBest = row?.best_streak ?? 0;
    const lastDate = row?.last_streak_date ?? null;

    if (lastDate === todayStr) {
      // P-1: Propagate real persisted values so caller doesn't see initialised 1/1
      newCurrentStreak = prevStreak;
      newBestStreak = prevBest;
      alreadyCountedToday = true;
      return; // no DB write needed
    }

    if (lastDate === yesterdayStr) {
      // Consecutive night
      newCurrentStreak = prevStreak + 1;
    } else {
      // Missed night or first session — reset to 1
      newCurrentStreak = 1;
    }

    newBestStreak = Math.max(newCurrentStreak, prevBest);

    await db.runAsync(
      `UPDATE child_profiles
       SET current_streak = ?, best_streak = ?, last_streak_date = ?
       WHERE id = ?`,
      [newCurrentStreak, newBestStreak, todayStr, childId],
    );
  });

  // P-1: Only fire milestone on new streak increment, not on duplicate-today reads
  if (!alreadyCountedToday && isMilestone(newCurrentStreak)) {
    milestoneReached = newCurrentStreak;
  }

  // Best-effort Supabase sync (non-blocking)
  supabase
    .from("child_profiles")
    .upsert({
      id: childId,
      current_streak: newCurrentStreak,
      best_streak: newBestStreak,
    })
    .then()
    .catch(() => {});

  return { currentStreak: newCurrentStreak, bestStreak: newBestStreak, milestoneReached };
}
