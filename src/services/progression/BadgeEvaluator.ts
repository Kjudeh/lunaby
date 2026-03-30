/**
 * BadgeEvaluator — evaluates Dream Badge conditions post-session.
 *
 * SQLite-primary, Supabase fire-and-forget sync.
 * Never called during playback; always invoked post-session.
 */
import * as SQLite from "expo-sqlite";

import { supabase } from "@/lib/supabase";
import { sendLocalNotification } from "@/services/NotificationService";
import type { DreamBadgeId, GlobeTrotterId } from "@/constants/badgeCopy";
import { DREAM_BADGES, GLOBE_TROTTER_BADGES, GLOBE_BADGE_BY_ID } from "@/constants/badgeCopy";
import type { StreakResult } from "./StreakTracker";

export interface SessionResult {
  percentComplete: number;
  durationSeconds: number;
  streakResult: StreakResult;
}

export interface BadgeAward {
  badgeId: DreamBadgeId | GlobeTrotterId;
  badgeName: string;
  icon: string;
  awardedAt: string;
  badgeType: "dream" | "globe_trotter";
  /** Locale to use for celebration copy (defaults to child's primary locale) */
  celebrationLocale?: string;
}

type BadgeRow = { badge_id: string };
type CountRow = { count: number };

async function ensureBadgesTable(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS badges (
      id               TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      child_id         TEXT NOT NULL,
      badge_id         TEXT NOT NULL,
      badge_type       TEXT NOT NULL CHECK (badge_type IN ('dream', 'globe_trotter')),
      awarded_at       TEXT NOT NULL DEFAULT (datetime('now')),
      synced_to_supabase INTEGER NOT NULL DEFAULT 0,
      UNIQUE (child_id, badge_id)
    )
  `);
}

export async function evaluateDreamBadges(
  childId: string,
  childName: string,
  session: SessionResult,
): Promise<BadgeAward[]> {
  if (session.percentComplete <= 50) return [];

  const db = await SQLite.openDatabaseAsync("lunaby.db");
  await ensureBadgesTable(db);

  // Fetch already-awarded badge IDs for this child (single query)
  const existing = await db.getAllAsync<BadgeRow>(
    `SELECT badge_id FROM badges WHERE child_id = ?`,
    [childId],
  );
  const awarded = new Set(existing.map((r) => r.badge_id));

  // Count qualifying completed stories for this child
  const countRow = await db.getFirstAsync<CountRow>(
    `SELECT COUNT(*) as count FROM story_progress
     WHERE profile_id = ? AND (completed_at IS NOT NULL OR position_seconds > 60)`,
    [childId],
  );
  const storiesCompleted = countRow?.count ?? 0;

  const { currentStreak } = session.streakResult;
  const newAwards: BadgeAward[] = [];

  const conditions: Array<{ id: DreamBadgeId; qualifies: boolean }> = [
    { id: "first_dream",    qualifies: storiesCompleted >= 1 },
    { id: "dream_keeper",   qualifies: currentStreak >= 7 },
    { id: "star_collector", qualifies: storiesCompleted >= 10 },
    {
      id: "deep_dreamer",
      qualifies: session.durationSeconds >= 1200 && session.percentComplete > 50,
    },
    { id: "bookshelf_full", qualifies: storiesCompleted >= 25 },
    { id: "dream_champion", qualifies: currentStreak >= 30 },
  ];

  const now = new Date().toISOString();

  for (const { id, qualifies } of conditions) {
    if (!qualifies || awarded.has(id)) continue;

    const badgeDef = DREAM_BADGES.find((b) => b.id === id);
    if (!badgeDef) continue;

    // Insert to SQLite (UNIQUE constraint prevents duplicates)
    try {
      await db.runAsync(
        `INSERT OR IGNORE INTO badges (child_id, badge_id, badge_type, awarded_at)
         VALUES (?, ?, 'dream', ?)`,
        [childId, id, now],
      );
    } catch {
      continue; // already awarded (race condition guard)
    }

    newAwards.push({
      badgeId: id,
      badgeName: badgeDef.name,
      icon: badgeDef.icon,
      awardedAt: now,
      badgeType: "dream",
    });

    // Fire-and-forget Supabase sync
    supabase
      .from("badges")
      .upsert({ child_id: childId, badge_id: id, badge_type: "dream", awarded_at: now })
      .then(async () => {
        await db.runAsync(
          `UPDATE badges SET synced_to_supabase = 1 WHERE child_id = ? AND badge_id = ?`,
          [childId, id],
        );
      })
      .catch(() => {});

    // Parent push notification (fire-and-forget)
    void sendLocalNotification({
      title: "New Badge Earned! 🏆",
      body: `${childName} just earned ${badgeDef.name}!`,
    }).catch(() => {});
  }

  return newAwards;
}

// ── Globe Trotter Badge Evaluation ────────────────────────────────────────────

export interface GlobeTrotterSessionResult extends SessionResult {
  sessionLanguage: string;
  bilingualModeActive: boolean;
  vocabWordsHeardThisSession: number;
  sessionLanguageIsSecondary: boolean;
  childPrimaryLanguage: string;
  /** Pre-incremented bilingual_nights_count (after this session) */
  bilingualNightsCount: number;
  /** Pre-incremented bilingual_streak (after this session) */
  bilingualStreak: number;
}

type TableRow = { name: string };
type LangCountRow = { count: number };
type LangDistinctRow = { lang_count: number };
type WordCountRow = { count: number };

async function ensureBilingualColumns(db: SQLite.SQLiteDatabase): Promise<void> {
  for (const stmt of [
    `ALTER TABLE child_profiles ADD COLUMN bilingual_nights_count INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE child_profiles ADD COLUMN bilingual_streak INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE child_profiles ADD COLUMN last_bilingual_date TEXT`,
    `ALTER TABLE story_progress ADD COLUMN language TEXT`,
  ]) {
    try {
      await db.execAsync(stmt);
    } catch (e) {
      // P-7: Only suppress "duplicate column" errors; rethrow anything else
      const msg = e instanceof Error ? e.message : String(e);
      if (!msg.includes("duplicate column") && !msg.includes("already exists")) throw e;
    }
  }
}

export async function evaluateGlobeTrotterBadges(
  childId: string,
  childName: string,
  session: GlobeTrotterSessionResult,
): Promise<BadgeAward[]> {
  if (session.percentComplete <= 50) return [];

  const db = await SQLite.openDatabaseAsync("lunaby.db");
  await ensureBadgesTable(db);
  await ensureBilingualColumns(db);

  // Already-awarded badges for this child
  const existing = await db.getAllAsync<BadgeRow>(
    `SELECT badge_id FROM badges WHERE child_id = ? AND badge_type = 'globe_trotter'`,
    [childId],
  );
  const awarded = new Set(existing.map((r) => r.badge_id));

  // ── Evaluate each condition ──────────────────────────────────────────────

  // first_words: word_collections table may not exist yet (Epic 9)
  let vocabCount = 0;
  const tableRow = await db.getFirstAsync<TableRow>(
    `SELECT name FROM sqlite_master WHERE type='table' AND name='word_collections'`,
  );
  if (tableRow) {
    const vocabRow = await db.getFirstAsync<WordCountRow>(
      `SELECT COUNT(*) as count FROM word_collections
       WHERE profile_id = ? AND language != ?`,
      [childId, session.childPrimaryLanguage],
    );
    vocabCount = vocabRow?.count ?? 0;
  }

  // explorer: any story_progress row for non-primary language + >50% complete
  const explorerRow = await db.getFirstAsync<LangCountRow>(
    `SELECT COUNT(*) as count FROM story_progress
     WHERE profile_id = ? AND language IS NOT NULL AND language != ?
       AND (completed_at IS NOT NULL OR position_seconds > 60)`,
    [childId, session.childPrimaryLanguage],
  );
  const hasSecondLangStory = (explorerRow?.count ?? 0) >= 1;

  // world_dreamer: DISTINCT languages with completed stories >= 3
  const distinctRow = await db.getFirstAsync<LangDistinctRow>(
    `SELECT COUNT(DISTINCT language) as lang_count FROM story_progress
     WHERE profile_id = ? AND language IS NOT NULL
       AND (completed_at IS NOT NULL OR position_seconds > 60)`,
    [childId],
  );
  const distinctLangs = distinctRow?.lang_count ?? 0;

  const { bilingualNightsCount, bilingualStreak } = session;

  const conditions: Array<{ id: GlobeTrotterId; qualifies: boolean }> = [
    { id: "first_words",     qualifies: vocabCount >= 10 },
    { id: "explorer",        qualifies: hasSecondLangStory },
    { id: "bilingual_star",  qualifies: bilingualNightsCount >= 7 },
    { id: "world_dreamer",   qualifies: distinctLangs >= 3 },
    { id: "global_champion", qualifies: bilingualStreak >= 30 },
  ];

  const now = new Date().toISOString();
  const newAwards: BadgeAward[] = [];

  for (const { id, qualifies } of conditions) {
    if (!qualifies || awarded.has(id)) continue;

    const badgeDef = GLOBE_TROTTER_BADGES.find((b) => b.id === id);
    if (!badgeDef) continue;

    try {
      await db.runAsync(
        `INSERT OR IGNORE INTO badges (child_id, badge_id, badge_type, awarded_at)
         VALUES (?, ?, 'globe_trotter', ?)`,
        [childId, id, now],
      );
    } catch {
      continue;
    }

    newAwards.push({
      badgeId: id,
      badgeName: badgeDef.name,
      icon: badgeDef.icon,
      awardedAt: now,
      badgeType: "globe_trotter",
      celebrationLocale: session.sessionLanguage,
    });

    // Fire-and-forget Supabase sync
    supabase
      .from("badges")
      .upsert({ child_id: childId, badge_id: id, badge_type: "globe_trotter", awarded_at: now })
      .then(async () => {
        await db.runAsync(
          `UPDATE badges SET synced_to_supabase = 1 WHERE child_id = ? AND badge_id = ?`,
          [childId, id],
        );
      })
      .catch(() => {});

    // Parent push notification (fire-and-forget)
    void sendLocalNotification({
      title: "New Badge Earned! 🏆",
      body: `${childName} just earned ${badgeDef.name}!`,
    }).catch(() => {});
  }

  return newAwards;
}

/** Query all awarded badges for a child from SQLite */
export async function readBadges(childId: string): Promise<BadgeAward[]> {
  const db = await SQLite.openDatabaseAsync("lunaby.db");
  await ensureBadgesTable(db);
  const rows = await db.getAllAsync<{
    badge_id: string;
    badge_type: string;
    awarded_at: string;
  }>(
    `SELECT badge_id, badge_type, awarded_at FROM badges WHERE child_id = ? ORDER BY awarded_at ASC`,
    [childId],
  );
  return rows.map((r) => {
    const isGlobe = r.badge_type === "globe_trotter";
    const def = isGlobe
      ? GLOBE_BADGE_BY_ID[r.badge_id as GlobeTrotterId]
      : DREAM_BADGES.find((b) => b.id === r.badge_id);
    return {
      badgeId: r.badge_id as DreamBadgeId | GlobeTrotterId,
      badgeName: def?.name ?? r.badge_id,
      icon: def?.icon ?? "🏅",
      awardedAt: r.awarded_at,
      badgeType: (r.badge_type === "globe_trotter" ? "globe_trotter" : "dream") as
        | "dream"
        | "globe_trotter",
    };
  });
}
