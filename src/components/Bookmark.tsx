import { Bookmark as Icon } from "lucide-react";
import { useSyncExternalStore } from "react";
import { safeStorage } from "@/lib/storage";

const keyFor = (id: string) => "x1-bookmark:" + id;
export const isBookmarked = (id: string) => safeStorage.get(keyFor(id)) === "1";
const changeEvent = "x1:bookmark";

export function subscribeBookmarks(listener: () => void) {
  window.addEventListener(changeEvent, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(changeEvent, listener);
    window.removeEventListener("storage", listener);
  };
}

export function Bookmark({ id, title }: { id: string; title: string }) {
  const saved = useSyncExternalStore(subscribeBookmarks, () => isBookmarked(id));
  return (
    <button
      type="button"
      className="bookmark"
      aria-label={`${saved ? "Remove bookmark for" : "Bookmark"} ${title}`}
      aria-pressed={saved}
      onClick={() => {
        if (saved) safeStorage.remove(keyFor(id));
        else safeStorage.set(keyFor(id), "1");
        window.dispatchEvent(new Event(changeEvent));
      }}
    >
      <Icon size={18} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
    </button>
  );
}
