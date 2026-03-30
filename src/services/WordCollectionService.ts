/**
 * WordCollectionService — offline-first word collection (Story 9.5).
 * Writes to local SQLite immediately; syncs to Supabase in background.
 */
import * as SQLite from "expo-sqlite";

import { supabase } from "@/lib/supabase";
import type { VocabEntry } from "@/types/story";
import {
  insertWordIfNotExists,
  getWordsByChild,
  getUnsynced,
  markSynced,
  type WordCollectionRow,
} from "@/db/queries/wordCollections";

export interface WordCollectionEntry {
  id: string;
  childId: string;
  storyId: string;
  word: string;
  language: string;
  translation: string;
  illustrationUrl: string | null;
  collectedAt: string;
}

function rowToEntry(r: WordCollectionRow): WordCollectionEntry {
  return {
    id: r.id,
    childId: r.child_id,
    storyId: r.story_id,
    word: r.word,
    language: r.language,
    translation: r.translation,
    illustrationUrl: r.illustration_url,
    collectedAt: r.collected_at,
  };
}

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  return SQLite.openDatabaseAsync("lunaby.db");
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export const WordCollectionService = {
  /**
   * Save a vocab entry to the child's word collection.
   * SQLite write is awaited; Supabase sync is fire-and-forget.
   */
  async saveWord(
    entry: VocabEntry,
    childId: string,
    storyId: string,
  ): Promise<void> {
    const db = await getDb();
    const now = new Date().toISOString();
    const id = generateId();

    await insertWordIfNotExists(db, {
      id,
      child_id: childId,
      story_id: storyId,
      word: entry.word,
      language: entry.language,
      translation: entry.translation,
      illustration_url: entry.illustrationUrl ?? null,
      collected_at: now,
    });

    // Fire-and-forget Supabase sync
    void WordCollectionService.syncToSupabase(childId);
  },

  /** Read all collected words for a child from local SQLite. */
  async getWordsForChild(childId: string): Promise<WordCollectionEntry[]> {
    const db = await getDb();
    const rows = await getWordsByChild(db, childId);
    return rows.map(rowToEntry);
  },

  /** Push all unsynced local rows to Supabase. */
  async syncToSupabase(childId: string): Promise<void> {
    const db = await getDb();
    const unsynced = await getUnsynced(db, childId);
    if (!unsynced.length) return;

    for (const row of unsynced) {
      const { error } = await supabase.from("word_collections").upsert(
        {
          id: row.id,
          child_id: row.child_id,
          story_id: row.story_id,
          word: row.word,
          language: row.language,
          // Supabase schema doesn't have translation/illustration yet; stored locally only
          collected_at: row.collected_at,
        },
        { onConflict: "child_id,word,language" },
      );

      if (!error) {
        await markSynced(db, row.id);
      }
    }
  },
};
