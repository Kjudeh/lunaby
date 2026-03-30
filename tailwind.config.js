/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './src/**/*.{js,ts,jsx,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // Story theme color tokens — populated in Story 3.6 (per-story color theming)
      // Semantic tokens: text-story-primary, bg-story-background, text-story-accent
    },
  },
  plugins: [],
};
