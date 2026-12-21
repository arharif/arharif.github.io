import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { arcadeFinish, arcadePalette, palettes, paletteFinishes, defaultTheme, legacyThemes, themeModes, chaosKey } from "./src/lib/palettes";

// Resolve the same catalogue before first paint, including on prerendered Pages URLs.
const paletteRule = (selector: string, [, bg, surface, ink, accent, scheme, muted]: readonly string[],
  [secondary, glow, wash, comparison]: readonly string[]) =>
  `${selector}{--x1-bg:${bg};--x1-surface:${surface};--x1-text:${ink};--x1-accent:${accent};--x1-text-muted:${muted};--x1-secondary:${secondary};--x1-glow:${glow};--x1-wash:${wash};--x1-comparison:${comparison};color-scheme:${scheme}}`;
const rules = themeModes.map(id =>
  paletteRule(`:root[data-palette="${id}"]:not([data-arcade="true"])`, palettes[id], paletteFinishes[id]),
).join("") + paletteRule(':root[data-arcade="true"]', arcadePalette, arcadeFinish);

const bootstrap = `(()=>{const d=document.documentElement;let p='${defaultTheme}';try{const s=localStorage.getItem('theme'),legacy=${JSON.stringify(legacyThemes)};p=${JSON.stringify(themeModes)}.includes(s)?s:Object.hasOwn(legacy,s)?legacy[s]:p;if(s&&s!==p)localStorage.setItem('theme',p);const h=localStorage.getItem('${chaosKey}');if(h!==null&&/^\\d{1,3}$/.test(h)&&Number(h)<360)d.style.setProperty('--x1-chaos-hue',String(Number(h)))}catch{}d.dataset.palette=p;let tone="system";try{tone=localStorage.getItem("x1:appearance")||(localStorage.getItem("theme")?"native":localStorage.getItem("x1:professional:theme")||"system")}catch{}d.dataset.appearance=tone;d.dataset.tone=tone==="native"?${JSON.stringify(Object.fromEntries(themeModes.map(k=>[k,palettes[k][5]])))}[p]:tone==="dark"||tone==="system"&&matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light";if(location.pathname.replace(/\\/$/,'').match(/^\\/(games|world-tour)$/))d.dataset.arcade='true'})()`;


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
