import type { StoryMood } from "@/constants/moods";

import type { AgeBand } from "./profile";

export type { StoryMood };

/** A vocabulary word spotlighted during story playback (Story 9.4). */
export interface VocabEntry {
  word: string;
  language: string;
  translation: string;
  /** Remote URL for the word's illustration image */
  illustrationUrl: string;
  /** Audio position (ms) at which to trigger the spotlight card */
  triggerMs: number;
}

export interface StoryMetadata {
  id: string;
  title: string;
  durationSeconds: number;
  mood: StoryMood;
  ageBand: AgeBand;
  audioUrl: string;
  coverUrl: string;
  colorThemeKey: string;
  /** Base URL for language-specific audio tracks: `${audio_base_url}/audio_${lang}.aac` */
  audio_base_url?: string;
  /** BCP-47 short language codes available for this story (e.g. ["en", "es", "fr"]) */
  available_languages?: string[];
  /** Vocabulary spotlight entries for this story (Story 9.4) */
  vocabulary?: VocabEntry[];
  /** Whether this story is free to play without a subscription (Story 10.1) */
  is_free?: boolean;
  /**
   * Full narrative text for text-mode reading (dev mode / offline fallback).
   * Use {{childName}} as a placeholder — it is substituted at display time.
   */
  body?: string;
}
