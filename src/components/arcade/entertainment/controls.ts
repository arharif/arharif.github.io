import type { Key } from "./world";
import { safeStorage } from "@/lib/storage";
export const defaultKeys = [
  "KeyW",
  "KeyS",
  "KeyA",
  "KeyD",
  "Space",
  "KeyF",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Enter",
  "ShiftRight",
];
export const actions: Key[] = [
  "up",
  "down",
  "left",
  "right",
  "action",
  "special",
];
export const keyPrefs = "x1-arcade-bindings";
export function validKeys(keys: unknown): keys is string[] {
  return (
    Array.isArray(keys) &&
    keys.length === 12 &&
    new Set(keys).size === 12 &&
    keys.every(
      (k) =>
        typeof k === "string" &&
        /^(Key[A-OQ-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Space|Enter|Shift(Left|Right))$/.test(
          k,
        ),
    )
  );
}
export function keyMap() {
  try {
    const saved = JSON.parse(safeStorage.get(keyPrefs) || "null");
    if (validKeys(saved)) return saved;
  } catch {}
  return defaultKeys;
}
export function command(
  code: string,
  keys: string[],
  dual: boolean,
): [Key | undefined, boolean] {
  const index = keys.indexOf(code);
  if (index < 0) return [code === "ShiftLeft" ? "special" : undefined, false];
  if (!dual && index >= 6 && code === "Enter") return [undefined, false];
  return [actions[index % 6], dual && index >= 6];
}
export function padInput(pad: Gamepad) {
  const b = (n: number) => Boolean(pad.buttons[n]?.pressed);
  const [x, y] = pad.axes;
  return [
    b(12) || y < -0.35,
    b(13) || y > 0.35,
    b(14) || x < -0.35,
    b(15) || x > 0.35,
    b(0),
    b(1),
  ];
}
