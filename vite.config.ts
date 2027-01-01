import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { profilePalettes, profileFinishes, palettes, paletteFinishes, defaultTheme, legacyThemes, themeModes } from "./src/lib/palettes";

// Resolve the same catalogue before first paint, including on prerendered Pages URLs.
const paletteRule = (selector: string, [, bg, surface, ink, accent, scheme, muted]: readonly string[],
  [secondary, glow, wash, comparison]: readonly string[]) =>
  `${selector}{--x1-bg:${bg};--x1-surface:${surface};--x1-text:${ink};--x1-accent:${accent};--x1-text-muted:${muted};--x1-secondary:${secondary};--x1-glow:${glow};--x1-wash:${wash};--x1-comparison:${comparison};color-scheme:${scheme}}`;
const rules = themeModes.map(id =>
  paletteRule(`:root[data-palette="${id}"]`, palettes[id], paletteFinishes[id]) +
  paletteRule(`:root[data-profile][data-palette="${id}"]`, profilePalettes[id], profileFinishes[id]),
).join("");

const bootstrap = `(()=>{const d=document.documentElement;let p='${defaultTheme}';try{const s=localStorage.getItem('theme')||localStorage.getItem('x1:professional:theme')||localStorage.getItem('x1:appearance'),legacy=${JSON.stringify(legacyThemes)};p=${JSON.stringify(themeModes)}.includes(s)?s:Object.hasOwn(legacy,s)?legacy[s]:p;if(s)localStorage.setItem('theme',p)}catch{}d.dataset.palette=p;if(['/about-x1','/about-x1/'].includes(location.pathname))d.dataset.profile='true';d.dataset.tone=${JSON.stringify(Object.fromEntries(themeModes.map(k=>[k,palettes[k][5]])))}[p];if(d.dataset.profile&&p==="royal-amethyst")d.dataset.tone="light";if(['/games','/games/','/world-tour','/world-tour/','/arcade-trials','/arcade-trials/'].includes(location.pathname)){d.dataset.arcade='true';d.dataset.lounge='classic';try{if(localStorage.getItem('x1:arcade:appearance')==='summer')d.dataset.lounge='summer'}catch{}}})()`;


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
