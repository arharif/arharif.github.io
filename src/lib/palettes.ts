// Menu label, canvas, surface, readable ink, accent, control scheme and muted text.
export const palettes = {
  "onyx-black": ["Onyx Black", "#080A0D", "#141B23", "#F5F6F8", "#B3CEE0", "dark", "#B1B8C2"],
  "mature-white": ["Mature White", "#F5F7F8", "#FFFFFF", "#102637", "#087C80", "light", "#526575"],
  rainbow: ["Rainbow", "#FFFFFF", "#F7F6FC", "#242039", "#673AB7", "light", "#5B4E6F"],
  "champagne-gold": ["Champagne Gold", "#100D0C", "#1E1814", "#F7EFE4", "#ECD1A9", "dark", "#C7B6A4"],
  "deep-space": ["Deep Space", "#070E24", "#121E3B", "#EDF3FF", "#9EC9FF", "dark", "#ADBCDB"],
  "imperial-forest": ["Imperial Forest", "#091711", "#12271D", "#EDF8EF", "#ADE2BD", "dark", "#A7C5B2"],
  "starry-night": ["Starry Night", "#111329", "#201E3A", "#F5F0FF", "#D4C2FF", "dark", "#C4BDD8"],
  "nordic-pastel": ["Nordic Pastel", "#F8F8FC", "#EDF0F8", "#24304A", "#405486", "light", "#536179"],
  "vintage-retro": ["Vintage Retro", "#21141F", "#322331", "#FFF1E6", "#F4BB9E", "dark", "#D7BDBE"],
  "ocean-breeze": ["Ocean Breeze", "#F6FCFD", "#E5F4F7", "#123241", "#176079", "light", "#426675"],
  "crystal-frost": ["Crystal Frost", "#F8FCFF", "#E8F3FD", "#13293F", "#255D8D", "light", "#47627C"],
  "crystal-amethyst": ["Crystal Amethyst", "#180D29", "#281941", "#FBF1FF", "#E5B8FF", "dark", "#CEB8DF"],
  "candy-universe": ["Candy Universe", "#FFF6FC", "#F7ECFC", "#402849", "#8D3669", "light", "#685471"],
  "midnight-blue": ["Midnight Blue", "#050F21", "#0D203C", "#F0F6FF", "#9DC7FF", "dark", "#B0C3DC"],
  aurora: ["Aurora", "#041515", "#0C252A", "#EDFFFC", "#85F4D9", "dark", "#B5D1D3"],
  "chromatic-chaos": ["Chromatic Chaos", "hsl(var(--x1-chaos-hue, 304) 44% 6%)", "hsl(var(--x1-chaos-hue, 304) 32% 15%)", "#FAF3FF", "hsl(calc(var(--x1-chaos-hue, 304) + 146) 72% 79%)", "dark", "#D1C6DF"],
} as const;

export type ThemeMode = keyof typeof palettes;
export const themeModes = Object.keys(palettes) as ThemeMode[];
export const chaosKey = "x1-chaos-hue-v1";
export const paletteFinishes = {
  "onyx-black": ["#82A8BD", "#283C4F62", "#2530444D", "#C4AAE9"],
  "mature-white": ["#54789D", "#DCE9F538", "#EAF1FA30", "#375F8E"],
  rainbow: ["#9C4081", "#9E73E33B", "#63CFEA3A", "#146A77"],
  "champagne-gold": ["#BA956B", "#8F602C4E", "#65433441", "#A9BCC7"],
  "deep-space": ["#B4A4FF", "#2353BB63", "#6638CF4D", "#ACAAFF"],
  "imperial-forest": ["#A8C482", "#24684061", "#596E392C", "#CFD990"],
  "starry-night": ["#E8CC9E", "#443D9A68", "#6F52994A", "#F1CE99"],
  "nordic-pastel": ["#626B91", "#B0C7E94A", "#D6C7EA57", "#5B667D"],
  "vintage-retro": ["#E1B1CD", "#A74E4649", "#935B7947", "#F0C87F"],
  "ocean-breeze": ["#157373", "#81CADF58", "#8ADECE42", "#127574"],
  "crystal-frost": ["#4774A0", "#A9CAEB62", "#BCCFFB58", "#5864A1"],
  "crystal-amethyst": ["#BAA5FF", "#7C3DCF56", "#C85EB74F", "#A6C7FF"],
  "candy-universe": ["#4B628F", "#F3ACCA46", "#9ADDD34D", "#316F7A"],
  "midnight-blue": ["#84ACFF", "#1B499773", "#26458460", "#B3C5FF"],
  aurora: ["#7FDBC2", "#0BAD8B5C", "#6649CF66", "#CCBAFF"],
  "chromatic-chaos": ["hsl(calc(var(--x1-chaos-hue, 304) + 62) 69% 78%)", "hsl(var(--x1-chaos-hue, 304) 76% 48% / .34)", "hsl(calc(var(--x1-chaos-hue, 304) + 146) 74% 46% / .29)", "hsl(calc(var(--x1-chaos-hue, 304) + 62) 69% 78%)"],
} as const satisfies Record<ThemeMode, readonly [string, string, string, string]>;

export const arcadePalette = ["X1 Arcade", "#0c0922", "#181133", "#f6f2ff", "#7cecf7", "dark", "#c5b9df"] as const;
export const arcadeFinish = ["#FF8EE8", "#462071", "#35177154", "#CAB5FF"] as const;

export const defaultTheme: ThemeMode = "mature-white";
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

const swatches: Partial<Record<ThemeMode, string>> = {
  rainbow: "conic-gradient(from -35deg, #c976c9, #dd8855, #e5bc61, #67b8a6, #667ee1, #c976c9)",
  "deep-space": "linear-gradient(135deg, #070e24 17%, #2358b0 58%, #ad8af4 92%)",
  "starry-night": "radial-gradient(circle at 69% 29%, #f2d69b 0 9%, transparent 13%), linear-gradient(135deg, #111329 15%, #4a437d 74%, #c2aeec)",
  "nordic-pastel": "linear-gradient(135deg, #fcfbff 14%, #cad8f4 48%, #dccbe9 82%)",
  "vintage-retro": "linear-gradient(135deg, #432339 20%, #a66468 48%, #edb38b 78%)",
  "ocean-breeze": "linear-gradient(150deg, #eefdff 15%, #45b4ca 52%, #137985 85%)",
  "crystal-frost": "conic-gradient(from 4deg, #ffffff, #bcc8d8, #ecf9ff, #8fb4d8, #e7f4ff, #ffffff)",
  "crystal-amethyst": "conic-gradient(from 30deg, #d8b0ff, #634583, #281941, #9470ec, #d8b0ff)",
  "candy-universe": "conic-gradient(from 20deg, #f7b2cd, #b9edcc, #ace4f4, #d0b6ff, #ffc4a6, #f7b2cd)",
  aurora: "linear-gradient(130deg, #073438, #40e3b5, #8969d9)",
  "chromatic-chaos": "conic-gradient(from 35deg, hsl(var(--x1-chaos-hue, 304) 78% 65%), hsl(calc(var(--x1-chaos-hue, 304) + 70) 79% 72%), hsl(calc(var(--x1-chaos-hue, 304) + 146) 78% 68%), hsl(var(--x1-chaos-hue, 304) 78% 65%))",
};

export function themeSwatch(mode: ThemeMode) {
  const [, canvas, surface, , accent] = palettes[mode];
  return swatches[mode] ?? `linear-gradient(140deg, ${canvas} 7%, ${surface} 42%, ${accent} 92%)`;
}
