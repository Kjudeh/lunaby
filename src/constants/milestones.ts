/**
 * Streak milestone messages — shown when a child reaches 3, 7, 14, or 30 nights.
 * At least 3 variants per milestone per locale (en + es).
 * Template supports {name} interpolation.
 */

export type MilestoneNight = 3 | 7 | 14 | 30;
export const STREAK_MILESTONES: MilestoneNight[] = [3, 7, 14, 30];

export interface MilestoneVariant {
  template: string;
}

export const MILESTONE_VARIANTS: Record<
  MilestoneNight,
  Record<string, MilestoneVariant[]>
> = {
  3: {
    en: [
      { template: "Three nights in a row, {name}! You're on a streak! 🌟" },
      {
        template:
          "Wow, {name}! Three nights already — Roxy is so proud of you! ✨",
      },
      {
        template:
          "Three in a row, {name}! The stars are counting with you! 🌙",
      },
    ],
    es: [
      {
        template:
          "¡Tres noches seguidas, {name}! ¡Estás en racha! 🌟",
      },
      {
        template: "¡Guau, {name}! Ya son tres noches — ¡Roxy está muy orgullosa de ti! ✨",
      },
      {
        template: "¡Tres seguidas, {name}! ¡Las estrellas te están contando! 🌙",
      },
    ],
  },
  7: {
    en: [
      { template: "A whole week, {name}! You're a Dream Keeper! 🏆" },
      {
        template:
          "Seven nights, {name}! One whole week of bedtime stories — incredible! 🌠",
      },
      { template: "A full week, {name}! You've earned your Dream Wings! 🦋" },
    ],
    es: [
      { template: "¡Una semana completa, {name}! ¡Eres un Guardián de Sueños! 🏆" },
      {
        template: "¡Siete noches, {name}! Una semana entera de cuentos — ¡increíble! 🌠",
      },
      {
        template: "¡Una semana completa, {name}! ¡Te has ganado tus Alas de Sueño! 🦋",
      },
    ],
  },
  14: {
    en: [
      { template: "Two weeks, {name}! You're a Star Listener! ⭐" },
      {
        template:
          "Fourteen nights, {name}! Your bedtime habit is shining bright! 💫",
      },
      {
        template:
          "Half a month, {name}! The moon has seen you every night! 🌕",
      },
    ],
    es: [
      { template: "¡Dos semanas, {name}! ¡Eres un Oyente Estrella! ⭐" },
      {
        template: "¡Catorce noches, {name}! ¡Tu hábito de dormir brilla muy fuerte! 💫",
      },
      {
        template: "¡Medio mes, {name}! ¡La luna te ha visto cada noche! 🌕",
      },
    ],
  },
  30: {
    en: [
      { template: "Thirty nights, {name}! You're a Legend of Dreams! 👑" },
      {
        template:
          "One whole month, {name}! Roxy will never forget this streak! 🌌",
      },
      {
        template: "Thirty nights in a row, {name}! You're truly a Dream Master! 🌙✨",
      },
    ],
    es: [
      { template: "¡Treinta noches, {name}! ¡Eres una Leyenda de los Sueños! 👑" },
      {
        template: "¡Un mes entero, {name}! ¡Roxy nunca olvidará esta racha! 🌌",
      },
      {
        template: "¡Treinta noches seguidas, {name}! ¡Eres un verdadero Maestro de Sueños! 🌙✨",
      },
    ],
  },
};

export function getMilestoneMessage(
  milestone: MilestoneNight,
  name: string,
  locale = "en",
): string {
  const langCode = locale.split("-")[0] ?? "en";
  const variants =
    MILESTONE_VARIANTS[milestone][langCode] ??
    MILESTONE_VARIANTS[milestone]["en"] ??
    [];
  if (variants.length === 0) return `${milestone} nights in a row, ${name}!`;
  const variant = variants[Math.floor(Math.random() * variants.length)]!;
  return variant.template.replace("{name}", name);
}

export function isMilestone(streak: number): streak is MilestoneNight {
  return STREAK_MILESTONES.includes(streak as MilestoneNight);
}
