import type { StoryMood } from "@/constants/moods";

export type AvatarAnimal =
  | "fox"
  | "koala"
  | "lion"
  | "bunny"
  | "owl"
  | "dolphin"
  | "bear"
  | "unicorn";

export const AGE_BANDS = [
  {
    id: "dreamer" as const,
    label: "Dreamer",
    range: "1–3",
    description: "Simple, soothing tales",
  },
  {
    id: "explorer" as const,
    label: "Explorer",
    range: "4–6",
    description: "Curious adventures",
  },
  {
    id: "adventurer" as const,
    label: "Adventurer",
    range: "7–10",
    description: "Epic quests",
  },
] as const;

export type AgeBand = (typeof AGE_BANDS)[number]["id"];

export interface ChildProfile {
  id: string;
  parentId: string;
  /** Decrypted child name (PII — never store plaintext in SQLite) */
  name: string;
  /** Decrypted companion name */
  companionName: string;
  avatarAnimal: AvatarAnimal;
  /** Alias kept for backward-compat with store consumers */
  avatarKey: AvatarAnimal;
  ageBand: AgeBand;
  language: string;
  bedtime: string;
  syncPending: boolean;
  createdAt: string; // ISO 8601
  updatedAt: string;
  /** Parent-controlled mood filter (FR28). Undefined = all moods enabled. */
  enabledMoods?: StoryMood[];
}

export interface ParentSession {
  expiresAt: string | null; // ISO 8601
}

/** Input type for profile creation (before encryption / ID generation) */
export interface CreateChildProfileInput {
  parentId: string;
  childName: string;
  companionName: string;
  avatarAnimal: AvatarAnimal;
  ageBand: AgeBand;
  language?: string;
  bedtime?: string;
}
