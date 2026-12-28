// Label, canvas, navigation, ink, accent, native tone, secondary text.
export const palettes = {
  "diplomatic-ivory": [
    "theme 1 of 6",
    "#F7F5F0",
    "#E8E4DC",
    "#202D36",
    "#155E63",
    "light",
    "#485660",
  ],
  "sovereign-navy": ["theme 2 of 6", "#F4F8FC", "#E9F1F9", "#172B42", "#184F85", "light", "#4D6279"],
  "imperial-gold": ["theme 3 of 6", "#FAF8F3", "#F3EDE0", "#30291E", "#805B12", "light", "#695E4D"],
  "emerald-accord": ["theme 4 of 6", "#F3F8F5", "#E8F3EC", "#20392F", "#1B6B50", "light", "#4C655B"],
  "royal-amethyst": ["theme 5 of 6", "#F8F5FC", "#F0EAF8", "#30243E", "#61418C", "light", "#655774"],
  "obsidian-graphite": ["theme 6 of 6", "#111418", "#161B21", "#F2F5F7", "#C3D1E2", "dark", "#B5C1CE"],
} as const;
export type ThemeMode = keyof typeof palettes;
export const themeModes = Object.keys(palettes) as ThemeMode[];
export const defaultTheme: ThemeMode = "diplomatic-ivory";
export const paletteFinishes = {
  "diplomatic-ivory": ["#485F89", "#155E6310", "#485F890D", "#485F89"],
  "sovereign-navy": ["#1A436A", "#184F8510", "#135CA30D", "#135CA3"],
  "imperial-gold": ["#654807", "#805B1210", "#9464150D", "#946415"],
  "emerald-accord": ["#18543D", "#1B6B5010", "#176B490D", "#176B49"],
  "royal-amethyst": ["#513278", "#61418C10", "#6845A00D", "#6845A0"],
  "obsidian-graphite": ["#F3F5F8", "#C3D1E210", "#F0C86D0D", "#F0C86D"],
} as const;
export const legacyThemes: Record<string, ThemeMode> = {
  "mature-white": "diplomatic-ivory",
  rainbow: "diplomatic-ivory",
  "nordic-pastel": "diplomatic-ivory",
  "ocean-breeze": "diplomatic-ivory",
  "crystal-frost": "diplomatic-ivory",
  "candy-universe": "diplomatic-ivory",
  light: "diplomatic-ivory",
  egyptian: "diplomatic-ivory",
  sandstone: "diplomatic-ivory",
  "pearl-teal": "diplomatic-ivory",
  "editorial-ivory": "diplomatic-ivory",
  "arctic-blue": "diplomatic-ivory",
  "deep-space": "sovereign-navy",
  "midnight-blue": "sovereign-navy",
  "cosmic-indigo": "sovereign-navy",
  "midnight-slate": "sovereign-navy",
  "champagne-gold": "imperial-gold",
  "vintage-retro": "imperial-gold",
  "desert-amber": "imperial-gold",
  "imperial-forest": "emerald-accord",
  aurora: "emerald-accord",
  "elite-green": "emerald-accord",
  "obsidian-sage": "emerald-accord",
  "forest-horizon": "emerald-accord",
  "crystal-amethyst": "royal-amethyst",
  "starry-night": "royal-amethyst",
  purple: "royal-amethyst",
  aubergine: "royal-amethyst",
  "metropolitan-plum": "royal-amethyst",
  "onyx-black": "obsidian-graphite",
  dark: "obsidian-graphite",
  horror: "obsidian-graphite",
  "crimson-red": "obsidian-graphite",
  "graphite-slate": "obsidian-graphite",
  "chromatic-chaos": "obsidian-graphite",
};
export function themeSwatch(id: ThemeMode) {
  const [, bg, surface, , accent] = palettes[id];
  return `linear-gradient(125deg, ${bg}, ${surface} 50%, ${accent} 51%)`;
}
