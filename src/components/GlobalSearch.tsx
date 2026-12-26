import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ArrowUpRight, Search, X } from "lucide-react";
import { Link } from "react-router-dom";
import { saved, SaveResult, ContinueLinks, AmbientSound } from "./CommandLibrary";
import { useSiteSearch } from "@/lib/siteSearch";

export default function GlobalSearch({ close }: { close: (restoreFocus?: boolean) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState("Search");
  const [warning, setWarning] = useState(false);
  const [, revision] = useState(0);
  const savedOnly = mode === "Saved";
  const { groups, articles, status, retry } = useSiteSearch(
    query,
    savedOnly ? Infinity : 4,
    savedOnly ? (group, item) => saved(group, item) : undefined,
  );
  const refresh = (ok: boolean) => {
    setWarning(!ok);
    revision((n) => n + 1);
  };
  const shown = groups.filter((group) => group.items.length);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    input.current?.focus();
    return () => element.close();
  }, []);
  const closeOnBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) close();
  };
  return (
    <dialog
      ref={dialog}
      className="site-search"
      aria-labelledby="site-search-title"
      onClick={closeOnBackdrop}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onKeyDown={(event) => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        const results = [
          ...event.currentTarget.querySelectorAll<HTMLAnchorElement>(".site-search-results a"),
        ];
        const focus = document.activeElement;
        const index = results.findIndex((item) => item === focus);
        if (focus !== input.current && index < 0) return;
        event.preventDefault();
        const next = event.key === "ArrowDown" ? index + 1 : index - 1;
        if (index < 0 && event.key === "ArrowUp") results[results.length - 1]?.focus();
        else if (next < 0 || next >= results.length) input.current?.focus();
        else results[next].focus();
      }}
    >
      <div className="site-search-inner">
        <header>
          <h2 id="site-search-title">Search X1</h2>
          <AmbientSound />
          <button
            type="button"
            className="site-search-close"
            onClick={() => close()}
            aria-label="Close search"
          >
            <X size={20} />
          </button>
        </header>
        <div className="command-modes" role="group" aria-label="Command Centre">
          {["Search", "Saved", "Continue", "What’s new"].map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === mode}
              onClick={() => {
                setMode(name);
                setQuery("");
                setWarning(false);
              }}
            >
              {name}
            </button>
          ))}
        </div>
        {warning && <p role="alert">Could not save this change. Check browser storage.</p>}
        {mode === "Continue" ? (
          <div className="site-search-results">
            <ContinueLinks articles={articles} close={() => close(false)} />
          </div>
        ) : mode === "What’s new" ? (
          <div className="site-search-results">
            <section className="command-wide">
              <h3>Universe · Sovereign Edition</h3>
              <p>Use Ctrl or ⌘ + K to find tools, save resources or return to recent work on this device.</p>
              <p>
                Choose from six themes, including Diplomatic Ivory and Sovereign Navy. The sound button starts a quiet ambient chord
                until you turn it off, leave the tab or open a game.
              </p>
              <p>
                <Link to="/x1-academic/assess-simulate?view=assurance" onClick={() => close(false)}>
                  Assurance Studio
                </Link>{" "}
                connects evidence, decisions and remediation with Excel, PDF and PowerPoint reports.
              </p>
              <p>
                Arcade checks WebGL 2 before launch and pauses interrupted rounds for recovery. Join NOVA in
                the first three{" "}
                <Link to="/games?game=x1-super-adventure" onClick={() => close(false)}>
                  Sunken Gardens stages
                </Link>
                .
              </p>
            </section>
          </div>
        ) : (
          <>
            <form
              action="/search"
              onSubmit={(event) => {
                if (savedOnly) {
                  event.preventDefault();
                  dialog.current?.querySelector<HTMLAnchorElement>(".site-search-results a")?.focus();
                  return;
                }
                const result = dialog.current?.querySelector<HTMLAnchorElement>("[data-full-search]");
                if (result) {
                  event.preventDefault();
                  result.click();
                }
              }}
            >
              <label className="site-search-field">
                <Search size={18} aria-hidden="true" />
                <span className="sr-only">Search tools, articles, topics and games</span>
                <input
                  ref={input}
                  type="search"
                  name="q"
                  maxLength={120}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search by title or topic"
                />
              </label>
            </form>
            <div className="site-search-results">
              {shown.map((group) => (
                <section key={group.title}>
                  <h3>{group.title}</h3>
                  {group.items.map((item) => (
                    <div className="command-result" key={item.id}>
                      <Link to={item.path} onClick={() => close(false)}>
                        {item.title}
                      </Link>
                      <SaveResult group={group.title} item={item} refresh={refresh} />
                    </div>
                  ))}
                </section>
              ))}
              <div role="status">
                {status === "loading" && "Loading published content…"}
                {status === "ready" &&
                  !shown.length &&
                  (savedOnly && !query
                    ? "Use a bookmark beside a result to save it on this device."
                    : "No results match your search.")}
                {status === "error" && (
                  <>
                    Live catalogue incomplete. Showing available results.{" "}
                    <button type="button" onClick={retry}>
                      Retry
                    </button>
                  </>
                )}
              </div>
            </div>
            {!savedOnly && (
              <Link
                data-full-search
                className="site-search-all"
                to={"/search" + (query.trim() ? "?q=" + encodeURIComponent(query.trim()) : "")}
                onClick={() => close(false)}
              >
                Open full search <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
