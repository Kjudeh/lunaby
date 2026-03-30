/**
 * parentStore — drives the parent dashboard and per-child history screens.
 *
 * fetchDashboard() and fetchStoryHistory() both derive data from local SQLite
 * (story_progress, sleep_events, stories) — no Apollo/GraphQL dependency since
 * @apollo/client v4 is incompatible with Hermes. When Supabase auth is added
 * in Epic 2 the remote sync path can be layered on top.
 */
import * as SQLite from "expo-sqlite";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { create } from "zustand";
import { immer } from "zustand/middleware/immer";

import type { StoryMood } from "@/constants/moods";
import { supabase } from "@/lib/supabase";
import { mmkv } from "@/lib/storage";
import type { AvatarAnimal } from "@/types/profile";
import { useProfileStore } from "./profileStore";

const MMKV_HANDOFF_KEY = "parent.handoffModeEnabled";
const MMKV_BEDTIME_ORDER_KEY = "parent.bedtimeOrder";

// ── Realtime channel ref (module-level — not in Zustand state, not serializable) ──
let _realtimeChannel: RealtimeChannel | null = null;

// ── Shared types ──────────────────────────────────────────────────────────────

export type TonightStatus = "not_started" | "in_progress" | "completed";
export type CompletionStatus = "finished" | "fell_asleep" | "incomplete";
export type HistoryLoadingState = "idle" | "loading" | "success" | "error";
export type InsightsLoadingState =
  | "idle"
  | "loading"
  | "success"
  | "insufficient"
  | "error";

export const HISTORY_PAGE_SIZE = 30;

// ── Dashboard types ───────────────────────────────────────────────────────────

export interface ChildDashboardItem {
  id: string;
  name: string;
  avatarAnimal: AvatarAnimal;
  currentStreak: number;
  tonightStatus: TonightStatus;
  lastStory: { title: string; listenedAt: string } | null;
  /** [Mon, Tue, Wed, Thu, Fri, Sat, Sun] — true = listened that day */
  weeklyConsistency: boolean[];
}

// ── Story history types ───────────────────────────────────────────────────────

export interface StoryHistoryItem {
  storyId: string;
  title: string;
  language: string;
  date: string;
  completionStatus: CompletionStatus;
  durationListenedSeconds: number;
  fellAsleepAtSecond: number | null;
}

interface ChildHistorySlice {
  items: StoryHistoryItem[];
  hasMore: boolean;
  loadingState: HistoryLoadingState;
  errorMessage: string | null;
}

// ── Sleep insights types ──────────────────────────────────────────────────────

export interface SleepInsightsData {
  averageSleepTime: string; // e.g. "7:52pm"
  sweetSpotMoods: StoryMood[]; // top 2 moods
  weeklyCalendar: boolean[]; // [Mon..Sun] true = had sleep event that night
  tonightSuggestion: {
    storyId: string;
    title: string;
    mood: StoryMood;
  } | null;
  sleepEventCount: number;
}

export const MIN_INSIGHTS_EVENTS = 7;

interface ChildInsightsSlice {
  data: SleepInsightsData | null;
  loadingState: InsightsLoadingState;
  errorMessage: string | null;
}

// ── Library controls types ────────────────────────────────────────────────────

export type ApprovalMode = "all" | "approve_each" | "curated";
export type SettingsLoadingState = "idle" | "loading" | "success" | "error";

export interface ApprovalQueueItem {
  storyId: string;
  title: string;
  mood: StoryMood;
  ageBand: string;
  addedAt: string;
}

export interface ChildLibrarySettings {
  enabledMoods: StoryMood[];
  approvalMode: ApprovalMode;
  approvalQueue: ApprovalQueueItem[];
  loadingState: SettingsLoadingState;
  errorMessage: string | null;
}

// ── Per-child settings types ──────────────────────────────────────────────────

export type PlaybackSpeed = "turtle" | "normal" | "rabbit";

export interface ChildSettings {
  storiesPerNight: number | null; // null = unlimited (1–5)
  oneMoreStoryEnabled: boolean;
  maxListeningMinutes: number | null; // null = unlimited; 15|30|45|60
  narratorVoiceId: string;
  playbackSpeed: PlaybackSpeed;
  ambientSoundsEnabled: boolean;
  whisperModeEnabled: boolean;
  primaryLanguage: string; // BCP-47
  secondaryLanguage: string | null;
  autoDimEnabled: boolean;
  bedtimeMinutes: number; // minutes since midnight, e.g. 1200 = 8:00pm
  bilingualModeEnabled: boolean;
  bilingualRatio: "50/50" | "70/30" | "90/10";
}

interface ChildSettingsSlice {
  data: ChildSettings | null;
  loadingState: SettingsLoadingState;
  errorMessage: string | null;
}

// ── Store shape ───────────────────────────────────────────────────────────────

// ── Realtime types ────────────────────────────────────────────────────────────

/** Shape of a row received from Supabase Realtime on story_progress changes */
export interface ChildActivityRow {
  child_id: string;
  story_id: string;
  position_seconds: number;
  is_completed: boolean;
  updated_at: string;
}

// ── Store shape ───────────────────────────────────────────────────────────────

interface ParentState {
  children: ChildDashboardItem[];
  loadingState: "idle" | "loading" | "success" | "error";
  errorMessage: string | null;
  storyHistory: Record<string, ChildHistorySlice>;
  sleepInsights: Record<string, ChildInsightsSlice>;
  librarySettings: Record<string, ChildLibrarySettings>;
  childSettings: Record<string, ChildSettingsSlice>;
  isOnline: boolean;
  // ── Handoff mode ──────────────────────────────────────────────────────────
  bedtimeOrder: string[]; // ordered child IDs (ascending bedtime)
  handoffModeEnabled: boolean;
  handoffMessage: string | null; // "Now it's [name]'s turn!"
  activeChildId: string | null;
  allChildrenDoneTonight: boolean;
}

interface ParentStore {
  state: ParentState;
  setState: (updater: (draft: ParentState) => void) => void;
  reset: () => void;
  fetchDashboard: () => Promise<void>;
  fetchStoryHistory: (childId: string, page: number) => Promise<void>;
  computeSleepInsights: (childId: string) => Promise<void>;
  setOnlineState: (online: boolean) => void;
  subscribeToChildActivity: () => void;
  unsubscribeFromChildActivity: () => void;
  handleActivityUpdate: (row: ChildActivityRow) => void;
  fetchChildLibrarySettings: (childId: string) => Promise<void>;
  updateChildMoods: (
    childId: string,
    moods: StoryMood[],
  ) => Promise<{ success: boolean; error?: string }>;
  updateApprovalMode: (
    childId: string,
    mode: ApprovalMode,
  ) => Promise<{ success: boolean; error?: string }>;
  approveStory: (childId: string, storyId: string) => Promise<void>;
  rejectStory: (childId: string, storyId: string) => Promise<void>;
  fetchChildSettings: (childId: string) => Promise<void>;
  updateChildSetting: <K extends keyof ChildSettings>(
    childId: string,
    key: K,
    value: ChildSettings[K],
  ) => Promise<string | undefined>;
  saveChildBedtime: (childId: string, bedtimeMinutes: number) => Promise<void>;
  // ── Handoff mode ────────────────────────────────────────────────────────────
  saveBedtimeOrder: (order: string[]) => Promise<void>;
  setHandoffMode: (enabled: boolean) => Promise<void>;
  triggerHandoff: () => void;
  clearHandoffMessage: () => void;
}

// ── SQLite helpers ────────────────────────────────────────────────────────────

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync("lunaby.db");
  // Ensure the tables this store queries exist, even if SyncService or
  // SleepEventService haven't run yet (e.g. fresh install, no network).
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS story_progress (
      story_id         TEXT NOT NULL,
      profile_id       TEXT NOT NULL,
      position_seconds REAL NOT NULL,
      completed_at     TEXT,
      language         TEXT,
      updated_at       TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (story_id, profile_id)
    );
    CREATE TABLE IF NOT EXISTS sleep_events (
      id               TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      child_id         TEXT NOT NULL,
      story_id         TEXT NOT NULL,
      completed_at     TEXT NOT NULL,
      position_at_stop REAL,
      duration         REAL,
      did_complete     INTEGER NOT NULL DEFAULT 1,
      synced           INTEGER NOT NULL DEFAULT 0,
      created_at       TEXT DEFAULT (datetime('now'))
    );
  `);
  return db;
}

/** Returns the ISO date string (YYYY-MM-DD) for the most recent Monday <= today. */
export function getMostRecentMonday(today = new Date()): Date {
  const d = new Date(today);
  const day = d.getDay(); // 0=Sun, 1=Mon, …, 6=Sat
  const diff = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function toLocalDateStr(d: Date): string {
  // Use local year/month/day so streak and weekly-consistency calculations
  // match the device's wall-clock date. toISOString() returns UTC and produces
  // wrong dates for users in UTC− timezones (e.g. LA at 11 PM → next UTC day).
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// ── Dashboard computation ─────────────────────────────────────────────────────

type ProgressRow = {
  position_seconds: number;
  completed_at: string | null;
  updated_at: string;
};

type LastStoryRow = {
  title: string | null;
  updated_at: string;
};

type ActivityDateRow = { day: string };

async function computeDashboardItem(
  db: SQLite.SQLiteDatabase,
  profileId: string,
  name: string,
  avatarAnimal: AvatarAnimal,
): Promise<ChildDashboardItem> {
  const today = toLocalDateStr(new Date());

  // Tonight status
  const tonightRow = await db.getFirstAsync<ProgressRow>(
    `SELECT position_seconds, completed_at, updated_at
     FROM story_progress
     WHERE profile_id = ?
       AND date(updated_at, 'localtime') = ?
     ORDER BY updated_at DESC
     LIMIT 1`,
    [profileId, today],
  );

  let tonightStatus: TonightStatus = "not_started";
  if (tonightRow) {
    tonightStatus =
      tonightRow.completed_at != null
        ? "completed"
        : tonightRow.position_seconds > 0
          ? "in_progress"
          : "not_started";
  }

  // Last story
  const lastRow = await db.getFirstAsync<LastStoryRow>(
    `SELECT s.title, sp.updated_at
     FROM story_progress sp
     LEFT JOIN stories s ON sp.story_id = s.id
     WHERE sp.profile_id = ?
     ORDER BY sp.updated_at DESC
     LIMIT 1`,
    [profileId],
  );

  const lastStory =
    lastRow?.title != null
      ? { title: lastRow.title, listenedAt: lastRow.updated_at }
      : null;

  // Weekly consistency (Mon–Sun)
  const monday = getMostRecentMonday();
  const weekStart = toLocalDateStr(monday);
  const activityRows = await db.getAllAsync<ActivityDateRow>(
    `SELECT date(updated_at, 'localtime') as day
     FROM story_progress
     WHERE profile_id = ?
       AND date(updated_at, 'localtime') >= ?
     GROUP BY day`,
    [profileId, weekStart],
  );

  const activeDays = new Set(activityRows.map((r) => r.day));
  const weeklyConsistency: boolean[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    return activeDays.has(toLocalDateStr(d));
  });

  // Current streak
  type DayRow = { day: string };
  const recentRows = await db.getAllAsync<DayRow>(
    `SELECT DISTINCT date(updated_at, 'localtime') as day
     FROM story_progress
     WHERE profile_id = ?
       AND date(updated_at, 'localtime') >= date('now', 'localtime', '-30 days')
     ORDER BY day DESC`,
    [profileId],
  );

  let currentStreak = 0;
  const todayDate = new Date();
  todayDate.setHours(0, 0, 0, 0);

  // P-4 (ECH-1): A streak is still live if the child last listened yesterday
  // (they may not have gone to bed yet tonight).
  const firstRowDay = recentRows[0]?.day;
  const todayStr = toLocalDateStr(todayDate);
  const yesterdayDate = new Date(todayDate);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayStr = toLocalDateStr(yesterdayDate);
  const startOffset =
    firstRowDay === todayStr ? 0 : firstRowDay === yesterdayStr ? 1 : -1;

  if (startOffset >= 0) {
    for (let i = 0; i < recentRows.length; i++) {
      const expected = new Date(todayDate);
      expected.setDate(expected.getDate() - (i + startOffset));
      if (recentRows[i]?.day === toLocalDateStr(expected)) {
        currentStreak++;
      } else {
        break;
      }
    }
  }

  return {
    id: profileId,
    name,
    avatarAnimal,
    currentStreak,
    tonightStatus,
    lastStory,
    weeklyConsistency,
  };
}

// ── Story history computation ─────────────────────────────────────────────────

type HistoryRow = {
  story_id: string;
  title: string | null;
  duration_seconds: number | null;
  position_seconds: number;
  updated_at: string;
  completed_at: string | null;
  // From sleep_events join
  sleep_position: number | null;
  sleep_did_complete: number | null;
};

export function deriveCompletionStatus(row: {
  completed_at: string | null;
  sleep_position: number | null;
  sleep_did_complete: number | null;
  position_seconds: number;
  duration_seconds: number | null;
}): CompletionStatus {
  // Sleep event present and not completed = fell asleep
  if (
    row.sleep_position != null &&
    (row.sleep_did_complete === 0 || row.sleep_did_complete === null)
  ) {
    return "fell_asleep";
  }
  // Completed via story_progress.completed_at or sleep event with did_complete=1
  if (row.completed_at != null) return "finished";
  if (row.sleep_did_complete === 1) return "finished";
  // 90% threshold fallback
  if (
    row.duration_seconds != null &&
    row.duration_seconds > 0 &&
    row.position_seconds / row.duration_seconds >= 0.9
  ) {
    return "finished";
  }
  return "incomplete";
}

async function fetchHistoryPage(
  db: SQLite.SQLiteDatabase,
  profileId: string,
  page: number,
): Promise<StoryHistoryItem[]> {
  const offset = page * HISTORY_PAGE_SIZE;

  const rows = await db.getAllAsync<HistoryRow>(
    // P-2: use correlated subquery to pick the latest sleep event per story,
    // preventing row fan-out when a story has multiple sleep_events rows.
    `SELECT
       sp.story_id,
       s.title,
       s.duration_seconds,
       sp.position_seconds,
       sp.updated_at,
       sp.completed_at,
       se.position_at_stop AS sleep_position,
       se.did_complete     AS sleep_did_complete
     FROM story_progress sp
     LEFT JOIN stories s ON sp.story_id = s.id
     LEFT JOIN sleep_events se
       ON se.id = (
         SELECT id FROM sleep_events
         WHERE story_id = sp.story_id AND child_id = sp.profile_id
         ORDER BY created_at DESC LIMIT 1
       )
     WHERE sp.profile_id = ?
     ORDER BY sp.updated_at DESC
     LIMIT ? OFFSET ?`,
    [profileId, HISTORY_PAGE_SIZE, offset],
  );

  return rows.map((row): StoryHistoryItem => {
    const completionStatus = deriveCompletionStatus(row);
    const fellAsleepAtSecond =
      completionStatus === "fell_asleep" && row.sleep_position != null
        ? row.sleep_position
        : null;

    return {
      storyId: row.story_id,
      title: row.title ?? "Unknown story",
      language: "en", // language column not yet in SQLite schema — defaults to "en"
      date: row.updated_at,
      completionStatus,
      durationListenedSeconds: row.position_seconds,
      fellAsleepAtSecond,
    };
  });
}

// ── Sleep insights computation ────────────────────────────────────────────────

type SleepRow = { completed_at: string; mood: string | null };
type MoodCountRow = { mood: string; cnt: number };
type WeekCalendarRow = { day: string };
type SuggestionRow = { id: string; title: string; mood: string };

/** Formats average minutes-of-day into "h:mmam/pm" */
export function formatAverageSleepTime(avgMinutes: number): string {
  const h = Math.floor(avgMinutes / 60);
  const m = avgMinutes % 60;
  const period = h >= 12 ? "pm" : "am";
  const displayH = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${String(displayH)}:${String(m).padStart(2, "0")}${period}`;
}

async function computeInsightsData(
  db: SQLite.SQLiteDatabase,
  profileId: string,
): Promise<SleepInsightsData | null> {
  // Get all fell-asleep events (did_complete=0) in last 90 days
  const sleepRows = await db.getAllAsync<SleepRow>(
    `SELECT se.completed_at, s.mood
     FROM sleep_events se
     LEFT JOIN stories s ON se.story_id = s.id
     WHERE se.child_id = ?
       AND se.did_complete = 0
       AND se.created_at >= datetime('now', '-90 days')
     ORDER BY se.created_at DESC`,
    [profileId],
  );

  const sleepEventCount = sleepRows.length;
  if (sleepEventCount < MIN_INSIGHTS_EVENTS) return null;

  // Average time of day from completed_at
  const minutesOfDay = sleepRows.map((r) => {
    const d = new Date(r.completed_at);
    return d.getHours() * 60 + d.getMinutes();
  });
  const avgMinutes = Math.round(
    minutesOfDay.reduce((a, b) => a + b, 0) / minutesOfDay.length,
  );
  const averageSleepTime = formatAverageSleepTime(avgMinutes);

  // Sweet-spot moods: group by mood, count desc, top 2
  const moodCounts = await db.getAllAsync<MoodCountRow>(
    `SELECT s.mood, COUNT(*) as cnt
     FROM sleep_events se
     JOIN stories s ON se.story_id = s.id
     WHERE se.child_id = ?
       AND se.did_complete = 0
       AND se.created_at >= datetime('now', '-90 days')
       AND s.mood IS NOT NULL
     GROUP BY s.mood
     ORDER BY cnt DESC
     LIMIT 2`,
    [profileId],
  );
  const sweetSpotMoods = moodCounts.map((r) => r.mood as StoryMood);

  // Weekly calendar (Mon–Sun): any sleep event per day this week
  const monday = getMostRecentMonday();
  const weekStart = toLocalDateStr(monday);
  const calRows = await db.getAllAsync<WeekCalendarRow>(
    `SELECT date(completed_at, 'localtime') as day
     FROM sleep_events
     WHERE child_id = ?
       AND date(completed_at, 'localtime') >= ?
     GROUP BY day`,
    [profileId, weekStart],
  );
  const activeDays = new Set(calRows.map((r) => r.day));
  const weeklyCalendar: boolean[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    return activeDays.has(toLocalDateStr(d));
  });

  // Tonight's suggestion: story with sweet-spot mood not listened in last 7 days
  let tonightSuggestion: SleepInsightsData["tonightSuggestion"] = null;
  const moodsToTry =
    sweetSpotMoods.length > 0 ? sweetSpotMoods : ([] as StoryMood[]);

  for (const mood of [...moodsToTry, null]) {
    const whereClause = mood
      ? "WHERE mood = ? AND status = 'published'"
      : "WHERE status = 'published'";
    const params: (string | number)[] = mood ? [mood] : [];

    const row = await db.getFirstAsync<SuggestionRow>(
      `SELECT id, title, mood FROM stories
       ${whereClause}
         AND id NOT IN (
           SELECT story_id FROM story_progress
           WHERE profile_id = ?
             AND date(updated_at, 'localtime') >= date('now', '-7 days')
         )
       ORDER BY created_at DESC
       LIMIT 1`,
      [...params, profileId],
    );

    if (row) {
      tonightSuggestion = {
        storyId: row.id,
        title: row.title,
        mood: row.mood as StoryMood,
      };
      break;
    }
  }

  return {
    averageSleepTime,
    sweetSpotMoods,
    weeklyCalendar,
    tonightSuggestion,
    sleepEventCount,
  };
}

// ── Default state ─────────────────────────────────────────────────────────────

const defaultHistorySlice: ChildHistorySlice = {
  items: [],
  hasMore: false,
  loadingState: "idle",
  errorMessage: null,
};

// ── Child settings SQLite helpers ────────────────────────────────────────────

/** Map from ChildSettings camelCase keys to SQLite snake_case column names */
const SETTINGS_COL: Record<keyof ChildSettings, string> = {
  storiesPerNight: "stories_per_night",
  oneMoreStoryEnabled: "one_more_story_enabled",
  maxListeningMinutes: "max_listening_minutes",
  narratorVoiceId: "narrator_voice_id",
  playbackSpeed: "playback_speed",
  ambientSoundsEnabled: "ambient_sounds_enabled",
  whisperModeEnabled: "whisper_mode_enabled",
  primaryLanguage: "primary_language",
  secondaryLanguage: "secondary_language",
  autoDimEnabled: "auto_dim_enabled",
  bedtimeMinutes: "bedtime", // stored as "HH:MM" in existing bedtime column
  bilingualModeEnabled: "bilingual_mode_enabled",
  bilingualRatio: "bilingual_ratio",
};

function bedtimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 20) * 60 + (m ?? 0);
}

function minutesToBedtime(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

async function getSettingsDb(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync("lunaby.db");
  const cols = [
    "stories_per_night INTEGER",
    "one_more_story_enabled INTEGER DEFAULT 1",
    "max_listening_minutes INTEGER",
    "narrator_voice_id TEXT DEFAULT ''",
    "playback_speed TEXT DEFAULT 'normal'",
    "ambient_sounds_enabled INTEGER DEFAULT 1",
    "whisper_mode_enabled INTEGER DEFAULT 1",
    "primary_language TEXT DEFAULT 'en'",
    "secondary_language TEXT",
    "auto_dim_enabled INTEGER DEFAULT 1",
    "bilingual_mode_enabled INTEGER DEFAULT 0",
    "bilingual_ratio TEXT DEFAULT '50/50'",
  ];
  for (const col of cols) {
    try {
      await db.execAsync(`ALTER TABLE child_profiles ADD COLUMN ${col}`);
    } catch {}
  }
  return db;
}

type SettingsDbRow = {
  stories_per_night: number | null;
  one_more_story_enabled: number;
  max_listening_minutes: number | null;
  narrator_voice_id: string | null;
  playback_speed: string | null;
  ambient_sounds_enabled: number;
  whisper_mode_enabled: number;
  primary_language: string | null;
  secondary_language: string | null;
  auto_dim_enabled: number;
  bedtime: string | null;
  bilingual_mode_enabled: number | undefined; // P-1: may be absent on old rows
  bilingual_ratio: string | null | undefined;
};

const DEFAULT_CHILD_SETTINGS: ChildSettings = {
  storiesPerNight: null,
  oneMoreStoryEnabled: true,
  maxListeningMinutes: null,
  narratorVoiceId: "",
  playbackSpeed: "normal",
  ambientSoundsEnabled: true,
  whisperModeEnabled: true,
  primaryLanguage: "en",
  secondaryLanguage: null,
  autoDimEnabled: true,
  bedtimeMinutes: 1200, // 8:00pm default
  bilingualModeEnabled: false,
  bilingualRatio: "50/50",
};

function rowToSettings(row: SettingsDbRow): ChildSettings {
  return {
    storiesPerNight: row.stories_per_night ?? null,
    oneMoreStoryEnabled: row.one_more_story_enabled !== 0,
    maxListeningMinutes: row.max_listening_minutes ?? null,
    narratorVoiceId: row.narrator_voice_id ?? "",
    playbackSpeed: (row.playback_speed as PlaybackSpeed | null) ?? "normal",
    ambientSoundsEnabled: row.ambient_sounds_enabled !== 0,
    whisperModeEnabled: row.whisper_mode_enabled !== 0,
    primaryLanguage: row.primary_language ?? "en",
    secondaryLanguage: row.secondary_language ?? null,
    autoDimEnabled: row.auto_dim_enabled !== 0,
    bedtimeMinutes: row.bedtime ? bedtimeToMinutes(row.bedtime) : 1200,
    bilingualModeEnabled: (row.bilingual_mode_enabled ?? 0) !== 0,
    bilingualRatio: (row.bilingual_ratio as ChildSettings["bilingualRatio"] | null) ?? "50/50",
  };
}

// ── Library settings SQLite helpers ──────────────────────────────────────────

async function getLibraryDb(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync("lunaby.db");
  // Add columns if missing
  try {
    await db.execAsync(
      `ALTER TABLE child_profiles ADD COLUMN enabled_moods TEXT`,
    );
  } catch {}
  try {
    await db.execAsync(
      `ALTER TABLE child_profiles ADD COLUMN approval_mode TEXT DEFAULT 'all'`,
    );
  } catch {}
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS story_approvals (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      child_id TEXT NOT NULL,
      story_id TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      mood TEXT NOT NULL DEFAULT '',
      age_band TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      added_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);
  return db;
}

type SettingsRow = {
  enabled_moods: string | null;
  approval_mode: string | null;
};

type ApprovalRow = {
  story_id: string;
  title: string;
  mood: string;
  age_band: string;
  added_at: string;
};

const ALL_MOODS: StoryMood[] = [
  "cozy_calm",
  "magical_dreams",
  "giggles",
  "nature_animals",
  "brave_kind",
  "dreamy_sleepy",
];

const defaultLibrarySettings: ChildLibrarySettings = {
  enabledMoods: ALL_MOODS,
  approvalMode: "all",
  approvalQueue: [],
  loadingState: "idle",
  errorMessage: null,
};

function loadHandoffState(): Pick<
  ParentState,
  "handoffModeEnabled" | "bedtimeOrder"
> {
  const handoffModeEnabled =
    mmkv.getBoolean(MMKV_HANDOFF_KEY) ?? false;
  const orderJson = mmkv.getString(MMKV_BEDTIME_ORDER_KEY);
  const bedtimeOrder: string[] = orderJson
    ? (JSON.parse(orderJson) as string[])
    : [];
  return { handoffModeEnabled, bedtimeOrder };
}

const defaultParentState: ParentState = {
  children: [],
  loadingState: "idle",
  errorMessage: null,
  storyHistory: {},
  sleepInsights: {},
  librarySettings: {},
  childSettings: {},
  isOnline: true,
  ...loadHandoffState(),
  handoffMessage: null,
  activeChildId: null,
  allChildrenDoneTonight: false,
};

// ── Store ─────────────────────────────────────────────────────────────────────

export const useParentStore = create<ParentStore>()(
  immer((set, get) => ({
    state: defaultParentState,

    setState: (updater) =>
      set((store) => {
        updater(store.state);
      }),

    reset: () =>
      set((store) => {
        store.state = defaultParentState;
      }),

    fetchDashboard: async () => {
      set((store) => {
        store.state.loadingState = "loading";
        store.state.errorMessage = null;
      });
      try {
        const profiles = useProfileStore.getState().state.allProfiles;
        const db = await getDb();
        const children = await Promise.all(
          profiles.map((p) =>
            computeDashboardItem(db, p.id, p.name, p.avatarAnimal),
          ),
        );
        set((store) => {
          store.state.children = children;
          store.state.loadingState = "success";
        });
      } catch (err) {
        set((store) => {
          store.state.loadingState = "error";
          store.state.errorMessage =
            err instanceof Error ? err.message : "Failed to load dashboard";
        });
      }
    },

    computeSleepInsights: async (childId: string) => {
      set((store) => {
        store.state.sleepInsights[childId] = {
          data: null,
          loadingState: "loading",
          errorMessage: null,
        };
      });
      try {
        const db = await getDb();
        const data = await computeInsightsData(db, childId);
        set((store) => {
          store.state.sleepInsights[childId] = {
            data,
            loadingState: data === null ? "insufficient" : "success",
            errorMessage: null,
          };
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load sleep insights";
        set((store) => {
          store.state.sleepInsights[childId] = {
            data: null,
            loadingState: "error",
            errorMessage: message,
          };
        });
      }
    },

    setOnlineState: (online: boolean) => {
      const wasOffline = !get().state.isOnline;
      set((store) => {
        store.state.isOnline = online;
      });
      if (wasOffline && online) {
        // Reconnected — refresh dashboard and re-subscribe realtime
        void get().fetchDashboard();
        get().subscribeToChildActivity();
      }
    },

    subscribeToChildActivity: () => {
      // Clean up any existing channel first
      if (_realtimeChannel) {
        supabase.removeChannel(_realtimeChannel);
        _realtimeChannel = null;
      }
      _realtimeChannel = supabase
        .channel("story_progress_parent_dashboard")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "story_progress" },
          (payload) => {
            // DELETE events carry payload.new === {}; skip them to avoid
            // casting an empty object as ChildActivityRow and writing garbage state.
            if (payload.eventType === "DELETE") return;
            get().handleActivityUpdate(
              payload.new as ChildActivityRow,
            );
          },
        )
        .subscribe();
    },

    unsubscribeFromChildActivity: () => {
      if (_realtimeChannel) {
        supabase.removeChannel(_realtimeChannel);
        _realtimeChannel = null;
      }
    },

    handleActivityUpdate: (row: ChildActivityRow) => {
      const children = get().state.children;
      const idx = children.findIndex((c) => c.id === row.child_id);
      if (idx === -1) {
        // Unknown child — trigger full refresh (may be a new profile on another device)
        void get().fetchDashboard();
        return;
      }
      const tonightStatus: TonightStatus = row.is_completed
        ? "completed"
        : row.position_seconds > 0
          ? "in_progress"
          : "not_started";
      set((store) => {
        const child = store.state.children[idx];
        if (child) {
          child.tonightStatus = tonightStatus;
        }
      });
    },

    fetchChildSettings: async (childId: string) => {
      set((store) => {
        store.state.childSettings[childId] = {
          data: null,
          loadingState: "loading",
          errorMessage: null,
        };
      });
      try {
        const db = await getSettingsDb();
        const row = await db.getFirstAsync<SettingsDbRow>(
          // P-1: include bilingual columns so roundtrip reads work correctly
          `SELECT stories_per_night, one_more_story_enabled, max_listening_minutes,
                  narrator_voice_id, playback_speed, ambient_sounds_enabled,
                  whisper_mode_enabled, primary_language, secondary_language,
                  auto_dim_enabled, bedtime,
                  bilingual_mode_enabled, bilingual_ratio
           FROM child_profiles WHERE id = ?`,
          [childId],
        );
        const data: ChildSettings = row
          ? rowToSettings(row)
          : { ...DEFAULT_CHILD_SETTINGS };
        set((store) => {
          store.state.childSettings[childId] = {
            data,
            loadingState: "success",
            errorMessage: null,
          };
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load settings";
        set((store) => {
          store.state.childSettings[childId] = {
            data: null,
            loadingState: "error",
            errorMessage: message,
          };
        });
      }
    },

    updateChildSetting: async <K extends keyof ChildSettings>(
      childId: string,
      key: K,
      value: ChildSettings[K],
    ) => {
      const current = get().state.childSettings[childId]?.data;
      if (!current) return "Settings not loaded.";
      const previous = current[key];
      // Optimistic update
      set((store) => {
        const s = store.state.childSettings[childId]?.data;
        if (s) (s as ChildSettings)[key] = value;
      });
      try {
        const colName = SETTINGS_COL[key];
        // Convert values to the correct SQLite representation:
        // - booleans → 0/1
        // - bedtimeMinutes (number) → "HH:MM" string expected by the bedtime column
        // - all other values pass through unchanged
        let dbValue: string | number | boolean | null;
        if (typeof value === "boolean") {
          dbValue = value ? 1 : 0;
        } else if (key === "bedtimeMinutes" && typeof value === "number") {
          dbValue = minutesToBedtime(value);
        } else {
          dbValue = value as string | number | null;
        }
        const db = await getSettingsDb();
        await db.runAsync(
          `UPDATE child_profiles SET ${colName} = ? WHERE id = ?`,
          [dbValue as string | number | null, childId],
        );
        // Best-effort Supabase sync (non-blocking)
        supabase
          .from("child_profiles")
          .update({ [colName]: dbValue })
          .eq("id", childId)
          .then()
          .catch(() => {});
        return undefined;
      } catch {
        // Rollback
        set((store) => {
          const s = store.state.childSettings[childId]?.data;
          if (s) (s as ChildSettings)[key] = previous;
        });
        return "Couldn't save setting. Please try again.";
      }
    },

    saveChildBedtime: async (childId: string, bedtimeMinutes: number) => {
      // Optimistic update in store
      set((store) => {
        const s = store.state.childSettings[childId]?.data;
        if (s) s.bedtimeMinutes = bedtimeMinutes;
      });
      try {
        // ChildProfileService handles UTC conversion, SQLite write,
        // Supabase sync, and BedtimeScheduler.schedule
        const { updateBedtime } = await import("@/services/profile/ChildProfileService");
        await updateBedtime(childId, bedtimeMinutes);
      } catch {
        // No rollback needed — slider can be adjusted again
      }
    },

    fetchChildLibrarySettings: async (childId: string) => {
      set((store) => {
        store.state.librarySettings[childId] = {
          ...(store.state.librarySettings[childId] ?? defaultLibrarySettings),
          loadingState: "loading",
          errorMessage: null,
        };
      });
      try {
        const db = await getLibraryDb();
        const row = await db.getFirstAsync<SettingsRow>(
          `SELECT enabled_moods, approval_mode FROM child_profiles WHERE id = ?`,
          [childId],
        );
        const enabledMoods: StoryMood[] = row?.enabled_moods
          ? (JSON.parse(row.enabled_moods) as StoryMood[])
          : ALL_MOODS;
        const approvalMode: ApprovalMode =
          (row?.approval_mode as ApprovalMode | null) ?? "all";
        const queueRows = await db.getAllAsync<ApprovalRow>(
          `SELECT story_id, title, mood, age_band, added_at
           FROM story_approvals WHERE child_id = ? AND status = 'pending'
           ORDER BY added_at DESC`,
          [childId],
        );
        const approvalQueue: ApprovalQueueItem[] = queueRows.map((r) => ({
          storyId: r.story_id,
          title: r.title,
          mood: r.mood as StoryMood,
          ageBand: r.age_band,
          addedAt: r.added_at,
        }));
        set((store) => {
          store.state.librarySettings[childId] = {
            enabledMoods,
            approvalMode,
            approvalQueue,
            loadingState: "success",
            errorMessage: null,
          };
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load library settings";
        set((store) => {
          store.state.librarySettings[childId] = {
            ...(store.state.librarySettings[childId] ?? defaultLibrarySettings),
            loadingState: "error",
            errorMessage: message,
          };
        });
      }
    },

    updateChildMoods: async (childId: string, moods: StoryMood[]) => {
      const previous =
        get().state.librarySettings[childId]?.enabledMoods ?? ALL_MOODS;
      // Optimistic update
      set((store) => {
        if (store.state.librarySettings[childId]) {
          store.state.librarySettings[childId]!.enabledMoods = moods;
        }
      });
      try {
        const db = await getLibraryDb();
        await db.runAsync(
          `UPDATE child_profiles SET enabled_moods = ? WHERE id = ?`,
          [JSON.stringify(moods), childId],
        );
        // Best-effort Supabase sync
        supabase
          .from("child_profiles")
          .update({ enabled_moods: moods })
          .eq("id", childId)
          .then()
          .catch(() => {});
        return { success: true };
      } catch (err) {
        // Rollback
        set((store) => {
          if (store.state.librarySettings[childId]) {
            store.state.librarySettings[childId]!.enabledMoods = previous;
          }
        });
        return {
          success: false,
          error: "Couldn't save mood settings. Please try again.",
        };
      }
    },

    updateApprovalMode: async (childId: string, mode: ApprovalMode) => {
      const previous =
        get().state.librarySettings[childId]?.approvalMode ?? "all";
      // Optimistic update
      set((store) => {
        if (store.state.librarySettings[childId]) {
          store.state.librarySettings[childId]!.approvalMode = mode;
        }
      });
      try {
        const db = await getLibraryDb();
        await db.runAsync(
          `UPDATE child_profiles SET approval_mode = ? WHERE id = ?`,
          [mode, childId],
        );
        supabase
          .from("child_profiles")
          .update({ approval_mode: mode })
          .eq("id", childId)
          .then()
          .catch(() => {});
        return { success: true };
      } catch (err) {
        set((store) => {
          if (store.state.librarySettings[childId]) {
            store.state.librarySettings[childId]!.approvalMode = previous;
          }
        });
        return {
          success: false,
          error: "Couldn't save approval mode. Please try again.",
        };
      }
    },

    approveStory: async (childId: string, storyId: string) => {
      set((store) => {
        const settings = store.state.librarySettings[childId];
        if (settings) {
          settings.approvalQueue = settings.approvalQueue.filter(
            (item) => item.storyId !== storyId,
          );
        }
      });
      try {
        const db = await getLibraryDb();
        await db.runAsync(
          `UPDATE story_approvals SET status = 'approved'
           WHERE child_id = ? AND story_id = ?`,
          [childId, storyId],
        );
      } catch {}
    },

    rejectStory: async (childId: string, storyId: string) => {
      set((store) => {
        const settings = store.state.librarySettings[childId];
        if (settings) {
          settings.approvalQueue = settings.approvalQueue.filter(
            (item) => item.storyId !== storyId,
          );
        }
      });
      try {
        const db = await getLibraryDb();
        await db.runAsync(
          `UPDATE story_approvals SET status = 'rejected'
           WHERE child_id = ? AND story_id = ?`,
          [childId, storyId],
        );
      } catch {}
    },

    fetchStoryHistory: async (childId: string, page: number) => {
      const currentSlice =
        get().state.storyHistory[childId] ?? defaultHistorySlice;

      // Don't re-fetch if already loading
      if (currentSlice.loadingState === "loading") return;

      set((store) => {
        store.state.storyHistory[childId] = {
          ...(store.state.storyHistory[childId] ?? defaultHistorySlice),
          loadingState: "loading",
          errorMessage: null,
        };
      });

      try {
        const db = await getDb();
        const items = await fetchHistoryPage(db, childId, page);
        const hasMore = items.length === HISTORY_PAGE_SIZE;

        set((store) => {
          const existing = store.state.storyHistory[childId];
          const prevItems = page === 0 ? [] : (existing?.items ?? []);
          store.state.storyHistory[childId] = {
            items: [...prevItems, ...items],
            hasMore,
            loadingState: "success",
            errorMessage: null,
          };
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load story history";
        set((store) => {
          store.state.storyHistory[childId] = {
            ...(store.state.storyHistory[childId] ?? defaultHistorySlice),
            loadingState: "error",
            errorMessage: message,
          };
        });
      }
    },

    // ── Handoff mode actions ───────────────────────────────────────────────────

    saveBedtimeOrder: async (order: string[]) => {
      const previous = get().state.bedtimeOrder;
      set((store) => { store.state.bedtimeOrder = order; });
      mmkv.set(MMKV_BEDTIME_ORDER_KEY, JSON.stringify(order));
      try {
        supabase
          .from("parent_profiles")
          .update({ bedtime_order: order })
          .eq("user_id", (await supabase.auth.getUser()).data.user?.id ?? "")
          .then()
          .catch(() => {});
      } catch {
        set((store) => { store.state.bedtimeOrder = previous; });
        mmkv.set(MMKV_BEDTIME_ORDER_KEY, JSON.stringify(previous));
      }
    },

    setHandoffMode: async (enabled: boolean) => {
      const previous = get().state.handoffModeEnabled;
      set((store) => { store.state.handoffModeEnabled = enabled; });
      mmkv.set(MMKV_HANDOFF_KEY, enabled);
      try {
        supabase
          .from("parent_profiles")
          .update({ handoff_mode_enabled: enabled })
          .eq("user_id", (await supabase.auth.getUser()).data.user?.id ?? "")
          .then()
          .catch(() => {});
      } catch {
        set((store) => { store.state.handoffModeEnabled = previous; });
        mmkv.set(MMKV_HANDOFF_KEY, previous);
      }
    },

    triggerHandoff: () => {
      const { bedtimeOrder, activeChildId, children } = get().state;
      const idx = bedtimeOrder.indexOf(activeChildId ?? "");
      const nextIdx = idx + 1;
      if (nextIdx >= bedtimeOrder.length) {
        set((store) => {
          store.state.allChildrenDoneTonight = true;
          store.state.handoffMessage = null;
        });
        return;
      }
      const nextChildId = bedtimeOrder[nextIdx]!;
      const nextChild = children.find((c) => c.id === nextChildId);
      set((store) => {
        store.state.activeChildId = nextChildId;
        store.state.handoffMessage = `Now it's ${nextChild?.name ?? "the next child"}'s turn!`;
      });
    },

    clearHandoffMessage: () => {
      set((store) => { store.state.handoffMessage = null; });
    },
  })),
);
