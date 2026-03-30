/**
 * Dream Badge and Globe Trotter Badge definitions and award celebration copy.
 */

export type DreamBadgeId =
  | "first_dream"
  | "dream_keeper"
  | "star_collector"
  | "deep_dreamer"
  | "bookshelf_full"
  | "dream_champion";

export interface DreamBadge {
  id: DreamBadgeId;
  name: string;
  icon: string;
  type: "dream";
}

export const DREAM_BADGES: DreamBadge[] = [
  { id: "first_dream",    name: "First Dream",    icon: "⭐", type: "dream" },
  { id: "dream_keeper",   name: "Dream Keeper",   icon: "🌙", type: "dream" },
  { id: "star_collector", name: "Star Collector", icon: "✨", type: "dream" },
  { id: "deep_dreamer",   name: "Deep Dreamer",   icon: "🌊", type: "dream" },
  { id: "bookshelf_full", name: "Bookshelf Full", icon: "📚", type: "dream" },
  { id: "dream_champion", name: "Dream Champion", icon: "💫", type: "dream" },
] as const;

export const BADGE_BY_ID: Record<DreamBadgeId, DreamBadge> = Object.fromEntries(
  DREAM_BADGES.map((b) => [b.id, b]),
) as Record<DreamBadgeId, DreamBadge>;

// ── Award celebration copy ─────────────────────────────────────────────────

export interface BadgeCopyVariant {
  template: string; // supports {name}
}

export const BADGE_AWARD_COPY: Record<
  DreamBadgeId,
  Record<string, BadgeCopyVariant[]>
> = {
  first_dream: {
    en: [
      { template: "You did it, {name}! Your very first Lunaby story! ⭐" },
      { template: "First story done, {name}! This is just the beginning! ⭐" },
      { template: "Amazing, {name}! You've started your dream journey! ⭐" },
    ],
    es: [
      { template: "¡Lo lograste, {name}! ¡Tu primer cuento de Lunaby! ⭐" },
      { template: "¡Primer cuento terminado, {name}! ¡Esto es solo el comienzo! ⭐" },
      { template: "¡Increíble, {name}! ¡Has comenzado tu viaje de sueños! ⭐" },
    ],
  },
  dream_keeper: {
    en: [
      { template: "Seven nights, {name}! You're officially a Dream Keeper! 🌙" },
      { template: "A whole week, {name}! Roxy is so proud of you! 🌙" },
      { template: "You've kept the dream alive for 7 nights, {name}! 🌙" },
    ],
    es: [
      { template: "¡Siete noches, {name}! ¡Eres oficialmente un Guardián de Sueños! 🌙" },
      { template: "¡Una semana completa, {name}! ¡Roxy está muy orgullosa de ti! 🌙" },
      { template: "¡Has mantenido el sueño vivo 7 noches, {name}! 🌙" },
    ],
  },
  star_collector: {
    en: [
      { template: "10 stories, {name}! You're a Star Collector! ✨" },
      { template: "Wow, {name}! Ten whole stories — you're shining! ✨" },
      { template: "A constellation of stories, {name}! ✨" },
    ],
    es: [
      { template: "¡10 cuentos, {name}! ¡Eres un Coleccionador de Estrellas! ✨" },
      { template: "¡Guau, {name}! Diez cuentos completos — ¡estás brillando! ✨" },
      { template: "¡Una constelación de cuentos, {name}! ✨" },
    ],
  },
  deep_dreamer: {
    en: [
      { template: "You listened all the way through, {name}! Deep Dreamer! 🌊" },
      { template: "A 20-minute story, {name}! Your focus is incredible! 🌊" },
      { template: "All the way to the end, {name}! You're a Deep Dreamer! 🌊" },
    ],
    es: [
      { template: "¡Escuchaste hasta el final, {name}! ¡Gran Soñador! 🌊" },
      { template: "¡Un cuento de 20 minutos, {name}! ¡Tu concentración es increíble! 🌊" },
      { template: "¡Hasta el final, {name}! ¡Eres un Gran Soñador! 🌊" },
    ],
  },
  bookshelf_full: {
    en: [
      { template: "25 stories, {name}! Your bookshelf is FULL! 📚" },
      { template: "A whole library, {name}! Bookshelf Full! 📚" },
      { template: "Twenty-five stories, {name}! You're a true reader! 📚" },
    ],
    es: [
      { template: "¡25 cuentos, {name}! ¡Tu estantería está LLENA! 📚" },
      { template: "¡Toda una biblioteca, {name}! ¡Estantería Completa! 📚" },
      { template: "¡Veinticinco cuentos, {name}! ¡Eres un verdadero lector! 📚" },
    ],
  },
  dream_champion: {
    en: [
      { template: "30 nights, {name}! You are the Dream Champion! 💫" },
      { template: "A whole month, {name}! Dream Champion crowned! 💫" },
      { template: "Thirty nights, {name}! No one dreams like you! 💫" },
    ],
    es: [
      { template: "¡30 noches, {name}! ¡Eres el Campeón de los Sueños! 💫" },
      { template: "¡Un mes entero, {name}! ¡Campeón de Sueños coronado! 💫" },
      { template: "¡Treinta noches, {name}! ¡Nadie sueña como tú! 💫" },
    ],
  },
};

export function pickBadgeAwardText(
  badgeId: DreamBadgeId,
  name: string,
  locale = "en",
): string {
  const langCode = locale.split("-")[0] ?? "en";
  const variants =
    BADGE_AWARD_COPY[badgeId][langCode] ??
    BADGE_AWARD_COPY[badgeId]["en"] ??
    [];
  if (variants.length === 0) return `You earned ${BADGE_BY_ID[badgeId]?.name ?? badgeId}, ${name}!`;
  const variant = variants[Math.floor(Math.random() * variants.length)]!;
  return variant.template.replace("{name}", name);
}

// ── Globe Trotter Badge definitions ───────────────────────────────────────────

export type GlobeTrotterId =
  | "first_words"
  | "explorer"
  | "bilingual_star"
  | "world_dreamer"
  | "global_champion";

export interface GlobeTrotterBadge {
  id: GlobeTrotterId;
  name: string;
  icon: string;
  type: "globe_trotter";
}

export const GLOBE_TROTTER_BADGES: GlobeTrotterBadge[] = [
  { id: "first_words",     name: "First Words",     icon: "🌍", type: "globe_trotter" },
  { id: "explorer",        name: "Explorer",         icon: "🗺️", type: "globe_trotter" },
  { id: "bilingual_star",  name: "Bilingual Star",   icon: "⭐", type: "globe_trotter" },
  { id: "world_dreamer",   name: "World Dreamer",    icon: "🌐", type: "globe_trotter" },
  { id: "global_champion", name: "Global Champion",  icon: "👑", type: "globe_trotter" },
] as const;

export const GLOBE_BADGE_BY_ID: Record<GlobeTrotterId, GlobeTrotterBadge> =
  Object.fromEntries(
    GLOBE_TROTTER_BADGES.map((b) => [b.id, b]),
  ) as Record<GlobeTrotterId, GlobeTrotterBadge>;

// ── Globe Trotter celebration copy ────────────────────────────────────────────

export const GLOBE_TROTTER_AWARD_COPY: Record<
  GlobeTrotterId,
  Record<string, BadgeCopyVariant[]>
> = {
  first_words: {
    en: [
      { template: "Amazing, {name}! You've heard 10 words in a new language! 🌍" },
      { template: "Wow, {name}! Your first words in another language! 🌍" },
      { template: "Language explorer, {name}! 10 new words unlocked! 🌍" },
    ],
    es: [
      { template: "¡Increíble, {name}! ¡Has escuchado 10 palabras en un nuevo idioma! 🌍" },
      { template: "¡Guau, {name}! ¡Tus primeras palabras en otro idioma! 🌍" },
      { template: "¡Explorador de idiomas, {name}! ¡10 palabras nuevas desbloqueadas! 🌍" },
    ],
    fr: [
      { template: "Incroyable, {name}! Tu as entendu 10 mots dans une nouvelle langue! 🌍" },
    ],
  },
  explorer: {
    en: [
      { template: "Amazing, {name}! Your first story in a new language! 🗺️" },
      { template: "Explorer badge earned, {name}! Adventure awaits! 🗺️" },
      { template: "You did it, {name}! A whole story in another language! 🗺️" },
    ],
    es: [
      { template: "¡Increíble, {name}! ¡Tu primera historia en español! 🗺️" },
      { template: "¡Insignia de Explorador, {name}! ¡La aventura te espera! 🗺️" },
      { template: "¡Lo lograste, {name}! ¡Toda una historia en otro idioma! 🗺️" },
    ],
    fr: [
      { template: "Incroyable, {name}! Ta première histoire en français! 🗺️" },
      { template: "Badge Explorateur, {name}! L'aventure vous attend! 🗺️" },
    ],
  },
  bilingual_star: {
    en: [
      { template: "7 bilingual nights, {name}! You're a Bilingual Star! ⭐" },
      { template: "A whole week bilingual, {name}! Shining bright! ⭐" },
      { template: "You've spoken two languages for 7 nights, {name}! ⭐" },
    ],
    es: [
      { template: "¡Siete noches bilingüe, {name}! ¡Eres una Estrella Bilingüe! ⭐" },
      { template: "¡Una semana bilingüe, {name}! ¡Brillando con fuerza! ⭐" },
      { template: "¡Has hablado dos idiomas 7 noches, {name}! ⭐" },
    ],
    fr: [
      { template: "7 nuits bilingues, {name}! Tu es une Étoile Bilingue! ⭐" },
    ],
  },
  world_dreamer: {
    en: [
      { template: "3 languages, {name}! You're a World Dreamer! 🌐" },
      { template: "Stories in three languages, {name}! The world is yours! 🌐" },
      { template: "Incredible, {name}! You dream in three languages! 🌐" },
    ],
    es: [
      { template: "¡Tres idiomas, {name}! ¡Eres un Soñador del Mundo! 🌐" },
      { template: "¡Cuentos en tres idiomas, {name}! ¡El mundo es tuyo! 🌐" },
      { template: "¡Increíble, {name}! ¡Sueñas en tres idiomas! 🌐" },
    ],
    fr: [
      { template: "3 langues, {name}! Tu es un Rêveur du Monde! 🌐" },
    ],
  },
  global_champion: {
    en: [
      { template: "30 bilingual nights, {name}! Global Champion! 👑" },
      { template: "A whole month bilingual, {name}! The crown is yours! 👑" },
      { template: "Thirty bilingual nights, {name}! No one explores like you! 👑" },
    ],
    es: [
      { template: "¡30 noches bilingüe, {name}! ¡Campeón Global! 👑" },
      { template: "¡Un mes entero bilingüe, {name}! ¡La corona es tuya! 👑" },
      { template: "¡Treinta noches bilingüe, {name}! ¡Nadie explora como tú! 👑" },
    ],
    fr: [
      { template: "30 nuits bilingues, {name}! Champion du Monde! 👑" },
    ],
  },
};

export function pickGlobeTrotterAwardText(
  badgeId: GlobeTrotterId,
  name: string,
  locale = "en",
): string {
  const langCode = locale.split("-")[0] ?? "en";
  const variants =
    GLOBE_TROTTER_AWARD_COPY[badgeId][langCode] ??
    GLOBE_TROTTER_AWARD_COPY[badgeId]["en"] ??
    [];
  if (variants.length === 0)
    return `You earned ${GLOBE_BADGE_BY_ID[badgeId]?.name ?? badgeId}, ${name}!`;
  const variant = variants[Math.floor(Math.random() * variants.length)]!;
  return variant.template.replace("{name}", name);
}
