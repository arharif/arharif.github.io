// Label, canvas, navigation, ink, accent, native tone, secondary text.
export const profilePalettes = {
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
export const profileFinishes = {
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
export const palettes = {
  "elite-white": ["Signature White Lines", "#FFFFFF", "#F7F7F7", "#202020", "#444444", "light", "#555555"],
  "executive-consulting": ["Executive Consulting", "#EAF0EF", "#FFFFFF", "#1B3336", "#106E62", "light", "#475C5E"],
  "creative-noir": ["Creative Noir", "#101612", "#1D2820", "#ECF1E9", "#A5C96C", "dark", "#B1BFB3"],
  "chromatic-studio": ["Chromatic Studio", "#14151C", "#252530", "#F6F4F8", "#BB9CEF", "dark", "#C1BBCB"],
  "royal-amethyst": ["Royal Amethyst", "#241725", "#37263B", "#F7EDF5", "#D6A6CD", "dark", "#D1BBD0"],
  "obsidian-graphite": ["Obsidian Graphite", "#111418", "#20252B", "#EFF1F3", "#B5C4D4", "dark", "#B8C1CA"],
  "indigo-noir": ["Indigo Noir", "#141823", "#22293A", "#F1F1F5", "#E8A465", "dark", "#BBC3D3"],
  "aurora-intelligence": ["Aurora Intelligence", "#0A2028", "#13313B", "#E6F3F4", "#65D9B9", "dark", "#A9CDD0"],
  "human-ai": ["Human & AI", "#F9F9F8", "#EAF1F6", "#172A3B", "#195C9E", "light", "#4F6272"],
} as const;
export type ThemeMode = keyof typeof palettes;
export const themeModes = Object.keys(palettes) as ThemeMode[];
export const defaultTheme: ThemeMode = "elite-white";
export const paletteFinishes = {
  "elite-white": ["#555555", "#44444414", "#5555550C", "#555555"],
  "executive-consulting": ["#47636A", "#106E6214", "#47636A0C", "#47636A"],
  "creative-noir": ["#F2BA87", "#A5C96C14", "#F2BA870C", "#F2BA87"],
  "chromatic-studio": ["#89D7BC", "#BB9CEF14", "#89D7BC0C", "#89D7BC"],
  "royal-amethyst": ["#E4BEDC", "#D6A6CD14", "#E4BEDC0C", "#E4BEDC"],
  "obsidian-graphite": ["#BBC4D0", "#B5C4D414", "#BBC4D00C", "#BBC4D0"],
  "indigo-noir": ["#D1BCFF", "#E8A46514", "#D1BCFF0C", "#D1BCFF"],
  "aurora-intelligence": ["#92D7F2", "#65D9B914", "#92D7F20C", "#92D7F2"],
  "human-ai": ["#414F92", "#195C9E14", "#414F920C", "#414F92"],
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
export function themeSwatch(id: ThemeMode, profile = false) {
  const [, bg, surface, , accent] = (profile ? profilePalettes : palettes)[id];
  return `linear-gradient(125deg, ${bg}, ${surface} 50%, ${accent} 51%)`;
}
