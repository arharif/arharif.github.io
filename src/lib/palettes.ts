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
  "sovereign-navy": ["theme 2 of 6", "#FDFBFF", "#FDFBFF", "#25203A", "#6843A5", "light", "#50465D"],
  "imperial-gold": ["theme 3 of 6", "#E7E8DF", "#F9F8F2", "#262B25", "#655B49", "light", "#59574F"],
  "emerald-accord": ["theme 4 of 6", "#E3E8DF", "#F8FAF6", "#17291E", "#345B44", "light", "#41584A"],
  "royal-amethyst": ["theme 5 of 6", "#FFF8FC", "#FFF8FC", "#312234", "#75416F", "light", "#594456"],
  "obsidian-graphite": ["theme 6 of 6", "#111418", "#161B21", "#F2F5F7", "#C3D1E2", "dark", "#B5C1CE"],
} as const;
export type ThemeMode = keyof typeof palettes;
export const themeModes = Object.keys(palettes) as ThemeMode[];
export const defaultTheme: ThemeMode = "diplomatic-ivory";
export const paletteFinishes = {
  "diplomatic-ivory": ["#485F89", "#155E6310", "#485F890D", "#485F89"],
  "sovereign-navy": ["#833077", "#F472B71A", "#6B6FF015", "#99398F"],
  "imperial-gold": ["#494C45", "#B79E7D25", "#ADA69520", "#655B49"],
  "emerald-accord": ["#19382C", "#87978324", "#53604B17", "#345B44"],
  "royal-amethyst": ["#69396C", "#87588F1A", "#C7ADD322", "#87588F"],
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
