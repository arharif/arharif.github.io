import { useEffect, useRef, useState, type ComponentType } from "react";
import { Search } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

const loadSearch = () => import("./GlobalSearch");
const openEvent = "x1:commands";

export function SiteSearchButton() {
  const preload = () => {
    void loadSearch().catch(() => undefined);
  };
  return (
    <Link
      to="/search"
      className="site-search-trigger"
      title="Command Centre · Ctrl / ⌘ K"
      aria-label="Search website"
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+k Meta+k"
      onFocus={preload}
      onPointerEnter={preload}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        window.dispatchEvent(new CustomEvent(openEvent, { detail: event.currentTarget }));
      }}
    >
      <Search size={18} aria-hidden="true" />
    </Link>
  );
}

// A single keyboard listener also serves historic routes without the shared header.
export function CommandCentre() {
  const [Dialog, setDialog] = useState<ComponentType<{ close: (restoreFocus?: boolean) => void }>>();
  const [opening, setOpening] = useState(false);
  const trigger = useRef<HTMLElement | null>(null);
  const location = useLocation();
  useEffect(() => {
    setOpening(false);
    const open = (event: Event) => {
      if (document.querySelector("dialog[open], [role=dialog][aria-modal=true]")) return;
      const initiator = event instanceof CustomEvent ? event.detail : document.activeElement;
      trigger.current = initiator instanceof HTMLElement ? initiator : null;
      setOpening(true);
    };
    const shortcut = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat ||
        event.shiftKey ||
        event.altKey ||
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== "k"
      )
        return;
      event.preventDefault();
      open(event);
    };
    window.addEventListener(openEvent, open);
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener(openEvent, open);
      window.removeEventListener("keydown", shortcut);
    };
  }, [location.key]);
  useEffect(() => {
    if (!opening || Dialog) return;
    let active = true;
    loadSearch()
      .then(({ default: SearchDialog }) => {
        if (active) setDialog(() => SearchDialog);
      })
      .catch(() => {
        if (active) window.location.assign("/search");
      });
    return () => {
      active = false;
    };
  }, [opening, Dialog]);
  if (!opening) return null;
  if (!Dialog)
    return (
      <span className="sr-only" role="status">
        Opening search…
      </span>
    );
  return (
    <Dialog
      close={(restoreFocus = true) => {
        setOpening(false);
        if (restoreFocus) requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
      }}
    />
  );
}
