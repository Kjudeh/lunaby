export const MOODS = [
  { id: "cozy_calm", label: "Cozy & Calm", emoji: "🍵" },
  { id: "magical_dreams", label: "Magical Dreams", emoji: "🌟" },
  { id: "giggles", label: "Giggles", emoji: "😄" },
  { id: "nature_animals", label: "Nature & Animals", emoji: "🦋" },
  { id: "brave_kind", label: "Brave & Kind", emoji: "🦁" },
  { id: "dreamy_sleepy", label: "Dreamy & Sleepy", emoji: "🌙" },
] as const;

export type StoryMood = (typeof MOODS)[number]["id"];
