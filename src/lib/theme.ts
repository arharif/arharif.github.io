import { useSyncExternalStore } from "react";
import { palettes, defaultTheme, legacyThemes, type ThemeMode } from "./palettes";
import { safeStorage } from "./storage";
export type { ThemeMode };

function current(): ThemeMode {
  const name = document.documentElement.dataset.palette || "";
  return Object.prototype.hasOwnProperty.call(palettes, name)
    ? (name as ThemeMode)
    : defaultTheme;
}
// Theme changes from another tab update the stored preference even in Arcade.
window.addEventListener("storage", event => {
  if (event.key !== "theme" && event.key !== null) return;
  const stored = event.newValue ?? "";
  const mode = Object.prototype.hasOwnProperty.call(palettes, stored) ? stored as ThemeMode
    : Object.prototype.hasOwnProperty.call(legacyThemes, stored) ? legacyThemes[stored] : defaultTheme;
  setTheme(mode, false);
});

function subscribe(listener: () => void) {
  window.addEventListener("x1-palette", listener);
  return () => window.removeEventListener("x1-palette", listener);
}
export function syncBrowserThemeColor() {
  const bg = getComputedStyle(document.documentElement).getPropertyValue("--x1-bg").trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg);
}
let paletteFrame = 0;
function setTheme(theme: ThemeMode, persist = true) {
  const root = document.documentElement;
  if (root.dataset.arcade !== "true" && palettes[current()][5] !== palettes[theme][5]) {
    // Commit readable foregrounds and backgrounds together when reversing polarity.
    cancelAnimationFrame(paletteFrame);
    root.dataset.paletteFlip = "true";
    paletteFrame = requestAnimationFrame(() => {
      paletteFrame = requestAnimationFrame(() => {
        delete root.dataset.paletteFlip;
      });
    });
  }
  root.dataset.palette = theme;
  syncBrowserThemeColor();
  if (persist) safeStorage.set("theme", theme);
  window.dispatchEvent(new Event("x1-palette"));
}
export function syncArcadeTheme(arcade: boolean) {
  const root = document.documentElement;
  if (arcade) {
    root.dataset.arcade = "true";
    delete root.dataset.paletteFlip;
  } else delete root.dataset.arcade;
  syncBrowserThemeColor();
}

export function useTheme() {
  return [useSyncExternalStore(subscribe, current), setTheme] as const;
}
