import { useSyncExternalStore } from "react";
import {
  palettes, profilePalettes,
  defaultTheme,
  legacyThemes,
  type ThemeMode,
} from "./palettes";
import { safeStorage } from "./storage";
export type { ThemeMode };

const eventName = "x1-palette";
const root = () => document.documentElement;

const has = (record: object, key: string) =>
  Object.prototype.hasOwnProperty.call(record, key);

function current(): ThemeMode {
  const name = root().dataset.palette || "";
  return has(palettes, name) ? (name as ThemeMode) : defaultTheme;
}
// Preferences may change in another tab while this tab is playing Arcade.
window.addEventListener("storage", (event) => {
  if (event.key !== "theme" && event.key !== null) return;
  const stored = safeStorage.get("theme") ?? "";
  const mode = has(palettes, stored)
    ? (stored as ThemeMode)
    : has(legacyThemes, stored)
      ? legacyThemes[stored]
      : defaultTheme;

  applyTheme(mode);
});

function subscribe(listener: () => void) {
  window.addEventListener(eventName, listener);
  return () => window.removeEventListener(eventName, listener);
}
export function syncBrowserThemeColor() {
  const element = root();
  const styles = getComputedStyle(element);
  const color = styles.backgroundColor;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", color);
}

let paletteFrame = 0;
function applyTheme(theme: ThemeMode) {
  const element = root();
  const active = element.dataset.profile ? profilePalettes : palettes;
  if (
    element.dataset.arcade !== "true" &&
    active[current()][5] !== active[theme][5]
  ) {
    cancelAnimationFrame(paletteFrame);
    element.dataset.paletteFlip = "true";
    paletteFrame = requestAnimationFrame(() => {
      paletteFrame = requestAnimationFrame(() => {
        delete element.dataset.paletteFlip;
      });
    });
  }
  element.dataset.palette = theme;
  element.dataset.tone = active[theme][5];
  syncBrowserThemeColor();
  window.dispatchEvent(new Event(eventName));
}
function setTheme(theme: ThemeMode) {
  safeStorage.set("theme", theme);
  applyTheme(theme);
}
export function syncArcadeTheme(arcade: boolean) {
  const element = root();
  const profile = /^\/about-x1\/?$/.test(location.pathname);
  if (profile !== !!element.dataset.profile) {
    if (profile) element.dataset.profile = "true";
    else delete element.dataset.profile;
    element.dataset.tone = (profile ? profilePalettes : palettes)[current()][5];
    window.dispatchEvent(new Event(eventName));
  }
  if (arcade) {
    element.dataset.arcade = "true";
    element.dataset.lounge = safeStorage.get("x1:arcade:appearance") === "summer" ? "summer" : "classic";
    delete element.dataset.paletteFlip;
  } else {
    delete element.dataset.arcade;
    delete element.dataset.lounge;
  }
  syncBrowserThemeColor();
}

export function useTheme() {
  return [useSyncExternalStore(subscribe, current), setTheme] as const;
}

export function useTone() {
  return useSyncExternalStore(subscribe, () => root().dataset.tone);
}
