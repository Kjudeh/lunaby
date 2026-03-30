// ── Companion nightly greeting variants ──────────────────────────────────────

export type GreetingScenario = "last_story" | "missed_night" | "first_open";

export interface GreetingVariant {
  /** Supports {name} and {storyTitle} interpolation tokens */
  template: string;
}

export const GREETING_VARIANTS: Record<
  GreetingScenario,
  Record<string, GreetingVariant[]>
> = {
  last_story: {
    en: [
      {
        template:
          "Good evening, {name}! I've been thinking about {storyTitle} since last night...",
      },
      {
        template:
          "Welcome back, {name}. {storyTitle} was so wonderful, wasn't it?",
      },
      {
        template:
          "There you are, {name}! I kept dreaming about {storyTitle}...",
      },
      {
        template:
          "Hello, {name}! I saved us the best spot — just like last night in {storyTitle}.",
      },
      {
        template:
          "Oh, {name}! I was hoping you'd come. {storyTitle} is still fresh in my heart.",
      },
    ],
    es: [
      {
        template:
          "¡Buenas noches, {name}! He estado pensando en {storyTitle} desde anoche...",
      },
      {
        template: "¡Bienvenido, {name}! {storyTitle} fue tan hermoso, ¿verdad?",
      },
      {
        template: "¡Ahí estás, {name}! Seguí soñando con {storyTitle}...",
      },
      {
        template:
          "¡Hola, {name}! Guardé nuestro lugar favorito — como anoche en {storyTitle}.",
      },
      {
        template:
          "¡Oh, {name}! Esperaba que vinieras. {storyTitle} aún está en mi corazón.",
      },
    ],
  },
  missed_night: {
    en: [
      { template: "I missed you, {name}! Ready for tonight's adventure?" },
      {
        template:
          "There you are, {name}! The stars were waiting for you last night.",
      },
      {
        template: "Good evening, {name}! I saved a cozy spot just for you.",
      },
      { template: "Oh, {name}! I was hoping you'd come tonight. Let's begin!" },
      {
        template:
          "Welcome back, {name}. Tonight's story has been waiting for you.",
      },
    ],
    es: [
      { template: "¡Te eché de menos, {name}! ¿Listo para la aventura de hoy?" },
      {
        template:
          "¡Ahí estás, {name}! Las estrellas te esperaban anoche.",
      },
      {
        template: "¡Buenas noches, {name}! Te guardé el lugar más acogedor.",
      },
      {
        template: "¡Oh, {name}! Esperaba que vinieras esta noche. ¡Comencemos!",
      },
      {
        template:
          "Bienvenido, {name}. El cuento de esta noche te ha estado esperando.",
      },
    ],
  },
  first_open: {
    en: [
      { template: "Hello, {name}! I'm so happy you're here. Let's begin!" },
      {
        template:
          "Welcome, {name}! I've been waiting to meet you. Tonight is special.",
      },
      { template: "Oh, {name}! You've arrived! Let the adventure begin." },
      {
        template:
          "Hi there, {name}! I'm Roxy, and I'll be your bedtime companion.",
      },
      {
        template:
          "Welcome to Lunaby, {name}! Tonight is the start of something magical.",
      },
    ],
    es: [
      {
        template: "¡Hola, {name}! Estoy muy feliz de que estés aquí. ¡Empecemos!",
      },
      {
        template:
          "¡Bienvenido, {name}! Te estaba esperando. Esta noche es especial.",
      },
      { template: "¡Oh, {name}! ¡Has llegado! Que comience la aventura." },
      {
        template: "¡Hola, {name}! Soy Roxy, tu compañera a la hora de dormir.",
      },
      {
        template:
          "¡Bienvenido a Lunaby, {name}! Esta noche comienza algo mágico.",
      },
    ],
  },
};

/** Returns the first-available locale variant, falling back to English */
function getVariants(
  scenario: GreetingScenario,
  locale: string,
): GreetingVariant[] {
  const langCode = locale.split("-")[0] ?? "en";
  return (
    GREETING_VARIANTS[scenario][langCode] ??
    GREETING_VARIANTS[scenario]["en"] ??
    []
  );
}

/**
 * Picks a greeting variant, avoiding the same index as `lastVariantIndex`.
 * Returns the resolved text and the new variant index to persist.
 */
export function pickGreeting(
  scenario: GreetingScenario,
  locale: string,
  lastVariantIndex: number | null,
  tokens: { name: string; storyTitle?: string },
): { text: string; variantIndex: number } {
  const variants = getVariants(scenario, locale);
  if (variants.length === 0) {
    return {
      text: `Good evening, ${tokens.name}!`,
      variantIndex: 0,
    };
  }

  let idx = Math.floor(Math.random() * variants.length);
  if (variants.length > 1 && idx === lastVariantIndex) {
    idx = (idx + 1) % variants.length;
  }

  const template = variants[idx]?.template ?? "";
  const text = template
    .replace("{name}", tokens.name)
    .replace("{storyTitle}", tokens.storyTitle ?? "");

  return { text, variantIndex: idx };
}

// ── Goodnight messages (legacy — Story completion screen) ─────────────────────

export const GOODNIGHT_MESSAGES: ((name: string) => string)[] = [
  (name) => `Goodnight, ${name}! Sweet dreams await you 🌙`,
  (name) => `Sleep tight, ${name}. The stars are watching over you ✨`,
  (name) => `Rest now, ${name}. Tomorrow brings a new adventure 🌠`,
  (name) => `Goodnight, ${name}. You were so brave tonight 🦁`,
  (name) => `Dream well, ${name}. I'll see you tomorrow 🌛`,
  (name) => `Close your eyes, ${name}. The moon is keeping you safe 🌕`,
];

export const FALLBACK_GOODNIGHT = "Goodnight, little dreamer! 🌙";

export function pickGoodnightMessage(name: string | null | undefined): string {
  if (!name) return FALLBACK_GOODNIGHT;
  const idx = Math.floor(Math.random() * GOODNIGHT_MESSAGES.length);
  return (GOODNIGHT_MESSAGES[idx] ?? GOODNIGHT_MESSAGES[0]!)(name);
}
