export const STORY_THEMES = [
  "cozy-calm",
  "magical-dreams",
  "giggles",
  "nature-animals",
  "brave-kind",
  "dreamy-sleepy",
] as const;

export type StoryTheme = (typeof STORY_THEMES)[number];
export type AppTheme = StoryTheme | "default-night";

export interface ThemePalette {
  background: string;
  card: string;
  textPrimary: string;
  textAccent: string;
  divider: string;
}

export const THEME_PALETTES: Record<AppTheme, ThemePalette> = {
  "default-night": {
    background: "#0B0E1A",
    card: "#111827",
    textPrimary: "#F9FAFB",
    textAccent: "#A78BFA",
    divider: "#1F2937",
  },
  "cozy-calm": {
    background: "#1C1208",
    card: "#2A1F0E",
    textPrimary: "#F5E6C8",
    textAccent: "#5EADA0",
    divider: "#3D2E18",
  },
  "magical-dreams": {
    background: "#0D0B2A",
    card: "#16134A",
    textPrimary: "#E8E8F0",
    textAccent: "#D4AF37",
    divider: "#2A2560",
  },
  giggles: {
    background: "#1A0A08",
    card: "#2E1410",
    textPrimary: "#FFF5F0",
    textAccent: "#84CC16",
    divider: "#3D1C16",
  },
  "nature-animals": {
    background: "#081A0E",
    card: "#0F2E18",
    textPrimary: "#F0EFE4",
    textAccent: "#C2692A",
    divider: "#163D21",
  },
  "brave-kind": {
    background: "#060C1A",
    card: "#0D1630",
    textPrimary: "#FFF8E7",
    textAccent: "#C9A84C",
    divider: "#162040",
  },
  "dreamy-sleepy": {
    background: "#110D1A",
    card: "#1E1530",
    textPrimary: "#EDE8F5",
    textAccent: "#C4B5D4",
    divider: "#2D2245",
  },
};
