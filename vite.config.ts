import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { arcadeFinish, arcadePalette, palettes, paletteFinishes, defaultTheme, legacyThemes, type ThemeMode } from "./src/lib/palettes";

// Resolve the same catalogue before first paint, including on prerendered Pages URLs.
const paletteRule = (selector: string, [, bg, surface, ink, accent, scheme, muted]: readonly string[],
  [secondary, glow, wash, comparison]: readonly string[]) =>
  `${selector}{--x1-bg:${bg};--x1-surface:${surface};--x1-text:${ink};--x1-accent:${accent};--x1-text-muted:${muted};--x1-secondary:${secondary};--x1-glow:${glow};--x1-wash:${wash};--x1-comparison:${comparison};color-scheme:${scheme}}`;
const rules = (Object.keys(palettes) as ThemeMode[]).map(id =>
  paletteRule(`:root[data-palette="${id}"]:not([data-arcade="true"])`, palettes[id], paletteFinishes[id]),
).join("") + paletteRule(':root[data-arcade="true"]', arcadePalette, arcadeFinish);

const bootstrap = `(()=>{let p='${defaultTheme}';try{const s=localStorage.getItem('theme'),legacy=${JSON.stringify(legacyThemes)};p=${JSON.stringify(Object.keys(palettes))}.includes(s)?s:Object.hasOwn(legacy,s)?legacy[s]:p;if(s&&s!==p)localStorage.setItem('theme',p)}catch{}const d=document.documentElement;d.dataset.palette=p;if(location.pathname.replace(/\\/$/,'')==='/games')d.dataset.arcade='true'})()`;

export default defineConfig(({ mode }) => {
  const key = loadEnv(mode, new URL('.', import.meta.url).pathname, 'VITE_').VITE_SUPABASE_ANON_KEY;
  if (key && !key.startsWith('sb_publishable_')) {
    try {
      const claims = JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { role?: string };
      if (claims.role !== 'anon') throw new Error();
    } catch {
      throw new Error('Public builds require a Supabase publishable or legacy anonymous key.');
    }
  }
  return { plugins: [
    react(),
    {
      name: "x1-initial-palette",
      transformIndexHtml: () => [
        { tag: "script", children: bootstrap, injectTo: "head" },
        {
          tag: "style",
          children:
            rules + "html{background:var(--x1-bg);color:var(--x1-text)}",
          injectTo: "head",
        },
      ],
    },
  ],
  base: "/",
  build: { manifest: true },
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
  };
});
