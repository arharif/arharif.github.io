import { useState } from "react";
import { z } from "zod";
import { safeStorage } from "@/lib/storage";

const prefix = "x1:experiences:v1:";
// Mission completion is a single JSON boolean. Keep the validation library off the service map path.
export function readFlag(key: string) {
  return safeStorage.get(prefix + key)?.trim() === "true";
}
export function read<T>(key: string, schema: z.ZodType<T>, fallback: T): T {
  try {
    const data = schema.safeParse(JSON.parse(safeStorage.get(prefix + key) ?? "null"));
    return data.success ? data.data : fallback;
  } catch {
    return fallback;
  }
}
export function write(key: string, value: unknown) {
  const raw = JSON.stringify(value);
  safeStorage.set(prefix + key, raw);
  return safeStorage.get(prefix + key) === raw;
}
// Mount a fresh editor when the record key changes.
export function useLocal<T>(key: string, schema: z.ZodType<T>, fallback: T) {
  const [value, set] = useState(() => read(key, schema, fallback));
  const [message, notify] = useState("");
  function save(next: T) {
    const data = schema.safeParse(next);
    if (!data.success) {
      notify("Check the supplied values.");
      return false;
    }
    set(data.data);
    const ok = write(key, data.data);
    notify(
      ok ? "Saved on this device." : "Storage unavailable. Changes last only while this page stays open.",
    );
    return ok;
  }
  return { value, save, message };
}
export function download(name: string, body: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([body], { type: type + ";charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function csv(name: string, rows: (string | number)[][]) {
  download(
    name + ".csv",
    "\uFEFF" +
      rows
        .map((row) =>
          row
            .map((v) => {
              const s = typeof v === "string" && /^[\s\x00-\x1f]*[=+@-]/.test(v) ? "'" + v : String(v);
              return '"' + s.replace(/"/g, '""') + '"';
            })
            .join(","),
        )
        .join("\r\n"),
    "text/csv",
  );
}
