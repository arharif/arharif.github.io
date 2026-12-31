// Label, canvas, navigation, ink, accent, native tone, secondary text.
export const palettes = {
  "elite-white":["Elite White","#FFFFFF","#F4F6F9","#172333","#095396","light","#465467"],
  "executive-consulting":["Executive Consulting","#F2F5FA","#FFFFFF","#0A2145","#0748A5","light","#415675"],
  "creative-noir":["Creative Noir","#0E0E0F","#1A1A1B","#FAFAF5","#E2FC71","dark","#C6C6C0"],
  "chromatic-studio": ["Chromatic Studio","#111116","#20202b","#FAFAFC","#71FAD8","dark","#C8C6DC"],
  "royal-amethyst": ["Royal Amethyst", "#FFF8FC", "#FFF8FC", "#312234", "#75416F", "light", "#594456"],
  "obsidian-graphite": ["Obsidian Graphite", "#111418", "#161B21", "#F2F5F7", "#C3D1E2", "dark", "#B5C1CE"],
  "indigo-noir":["Indigo Noir","#0D1021","#171B31","#FAF8FF","#FFB776","dark","#C5CCE7"],
  "aurora-intelligence":["Aurora Intelligence","#031528","#082539","#F0FCFF","#49EBC6","dark","#B8D7E2"],
  "human-ai":["Human & AI","#F7F9FF","#FFFFFF","#132241","#174FC2","light","#455676"],
} as const;
export type ThemeMode = keyof typeof palettes;
export const themeModes = Object.keys(palettes) as ThemeMode[];
export const defaultTheme: ThemeMode = "elite-white";
export const paletteFinishes = {
  "executive-consulting":["#194171","#12448712","#23456918","#255685"],
  "creative-noir":["#F5A98A","#DEFF8E15","#FFC09F10","#E6A67C"],
  "elite-white": ["#485F89", "#155E6310", "#485F890D", "#485F89"],
  "chromatic-studio": ["#D0A6FF","#80FFCF18","#FCE75A13","#FAEF66"],
  "royal-amethyst": ["#69396C", "#87588F1A", "#C7ADD322", "#87588F"],
  "obsidian-graphite": ["#F3F5F8", "#C3D1E210", "#F0C86D0D", "#F0C86D"],
  "indigo-noir":["#B0B7FF","#CCA9FF19","#FF9D4118","#F8A263"],
  "aurora-intelligence":["#85DBFF","#50EDCA17","#1172CA19","#AEBDFF"],
  "human-ai":["#104EB5","#639EFF23","#605DC11C","#6939AB"],
} as const;
export const legacyThemes: Record<string, ThemeMode> = {
  "diplomatic-ivory":"elite-white","lunar-neutral":"elite-white",
  "dune-horizon":"executive-consulting","emerald-accord":"executive-consulting",
  "sovereign-navy":"chromatic-studio", "imperial-gold":"executive-consulting",
  "mature-white": "elite-white",
  rainbow: "elite-white",
  "nordic-pastel": "elite-white",
  "ocean-breeze": "elite-white",
  "crystal-frost": "elite-white",
  "candy-universe": "elite-white",
  light: "elite-white",
  egyptian: "elite-white",
  sandstone: "elite-white",
  "pearl-teal": "elite-white",
  "editorial-ivory": "elite-white",
  "arctic-blue": "elite-white",
  "deep-space": "chromatic-studio",
  "midnight-blue": "chromatic-studio",
  "cosmic-indigo": "chromatic-studio",
  "midnight-slate": "chromatic-studio",
  "champagne-gold": "executive-consulting",
  "vintage-retro": "executive-consulting",
  "desert-amber": "executive-consulting",
  "imperial-forest": "executive-consulting",
  aurora: "executive-consulting",
  "elite-green": "executive-consulting",
  "obsidian-sage": "executive-consulting",
  "forest-horizon": "executive-consulting",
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
