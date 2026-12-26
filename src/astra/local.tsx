import { useRef, useState } from "react";
import type { ZodType } from "zod";

// Each mounted activity owns a single versioned slot. Remount on a slot change.
export function useCheckpoint<T>(key: string, schema: ZodType<T>, initial: T) {
  const previous = useRef<string | null>(null);
  const [error, warn] = useState("");
  const [state, show] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return initial;
      if (raw.length > 1000000) throw Error();
      const value = schema.parse(JSON.parse(raw));
      previous.current = raw;
      return value;
    } catch {
      warn(
        "Saved data is unavailable or incompatible. Your previous copy is protected. Changes are temporary.",
      );
      return initial;
    }
  });
  function set(next: T) {
    const result = schema.safeParse(next);
    if (!result.success) {
      warn("Invalid change. Check the input and try again.");
      return;
    }
    show(result.data);
    try {
      if (localStorage.getItem(key) !== previous.current) throw Error();
      const raw = JSON.stringify(result.data);
      if (raw.length > 1000000) throw Error();
      localStorage.setItem(key, raw);
      previous.current = raw;
      warn("");
    } catch {
      warn("Save failed. Check storage or another tab. Export before leaving.");
    }
  }
  return [state, set, error] as const;
}
