import { useRef, useState } from "react";
import { safeStorage } from "@/lib/storage";
import type { ZodType } from "zod";

export function useLabDraft<T>(name: string, schema: ZodType<T>, initial: T) {
  const key = "x1:lab:1:" + name;
  const raw = useRef(safeStorage.get(key));
  const [original] = useState(() => {
    try {
      return raw.current === null
        ? initial
        : schema.parse(JSON.parse(raw.current));
    } catch {
      return null;
    }
  });
  const [data, set] = useState(original ?? initial);
  const [warning, warn] = useState(
    original ? "" : "Unreadable draft preserved. Practice is temporary.",
  );
  const [past, stack] = useState<T[]>([]);
  function store(next: T) {
    set(next);
    if (!original || safeStorage.get(key) !== raw.current)
      return warn(
        "Draft changed or unreadable. Saved data preserved. New edits are temporary.",
      );
    const payload = JSON.stringify(next);
    safeStorage.set(key, payload);
    if (safeStorage.get(key) !== payload)
      return warn("Unable to save on this browser.");
    raw.current = payload;
    warn("");
  }
  function edit(delta: Partial<T>) {
    const result = schema.safeParse({ ...data, ...delta });
    if (!result.success) return;
    stack([...past.slice(-29), data]);
    store(result.data);
  }
  function undo() {
    if (past.length) {
      stack(past.slice(0, -1));
      store(past[past.length - 1]);
    }
  }
  function reset() {
    if (window.confirm("Reset this fictional exercise on this device?"))
      edit(initial);
  }
  return { data, edit, undo, reset, canUndo: past.length > 0, warning };
}
