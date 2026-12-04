// Menu label, canvas, surface, readable ink, accent, control scheme and muted text.
export const palettes = {
  "onyx-black": ["Onyx Black", "#080A0D", "#141B23", "#F5F6F8", "#B3CEE0", "dark", "#B1B8C2"],
  "mature-white": ["Mature White", "#FFFFFF", "#F3F6FA", "#172536", "#24558A", "light", "#526477"],
  rainbow: ["Rainbow", "#FFFFFF", "#F7F6FC", "#242039", "#673AB7", "light", "#5B4E6F"],
  "champagne-gold": ["Champagne Gold", "#100D0C", "#1E1814", "#F7EFE4", "#ECD1A9", "dark", "#C7B6A4"],
} as const;

export type ThemeMode = keyof typeof palettes;
export const paletteFinishes = {
  "onyx-black": ["#82A8BD", "#283C4F62", "#2530444D", "#C4AAE9"],
  "mature-white": ["#54789D", "#DCE9F538", "#EAF1FA30", "#375F8E"],
  rainbow: ["#9C4081", "#9E73E33B", "#63CFEA3A", "#146A77"],
  "champagne-gold": ["#BA956B", "#8F602C4E", "#65433441", "#A9BCC7"],
} as const satisfies Record<ThemeMode, readonly [string, string, string, string]>;

export const arcadePalette = ["X1 Arcade", "#0c0922", "#181133", "#f6f2ff", "#7cecf7", "dark", "#c5b9df"] as const;
export const arcadeFinish = ["#FF8EE8", "#462071", "#35177154", "#CAB5FF"] as const;

export const defaultTheme: ThemeMode = "onyx-black";
export const legacyThemes: Record<string, ThemeMode> = {
  dark: "onyx-black",
  light: "mature-white",
  purple: "rainbow",
  egyptian: "mature-white",
  horror: "onyx-black",
  "elite-green": "onyx-black",
  "midnight-slate": "onyx-black",
  sandstone: "mature-white",
  "pearl-teal": "rainbow",
  aubergine: "onyx-black",
  "crimson-red": "onyx-black",
  "imperial-gold": "mature-white",
  "editorial-ivory": "mature-white",
  "obsidian-sage": "onyx-black",
  "cosmic-indigo": "onyx-black",
  "arctic-blue": "rainbow",
  "desert-amber": "mature-white",
  "forest-horizon": "onyx-black",
  "metropolitan-plum": "onyx-black",
  "graphite-slate": "onyx-black",
};
