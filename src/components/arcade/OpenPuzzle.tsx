import { useEffect, useRef, useState } from "react";
import { safeStorage } from "@/lib/storage";
import { z } from "zod";

const slot = "x1:arcade:2048:v1";
const score = z.number().int().nonnegative();
const tile = z.object({
  position: z.object({ x: score.max(3), y: score.max(3) }),
  value: score.min(2).refine((v) => Number.isInteger(Math.log2(v))),
});
const grid = z
  .object({
    size: z.literal(4),
    cells: z.array(z.array(tile.nullable()).length(4)).length(4),
  })
  .refine((g) =>
    g.cells.every((col, x) =>
      col.every((t, y) => !t || (t.position.x === x && t.position.y === y)),
    ),
  );
const schema = z.object({
  best: score,
  state: z
    .object({
      score,
      won: z.boolean(),
      over: z.boolean(),
      keepPlaying: z.boolean(),
      grid,
    })
    .nullable(),
});
export default function OpenPuzzle({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null),
    frame = useRef<HTMLIFrameElement>(null);
  const [message, notice] = useState("Loading 2048…");
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    let writable = true;
    function receive(e: MessageEvent) {
      if (
        !frame.current ||
        e.source !== frame.current.contentWindow ||
        e.origin !== "null"
      )
        return;
      if (e.data === "x1-2048-ready") {
        const empty = { best: 0, state: null };
        let v;
        try {
          v = schema.parse(
            JSON.parse(safeStorage.get(slot) ?? JSON.stringify(empty)),
          );
        } catch {
          v = empty;
          writable = false;
        }
        notice(
          writable
            ? "Use arrows or swipe. Press R to restart."
            : "Save unreadable. Playing without overwriting it.",
        );
        frame.current.contentWindow?.postMessage(
          { type: "x1-2048-load", ...v },
          "*",
        );
        frame.current.focus();
      } else if (writable && e.data?.type === "x1-2048-save") {
        const parsed = schema.safeParse(e.data);
        if (!parsed.success) return;
        const raw = JSON.stringify(parsed.data);
        safeStorage.set(slot, raw);
        if (safeStorage.get(slot) !== raw)
          notice("Storage unavailable. This round may be lost on exit.");
      }
    }
    window.addEventListener("message", receive);
    frame.current!.src = "/arcade/2048/";
    return () => {
      window.removeEventListener("message", receive);
      el.close();
    };
  }, []);
  return (
    <dialog
      className="open-puzzle"
      ref={dialog}
      onCancel={close}
      aria-label="Play 2048"
    >
      <div>
        <button onClick={close}>Close game</button>{" "}
        <a href="/arcade/2048/NOTICE.txt" target="_blank" rel="noopener">
          Credits
        </a>{" "}
        ·{" "}
        <a href="/arcade/2048/LICENSE.txt" target="_blank" rel="noopener">
          MIT licence
        </a>
        {document.fullscreenEnabled && (
          <button
            onClick={() =>
              frame.current
                ?.requestFullscreen()
                .catch(() => notice("Fullscreen unavailable."))
            }
          >
            Fullscreen
          </button>
        )}
      </div>
      <p role="status">{message}</p>
      <iframe
        ref={frame}
        sandbox="allow-scripts"
        title="2048 puzzle"
        referrerPolicy="no-referrer"
      />
    </dialog>
  );
}
