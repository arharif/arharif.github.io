import { useEffect, useState } from "react";

export function OfflineCopy() {
  const [message, set] = useState("");
  const [busy, working] = useState(false);
  async function prepare() {
    working(true);
    set("Preparing the eight desks for offline access…");
    try {
      const r = await navigator.serviceWorker.register(
        "/x1-academic/offline.js",
        { scope: "/x1-academic/", updateViaCache: "none" },
      );
      if (r.installing) {
        const installing = r.installing;
        await new Promise<void>((resolve, reject) => {
          const timer = setTimeout(() => reject(), 45000);
          function check() {
            if (
              ["installed", "activated", "redundant"].includes(installing.state)
            ) {
              clearTimeout(timer);
              installing.removeEventListener("statechange", check);
              if (installing.state === "redundant") reject();
              else resolve();
            }
          }
          installing.addEventListener("statechange", check);
          check();
        });
      }
      if (r.waiting && r.active)
        set("Update ready. Close all Academic tabs, then reopen to use it.");
      else {
        await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((_, reject) => setTimeout(reject, 8000)),
        ]);
        set("Offline copy ready. Use /x1-academic/ in this browser.");
      }
    } catch {
      set(
        "Offline copy unavailable. Reconnect and retry, or use Backup to keep your records.",
      );
    } finally {
      working(false);
    }
  }
  return (
    <>
      <button disabled={busy} onClick={prepare}>
        Prepare offline copy
      </button>
      <small role="status">{message}</small>
      <p>
        Stores public workspace code and styles on this device. Project backups
        are separate. Reconnect for publisher links, specialist tools, Excel and
        PowerPoint.
      </p>
    </>
  );
}
export function ConnectionNotice() {
  const [offline, show] = useState(!navigator.onLine);
  useEffect(() => {
    const update = () => show(!navigator.onLine);
    window.addEventListener("offline", update);
    window.addEventListener("online", update);
    return () => {
      window.removeEventListener("offline", update);
      window.removeEventListener("online", update);
    };
  }, []);
  return offline ? (
    <p role="status" className="note">
      Offline · Work stays in this browser. Back up your edits before closing.
    </p>
  ) : null;
}
