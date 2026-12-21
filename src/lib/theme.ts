import { useSyncExternalStore } from "react";
import { chaosKey, palettes, defaultTheme, legacyThemes, type ThemeMode } from "./palettes";
import { safeStorage } from "./storage";
export type { ThemeMode };

const eventName = "x1-palette";
const root = () => document.documentElement;
const chaosProperty = "--x1-chaos-hue";
const has = (record: object, key: string) => Object.prototype.hasOwnProperty.call(record, key);

function current(): ThemeMode {
  const name = root().dataset.palette || "";
  return has(palettes, name) ? name as ThemeMode : defaultTheme;
}
function hue(value: string | null) {
  return value !== null && /^\d{1,3}$/.test(value) && Number(value) < 360 ? Number(value) : undefined;
}
function syncChaos(value?: number) {
  if (value === undefined) root().style.removeProperty(chaosProperty);
  else root().style.setProperty(chaosProperty, String(value));
}
function shuffleChaos() {
  const previous = hue(root().style.getPropertyValue(chaosProperty).trim());
  const sample = crypto.getRandomValues(new Uint32Array(1))[0];
  const random = previous === undefined ? sample % 360 : (previous + 50 + sample % 261) % 360;
  syncChaos(random);
  safeStorage.set(chaosKey, String(random));
}

// Preferences may change in another tab while this tab is playing Arcade.
window.addEventListener("storage", event => {
  if(event.key==="x1:appearance"||event.key===null) setAppearance(safeStorage.get("x1:appearance")||"system",false);
  if (event.key !== "theme" && event.key !== chaosKey && event.key !== null) return;
  const stored = safeStorage.get("theme") ?? "";
  const mode = has(palettes, stored) ? stored as ThemeMode
    : has(legacyThemes, stored) ? legacyThemes[stored] : defaultTheme;
  syncChaos(hue(safeStorage.get(chaosKey)));
  applyTheme(mode);
});

function subscribe(listener: () => void) {
  window.addEventListener(eventName, listener);
  return () => window.removeEventListener(eventName, listener);
}
export function syncBrowserThemeColor() {
  const element = root();
  const styles = getComputedStyle(element);
  const color = current() === "chromatic-chaos" && element.dataset.arcade !== "true"
    ? styles.backgroundColor
    : styles.getPropertyValue("--x1-bg").trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
}

let paletteFrame = 0;
function applyTheme(theme: ThemeMode) {
  const element = root();
  if (element.dataset.arcade !== "true" && palettes[current()][5] !== palettes[theme][5]) {
    cancelAnimationFrame(paletteFrame);
    element.dataset.paletteFlip = "true";
    paletteFrame = requestAnimationFrame(() => {
      paletteFrame = requestAnimationFrame(() => { delete element.dataset.paletteFlip; });
    });
  }
  element.dataset.palette = theme;
  resolveAppearance();
  syncBrowserThemeColor();
  window.dispatchEvent(new Event(eventName));
}
function setTheme(theme: ThemeMode) {
  if (theme === "chromatic-chaos" &&
      (theme === current() || hue(root().style.getPropertyValue(chaosProperty).trim()) === undefined))
    shuffleChaos();
  if(!safeStorage.get("x1:appearance"))setAppearance("native");
  safeStorage.set("theme", theme);
  applyTheme(theme);
}
export function syncArcadeTheme(arcade: boolean) {
  const element = root();
  if (arcade) {
    element.dataset.arcade = "true";
    delete element.dataset.paletteFlip;
  } else delete element.dataset.arcade;
  syncBrowserThemeColor();
}

export function useTheme() {
  return [useSyncExternalStore(subscribe, current), setTheme] as const;
}

const media=matchMedia("(prefers-color-scheme: dark)");
function resolveAppearance(){
  const d=root().dataset;
  d.tone=d.appearance==="native"?palettes[current()][5]:d.appearance==="dark"||d.appearance==="system"&&media.matches?"dark":"light";
  syncBrowserThemeColor();
  window.dispatchEvent(new Event(eventName));
}
export function setAppearance(value:string,persist=true){
  root().dataset.appearance=["system","light","dark","native"].includes(value)?value:"system";
  if(persist)safeStorage.set("x1:appearance",root().dataset.appearance!);
  resolveAppearance();
}
media.addEventListener("change",resolveAppearance);
export function useTone(){return useSyncExternalStore(subscribe,()=>root().dataset.tone)}
export function useAppearance(){return useSyncExternalStore(subscribe,()=>root().dataset.appearance)}
