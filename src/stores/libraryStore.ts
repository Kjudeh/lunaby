import * as SQLite from "expo-sqlite";
import { create } from "zustand";
import { immer } from "zustand/middleware/immer";

import type { StoryMood } from "@/constants/moods";
import { seedLocalStoriesIfNeeded } from "@/dev/seedLocalStories";
import { mmkv } from "@/lib/storage";
import { supabase } from "@/lib/supabase";
import type { AgeBand } from "@/types/profile";
import type { StoryMetadata } from "@/types/story";

type LoadingState = "idle" | "loading" | "success" | "error";
export type DownloadState = "idle" | "downloading" | "downloaded" | "error";

interface TonightCache {
  storyId: string;
  selectedAt: string;
}

interface LibraryState {
  stories: StoryMetadata[];
  downloadedStoryIds: string[];
  tonightsStoryId: string | null;
  tonightStory: StoryMetadata | null;
  tonightStatus: LoadingState;
  activeFilters: { mood: string | null; ageBand: string | null };
  status: LoadingState;
  error: string | null;
  lastSyncAt: string | null;
  downloadStates: Record<string, DownloadState>;
  downloadProgress: Record<string, number>;
}

interface LibraryStore {
  state: LibraryState;
  setState: (updater: (draft: LibraryState) => void) => void;
  reset: () => void;
  loadLibrary: () => Promise<void>;
  getStoriesByMood: (mood: StoryMood, ageBand: AgeBand) => StoryMetadata[];
  getVisibleStories: (
    mood: StoryMood,
    ageBand: AgeBand,
    isOffline: boolean,
  ) => StoryMetadata[];
  syncFromSupabase: () => Promise<void>;
  setDownloadState: (storyId: string, state: DownloadState) => void;
  setDownloadProgress: (storyId: string, progress: number) => void;
  selectTonightStory: (
    profileId: string,
    ageBand: AgeBand,
    preferredMood: StoryMood,
    enabledMoods?: StoryMood[],
  ) => Promise<void>;
  checkAndRefreshTonightStory: (
    profileId: string,
    ageBand: AgeBand,
    preferredMood: StoryMood,
    enabledMoods?: StoryMood[],
  ) => Promise<void>;
}

const LAST_SYNC_KEY = "library:lastSyncAt";
const EPOCH = "1970-01-01T00:00:00.000Z";

const defaultLibraryState: LibraryState = {
  stories: [],
  downloadedStoryIds: [],
  tonightsStoryId: null,
  tonightStory: null,
  tonightStatus: "idle",
  activeFilters: { mood: null, ageBand: null },
  status: "idle",
  error: null,
  lastSyncAt: null,
  downloadStates: {},
  downloadProgress: {},
};

function tonightKey(profileId: string): string {
  return `tonightStory:${profileId}`;
}

function isStale(selectedAt: string): boolean {
  return new Date(selectedAt).toDateString() !== new Date().toDateString();
}

function sevenDaysAgo(): string {
  return new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
}

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync("lunaby.db");
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS stories (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      mood TEXT NOT NULL,
      age_band TEXT NOT NULL,
      duration_seconds INTEGER NOT NULL,
      cover_url TEXT,
      body TEXT,
      status TEXT NOT NULL DEFAULT 'published',
      is_downloaded INTEGER NOT NULL DEFAULT 0,
      last_listened_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  return db;
}

type StoryRow = {
  id: string;
  title: string;
  mood: string;
  age_band: string;
  duration_seconds: number;
  cover_url: string | null;
  body?: string | null;
  last_listened_at?: string | null;
  created_at?: string;
  is_downloaded?: number;
};

function rowToMetadata(row: StoryRow): StoryMetadata {
  return {
    id: row.id,
    title: row.title,
    mood: row.mood as StoryMood,
    ageBand: row.age_band as AgeBand,
    durationSeconds: row.duration_seconds,
    coverUrl: row.cover_url ?? "",
    audioUrl: "",
    colorThemeKey: row.mood,
    body: row.body ?? undefined,
  };
}

export const useLibraryStore = create<LibraryStore>()(
  immer((set, get) => ({
    state: defaultLibraryState,
    setState: (updater) =>
      set((store) => {
        updater(store.state);
      }),
    reset: () =>
      set((store) => {
        store.state = defaultLibraryState;
      }),

    loadLibrary: async () => {
      set((store) => {
        store.state.status = "loading";
        store.state.error = null;
      });
      try {
        const db = await getDb();
        const rows = await db.getAllAsync<StoryRow>(
          "SELECT * FROM stories WHERE status = 'published'",
        );
        set((store) => {
          store.state.stories = rows.map(rowToMetadata);
          store.state.status = "success";
          // P-1: Hydrate downloadStates from the persisted is_downloaded column
          for (const row of rows) {
            if (row.is_downloaded === 1) {
              store.state.downloadStates[row.id] = "downloaded";
              if (!store.state.downloadedStoryIds.includes(row.id)) {
                store.state.downloadedStoryIds.push(row.id);
              }
            }
          }
        });
      } catch (err) {
        set((store) => {
          store.state.status = "error";
          store.state.error =
            err instanceof Error ? err.message : "Unknown error";
        });
      }
    },

    getStoriesByMood: (mood: StoryMood, ageBand: AgeBand): StoryMetadata[] => {
      return get().state.stories.filter(
        (s) => s.mood === mood && s.ageBand === ageBand,
      );
    },

    getVisibleStories: (
      mood: StoryMood,
      ageBand: AgeBand,
      isOffline: boolean,
    ): StoryMetadata[] => {
      const stories = get().getStoriesByMood(mood, ageBand);
      if (!isOffline) return stories;
      const { downloadStates } = get().state;
      return stories.filter((s) => downloadStates[s.id] === "downloaded");
    },

    setDownloadState: (storyId: string, downloadState: DownloadState) => {
      set((store) => {
        store.state.downloadStates[storyId] = downloadState;
        if (downloadState === "downloaded") {
          if (!store.state.downloadedStoryIds.includes(storyId)) {
            store.state.downloadedStoryIds.push(storyId);
          }
        }
      });
    },

    setDownloadProgress: (storyId: string, progress: number) => {
      set((store) => {
        store.state.downloadProgress[storyId] = progress;
      });
    },

    syncFromSupabase: async () => {
      // When Supabase credentials are not configured, seed local dev data instead
      if (
        !process.env["EXPO_PUBLIC_SUPABASE_URL"] ||
        process.env["EXPO_PUBLIC_SUPABASE_URL"] === "https://placeholder.supabase.co"
      ) {
        await seedLocalStoriesIfNeeded();
        await get().loadLibrary();
        return;
      }

      try {
        const lastSyncAt = mmkv.getString(LAST_SYNC_KEY) ?? EPOCH;

        const { data: rows, error } = (await supabase
          .from("stories")
          .select(
            "id, title, mood, age_band, duration_seconds, cover_url, status, created_at",
          )
          .gt("updated_at", lastSyncAt)
          .order("updated_at", { ascending: true })) as unknown as {
          data:
            | {
                id: string;
                title: string;
                mood: string;
                age_band: string;
                duration_seconds: number;
                cover_url: string | null;
                status: string;
                created_at: string;
              }[]
            | null;
          error: { message: string } | null;
        };

        if (error || !rows) return;

        const db = await getDb();

        // Separate published vs draft
        const published = rows.filter((r) => r.status !== "draft");
        const draftIds = rows
          .filter((r) => r.status === "draft")
          .map((r) => r.id);

        // Upsert published stories
        for (const row of published) {
          await db.runAsync(
            `INSERT INTO stories (id, title, mood, age_band, duration_seconds, cover_url, status, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
               title = excluded.title,
               mood = excluded.mood,
               age_band = excluded.age_band,
               duration_seconds = excluded.duration_seconds,
               cover_url = excluded.cover_url,
               status = excluded.status,
               created_at = excluded.created_at`,
            [
              row.id,
              row.title,
              row.mood,
              row.age_band,
              row.duration_seconds,
              row.cover_url ?? null,
              row.status,
              row.created_at,
            ],
          );
        }

        // Remove draft stories from SQLite
        if (draftIds.length > 0) {
          const placeholders = draftIds.map(() => "?").join(",");
          await db.runAsync(
            `DELETE FROM stories WHERE id IN (${placeholders})`,
            draftIds,
          );
        }

        // Update lastSyncAt
        const now = new Date().toISOString();
        mmkv.set(LAST_SYNC_KEY, now);
        set((store) => {
          store.state.lastSyncAt = now;
        });

        await get().loadLibrary();
      } catch {
        // Non-fatal — offline-tolerant
      }
    },

    selectTonightStory: async (
      profileId: string,
      ageBand: AgeBand,
      preferredMood: StoryMood,
      enabledMoods?: StoryMood[],
    ) => {
      set((store) => {
        store.state.tonightStatus = "loading";
      });
      try {
        const db = await getDb();
        const cutoff = sevenDaysAgo();

        // Step 1: preferred mood + age band, excluding recent listens
        let candidates = await db.getAllAsync<StoryRow>(
          `SELECT * FROM stories
           WHERE status = 'published'
             AND age_band = ?
             AND mood = ?
           ORDER BY created_at DESC`,
          [ageBand, preferredMood],
        );
        candidates = candidates
          .filter((s) => !s.last_listened_at || s.last_listened_at < cutoff)
          .sort((a, b) =>
            (b.created_at ?? "").localeCompare(a.created_at ?? ""),
          );

        // Step 2: fallback — any enabled mood, age band, excluding recent listens
        if (candidates.length === 0) {
          const moodsToSearch =
            enabledMoods && enabledMoods.length > 0 ? enabledMoods : null;
          let all: StoryRow[];
          if (moodsToSearch) {
            const placeholders = moodsToSearch.map(() => "?").join(",");
            all = await db.getAllAsync<StoryRow>(
              `SELECT * FROM stories
               WHERE status = 'published'
                 AND age_band = ?
                 AND mood IN (${placeholders})
               ORDER BY created_at DESC`,
              [ageBand, ...moodsToSearch],
            );
          } else {
            all = await db.getAllAsync<StoryRow>(
              `SELECT * FROM stories
               WHERE status = 'published'
                 AND age_band = ?
               ORDER BY created_at DESC`,
              [ageBand],
            );
          }
          candidates = all
            .filter((s) => !s.last_listened_at || s.last_listened_at < cutoff)
            .sort((a, b) =>
              (b.created_at ?? "").localeCompare(a.created_at ?? ""),
            );
        }

        // Step 3: if still empty, remove recency restriction entirely
        if (candidates.length === 0) {
          const all = await db.getAllAsync<StoryRow>(
            `SELECT * FROM stories
             WHERE status = 'published'
               AND age_band = ?
             ORDER BY created_at DESC`,
            [ageBand],
          );
          candidates = all.sort((a, b) =>
            (b.created_at ?? "").localeCompare(a.created_at ?? ""),
          );
        }

        const picked = candidates[0] ?? null;
        const story = picked ? rowToMetadata(picked) : null;

        // Cache in MMKV
        if (story) {
          const cache: TonightCache = {
            storyId: story.id,
            selectedAt: new Date().toISOString(),
          };
          mmkv.set(tonightKey(profileId), JSON.stringify(cache));
        }

        set((store) => {
          store.state.tonightStory = story;
          store.state.tonightStatus = "success";
        });
      } catch {
        set((store) => {
          store.state.tonightStatus = "error";
        });
      }
    },

    checkAndRefreshTonightStory: async (
      profileId: string,
      ageBand: AgeBand,
      preferredMood: StoryMood,
      enabledMoods?: StoryMood[],
    ) => {
      const cached = mmkv.getString(tonightKey(profileId));
      if (cached) {
        let parsedCache: TonightCache | null = null;
        try {
          parsedCache = JSON.parse(cached) as TonightCache;
        } catch {
          // Corrupted MMKV entry (e.g. truncated write from an OOM kill) —
          // clear it and fall through to re-select a story.
          mmkv.delete(tonightKey(profileId));
        }
        if (!parsedCache) {
          await get().selectTonightStory(profileId, ageBand, preferredMood, enabledMoods);
          return;
        }
        const { storyId, selectedAt } = parsedCache;
        if (!isStale(selectedAt)) {
          // Load full story from SQLite by id
          try {
            const db = await getDb();
            const row = await db.getFirstAsync<StoryRow>(
              "SELECT * FROM stories WHERE id = ?",
              [storyId],
            );
            if (row) {
              set((store) => {
                store.state.tonightStory = rowToMetadata(row);
                store.state.tonightStatus = "success";
              });
              return;
            }
          } catch {
            // fall through to re-select
          }
        }
      }
      await get().selectTonightStory(profileId, ageBand, preferredMood, enabledMoods);
    },
  })),
);
