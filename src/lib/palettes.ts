// Label, canvas, navigation, ink, accent, native tone, secondary text.
export const palettes = {
  "diplomatic-ivory": [
    "Diplomatic Ivory",
    "#F7F5F0",
    "#E8E4DC",
    "#202D36",
    "#155E63",
    "light",
    "#485660",
  ],
  "chromatic-studio": ["Chromatic Studio","#111116","#20202b","#FAFAFC","#71FAD8","dark","#C8C6DC"],
  "dune-horizon": ["Dune Horizon","#FFF2E6","#FFF9F2","#322219","#8B361D","light","#604333"],
  "emerald-accord": ["Emerald Accord", "#E3E8DF", "#F8FAF6", "#17291E", "#345B44", "light", "#41584A"],
  "royal-amethyst": ["Royal Amethyst", "#FFF8FC", "#FFF8FC", "#312234", "#75416F", "light", "#594456"],
  "obsidian-graphite": ["Obsidian Graphite", "#111418", "#161B21", "#F2F5F7", "#C3D1E2", "dark", "#B5C1CE"],
  "indigo-noir":["Indigo Noir","#0D1021","#171B31","#FAF8FF","#FFB776","dark","#C5CCE7"],
  "lunar-neutral":["Lunar Neutral","#EAEBEE","#FAFAFB","#212735","#374E6B","light","#465065"],
  "aurora-intelligence":["Aurora Intelligence","#031528","#082539","#F0FCFF","#49EBC6","dark","#B8D7E2"],
  "human-ai":["Human & AI","#F7F9FF","#FFFFFF","#132241","#174FC2","light","#455676"],
} as const;
export type ThemeMode = keyof typeof palettes;
export const themeModes = Object.keys(palettes) as ThemeMode[];
export const defaultTheme: ThemeMode = "diplomatic-ivory";
export const paletteFinishes = {
  "diplomatic-ivory": ["#485F89", "#155E6310", "#485F890D", "#485F89"],
  "chromatic-studio": ["#D0A6FF","#80FFCF18","#FCE75A13","#FAEF66"],
  "dune-horizon": ["#494C45", "#B79E7D25", "#ADA69520", "#655B49"],
  "emerald-accord": ["#19382C", "#87978324", "#53604B17", "#345B44"],
  "royal-amethyst": ["#69396C", "#87588F1A", "#C7ADD322", "#87588F"],
  "obsidian-graphite": ["#F3F5F8", "#C3D1E210", "#F0C86D0D", "#F0C86D"],
  "indigo-noir":["#B0B7FF","#CCA9FF19","#FF9D4118","#F8A263"],
  "lunar-neutral":["#4A5365","#A2AECB34","#38537611","#596275"],
  "aurora-intelligence":["#85DBFF","#50EDCA17","#1172CA19","#AEBDFF"],
  "human-ai":["#104EB5","#639EFF23","#605DC11C","#6939AB"],
} as const;
export const legacyThemes: Record<string, ThemeMode> = {
  "sovereign-navy":"chromatic-studio", "imperial-gold":"dune-horizon",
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
  "deep-space": "chromatic-studio",
  "midnight-blue": "chromatic-studio",
  "cosmic-indigo": "chromatic-studio",
  "midnight-slate": "chromatic-studio",
  "champagne-gold": "dune-horizon",
  "vintage-retro": "dune-horizon",
  "desert-amber": "dune-horizon",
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
