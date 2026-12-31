import {Walkthrough} from "./Walkthrough";
import { ConnectionNotice, OfflineCopy } from "./Offline";
import { isEnterpriseFramework } from "../enterprise/workpapers";
import { consoleProjectKey } from "../console/savedProjects";
import { safeStorage } from "@/lib/storage";
import { ReplayIntroduction } from "@/components/UniverseTransition";
import { Link } from "react-router-dom";

import { Suspense, lazy, useEffect, useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  House,
  Layers,
  Folder,
  FlaskConical,
  BookOpen,
  Search,
  ChevronRight,
  Globe,
  PanelLeft,
  X,
  ArrowLeft,
  Download,
} from "lucide-react";
import { ProjectProvider, downloadProject } from "../console/context";
import { completedCase } from "./completed";
import { demoUrl } from "./shared";
import { frameworkIds, names } from "../console/editions";
import { useTheme, useTone } from "@/lib/theme";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { useDesk, route, Tabs, label, work, base, url } from "./shared";
import { Home, Catalogue, Learn, Workspaces } from "./Library";
const Assessment = lazy(() =>
  import("./Workspace").then((m) => ({ default: m.Assessment })),
);
const Scope = lazy(() =>
  import("./Workspace").then((m) => ({ default: m.Scope })),
);
const Dashboard = lazy(() =>
  import("./Workspace").then((m) => ({ default: m.Dashboard })),
);
const Risks = lazy(() =>
  import("./Workspace").then((m) => ({ default: m.Risks })),
);

const Evidence = lazy(() =>
  import("./Evidence").then((m) => ({ default: m.Evidence })),
);
const Reading = lazy(() => import("./Reading"));
const Labs = lazy(() => import("./Labs").then((m) => ({ default: m.Labs })));
const Sandbox = lazy(() =>
  import("./Labs").then((m) => ({ default: m.Sandbox })),
);

import "./professional.css";
import "./practice.css";
import "./sovereign.css";
import "./integrated.css";
const Executive = lazy(() =>
  import("./Executive").then((m) => ({ default: m.Executive })),
);
const Twins = lazy(() => import("./Twins").then((m) => ({ default: m.Twins })));
const Crisis = lazy(() =>
  import("./Crisis").then((m) => ({ default: m.Crisis })),
);
const Planner = lazy(() =>
  import("./Planner").then((m) => ({ default: m.Planner })),
);
const Studios = lazy(() => import("../../astra/Studios"));
const views = {
  "threat-model": Studios,
  oversight: Studios,
  board: lazy(() => import("./Board")),
  academy: lazy(() => import("./Academy")),
  executive: Executive,
  home: Home,
  frameworks: Catalogue,
  learn: Learn,
  workspaces: Workspaces,
  labs: Labs,
  resources: Reading,
  search: Reading,
  scope: Scope,
  ratings: Assessment,
  assess: lazy(() => import("./Findings")),
  roadmap: lazy(() =>
    import("./ExecutiveDashboard").then((m) => ({ default: m.Roadmap })),
  ),
  maturity: Dashboard,
  monitor: Dashboard,
  risks: Risks,
  evidence: Evidence,
  plan: lazy(() => import("./Plan")),
  delivery: Planner,
  implement: Planner,
  twins: Twins,
  network: Sandbox,
  basics: Sandbox,
  crisis: Crisis,
};
const nav = ["home", "frameworks", "workspaces", "labs", "resources"];
const Tools = lazy(() => import("./Tools"));
export default function Professional({
  children,
}: {
  children?: React.ReactNode;
}) {
  const { search, pathname } = useLocation(),
    { f, demo, desk } = route(search, pathname);
  const params = new URLSearchParams(search);
  const slot = params.get("engagement");
  if (
    params.has("standard") &&
    !frameworkIds.some((k) => k === params.get("standard"))
  )
    return (
      <main className="xpro">
        <h1>Framework unavailable</h1>
        <a href={url("frameworks")}>Browse frameworks</a>
      </main>
    );
  const copy =
    demo && ["completed-v4", "practice-v4"].includes(params.get("case") || "");
  if (slot !== null) {
    const key = consoleProjectKey(f) + ":engagement:" + slot + "-work";
    if (
      demo ||
      !/^[0-9a-f-]{36}$/.test(slot) ||
      params.get("standard") !== f ||
      !safeStorage.get(key) ||
      safeStorage.get(key + ":archive")
    ) {
      return (
        <main className="xpro">
          <h1>Engagement unavailable</h1>
          <p>
            This device has no active copy for this link. Restore the archived
            project or import a backup in Workspaces.
          </p>
          <a href={url("workspaces", f)}>Open Workspaces</a>
        </main>
      );
    }
  }
  const project =
    work.includes(desk) ||
    [
      "crisis",
      "twins",
      "network",
      "basics",
      "labs",
      "learn",
      "search",
      "resources",
      "academy",
      "executive",
    ].includes(desk);
  return (
    <ProjectProvider
      key={f + demo + search + pathname}
      practiceCopy={copy}
      framework={f}
      openDemo={project && demo}
      openPersonal={project && !demo}
    >
      <Frame>{children}</Frame>
    </ProjectProvider>
  );
}
function Frame({ children }: { children?: React.ReactNode }) {
  const navigate = useNavigate();
  const {
    desk,
    p,
    link,
    f,
    importFile,
    pending,
    cancel,
    persistence,
    message,
    retry,
    resetDemo,
    startBlank,
  } = useDesk();
  const [compare, showBaseline] = useState(false);
  const baseline = compare && p.demo ? completedCase(f) : null;
  const rail = (mobile: boolean) => (
    <aside className="rail" id={mobile ? "drawer-rail" : "main-rail"}>
      {mobile && (
        <button
          aria-label="Close navigation"
          onClick={() => drawer.current?.close()}
        >
          <X />
        </button>
      )}
      <a className="brand" href={base}>
        <span>
          <strong>X1</strong> Academic
        </span>
        <small>by Arharif</small>
      </a>
      <nav aria-label="Main">
        {nav.map((d, i) => {
          const Icon = [House, Layers, Folder, FlaskConical, BookOpen][i];
          return (
            <a
              key={d}
              href={link(d)}
              aria-current={section === d ? "page" : undefined}
            >
              <Icon />
              {d === "home"
                ? "Overview"
                : d === "labs"
                  ? "Cyber Labs"
                  : label(d)}
            </a>
          );
        })}
      </nav>
      <div className="rail-extras">
        <Link to="/insights-innovation">X1 Insights</Link>
        <Link to="/games">X1 Arcade</Link>
        <Link to="/trust/">Privacy &amp; security</Link>
        {desk === "home" && <ReplayIntroduction />}
      </div>
      <a className="universe" href="/">
        <Globe /> X1 Universe
      </a>
    </aside>
  );
  const [compact, collapse] = useState(
    safeStorage.get("x1:rail") === "compact",
  );
  const drawer = useRef<HTMLDialogElement>(null);
  const dark = useTone() === "dark";
  const [palette, changePalette] = useTheme();
  const [query, Q] = useState("");
  const workspace = work.includes(desk) || desk === "learn",
    crisis = desk === "crisis";
  const section = workspace
    ? "workspaces"
    : desk === "learn" || desk === "executive"
      ? "frameworks"
      : [
            "crisis",
            "twins",
            "network",
            "basics",
            "threat-model",
            "oversight",
          ].includes(desk)
        ? "labs"
        : desk;
  const Page = Object.prototype.hasOwnProperty.call(views, desk)
    ? views[desk as keyof typeof views]
    : () => (
        <section className="panel">
          <h1>Workspace view unavailable</h1>
          <p>Check the saved link or choose another view.</p>
          <a className="btn" href={base}>
            Return to overview
          </a>
        </section>
      );
  useEffect(() => {
    if (location.pathname.startsWith("/x1-academic/course/") && !location.search) {
      document.title=names[f]+" course · X1 Academic";
      return;
    }
    document
      .querySelector("link[rel=canonical]")
      ?.setAttribute(
        "href",
        "https://arharif.github.io" + location.pathname.replace(/\/$/, ""),
      );
    document
      .querySelector("meta[name=robots]")
      ?.setAttribute(
        "content",
        location.search || desk !== "home"
          ? "noindex,nofollow"
          : "index,follow,max-image-preview:large",
      );
    document.title =
      (desk === "home" ? "Overview" : label(desk)) + " · X1 Academic";
    document
      .querySelector(".xpro .tabs [aria-current]")
      ?.scrollIntoView({ block: "nearest", inline: "center" });
    if(!window.location.hash) window.scrollTo(0, 0);
  }, [desk]);
  return (
    <div
      onClick={(e) => {
        if (
          e.defaultPrevented ||
          e.button !== 0 ||
          e.altKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.metaKey ||
          persistence === "Save failed"
        )
          return;
        const a = (e.target as Element).closest("a");
        if (!a || a.target || a.hasAttribute("download")) return;
        const dest = new URL(a.href);
        if (drawer.current?.open) drawer.current.close();
        if (
          dest.origin !== location.origin ||
          dest.pathname !== base ||
          !dest.searchParams.has("desk")
        )
          return;
        e.preventDefault();
        navigate(dest.pathname + dest.search + dest.hash);
      }}
      className={
        "xpro " +
        (compact ? "compact " : "") +
        (dark ? "night " : "") +
        (crisis ? "command" : "")
      }
    >
      <a className="skip" href="#main">
        Skip to content
      </a>
      {rail(false)}
      <dialog className="drawer" aria-label="Academic navigation" ref={drawer}>
        {rail(true)}
      </dialog>
      <div className="surface">
        <header>
          <button
            className="rail-control"
            aria-controls="main-rail"
            aria-label="Toggle sidebar"
            aria-expanded={!compact}
            onClick={() => {
              safeStorage.set("x1:rail", compact ? "wide" : "compact");
              collapse(!compact);
            }}
          >
            <PanelLeft />
          </button>
          <button
            className="drawer-control"
            aria-label="Open navigation"
            onClick={() => drawer.current?.showModal()}
          >
            <PanelLeft />
          </button>
          <div className="line crumb">
            {desk !== "home" && (
              <a
                href={desk === section ? base : link(section)}
                aria-label="Back"
              >
                <ArrowLeft />
              </a>
            )}
            {workspace ? (
              <>
                <a href={link("workspaces")}>Workspaces</a>
                <ChevronRight />
                <b>{p.name}</b>
              </>
            ) : (
              <>
                Academy <ChevronRight />
                <b>
                  {crisis
                    ? "Crisis Room"
                    : desk === "home"
                      ? "Overview"
                      : desk === "learn" || desk === "executive"
                        ? names[f]
                        : label(desk)}
                </b>
              </>
            )}
          </div>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              location.assign(link("search", "", query));
            }}
          >
            <Search />
            <input
              type="search"
              aria-label="Search X1 Academic"
              placeholder="Search X1 Academic…"
              value={query}
              onChange={(e) => Q(e.target.value)}
            />
          </form>
          <ThemeSwitcher mode={palette} onChange={changePalette} />
        </header>
        <main
          data-next={
            !p.engagement
              ? "plan"
              : !p.assets?.length
                ? "scope"
                : !Object.values(p.findings?.entries || {}).some(
                      (x) => x.committed === "Yes",
                    )
                  ? "assess"
                  : !p.risks.length
                    ? "risks"
                    : undefined
          }
          id="main"
          tabIndex={-1}
        >
          <ConnectionNotice />
          {workspace && (
            <>
              <div className="line spread context">
                <div>
                  <b>{names[f]}</b>
                  <span className="chip">
                    {p.demo ? "Fictional demo" : "Personal workspace"}
                  </span>{" "}
                  {p.demo && <small>Editable · Reviews are simulated · </small>}
                  <small role="status">{persistence}</small>
                </div>
                <div className="line">
                  {p.demo &&
                    new URLSearchParams(location.search).has("case") && (
                      <button
                        aria-expanded={compare}
                        onClick={() => showBaseline(!compare)}
                      >
                        Compare original
                      </button>
                    )}
                  {p.demo && <button onClick={resetDemo}>Reset demo</button>}
                  <details>
                    <summary>Project tools</summary>
                    <div className="menu">
                      <nav className="tool-links" aria-label="Planning tools">
                        {isEnterpriseFramework(f) && (
                          <a href={link("tool-workpapers")}>
                            Practitioner workpapers
                          </a>
                        )}
                        {[
                          "ratings",
                          "maturity",
                          "delivery",
                          "implement",
                          "monitor",
                        ].map((t, i) => (
                          <a href={link(t)} key={t}>
                            {
                              [
                                "Planning ratings",
                                "Planning gaps",
                                "Schedule",
                                "Implementation",
                                "Monitoring",
                              ][i]
                            }
                          </a>
                        ))}
                      </nav>
                      <label>
                        Import matching project
                        <input
                          type="file"
                          accept=".json"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void importFile(file, true);
                            e.target.value = "";
                          }}
                        />
                      </label>
                      <p>
                        Export before replacing. Files stay in local storage,
                        without encryption or shared access. Use sanitised
                        material only.
                      </p>
                      <OfflineCopy />
                      {!p.demo && (
                        <button onClick={() => startBlank()}>
                          Reset project
                        </button>
                      )}
                      <a
                        className="external"
                        href={p.demo ? url("scope", f) : demoUrl(f)}
                      >
                        Switch to{" "}
                        {p.demo ? "personal project" : "fictional case"} →
                      </a>
                    </div>
                  </details>
                  <button onClick={() => downloadProject(p)}>
                    <Download /> Backup
                  </button>
                </div>
              </div>
              <Tabs />
              {p.demo && new URLSearchParams(location.search).get("case")==="practice-v4" && <Walkthrough key={p.identity?.id}/>}
              {baseline && (
                <section className="panel">
                  <h2>Original fictional case · {baseline.caseDate}</h2>
                  <p>
                    Read-only comparison with the current starting case. Older
                    practice copies may differ before editing.
                  </p>
                  <p>
                    {baseline.engagement?.lead} · {baseline.assets?.length}{" "}
                    assets · {baseline.risks.length} risks
                  </p>
                  <div
                    className="register-scroll"
                    tabIndex={0}
                    role="region"
                    aria-label="Baseline comparison"
                  >
                    <table>
                      <thead>
                        <tr>
                          <th>Reference</th>
                          <th>Original</th>
                          <th>Current</th>
                          <th>Original evidence</th>
                          <th>Current evidence</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(baseline.findings?.entries || {}).map(
                          ([id, v]) => {
                            const current = p.findings?.entries[id];
                            return (
                              <tr key={id}>
                                <th>
                                  <a href={link("assess", id)}>{id}</a>
                                </th>
                                <td>{v.finding || v.scope}</td>
                                <td>
                                  {current?.finding ||
                                    current?.scope ||
                                    "Unassessed"}{" "}
                                  ·{" "}
                                  {current?.committed === "Yes"
                                    ? "Recorded"
                                    : "Draft"}
                                </td>
                                <td>{v.reference || "None"}</td>
                                <td>{current?.reference || "None"}</td>
                              </tr>
                            );
                          },
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
            </>
          )}
          {pending && (
            <section className="note" role="alert">
              <p>{pending.message}</p>
              <div className="line">
                <button
                  onClick={() => {
                    downloadProject(p);
                    pending.apply();
                  }}
                >
                  Back up & confirm
                </button>
                <button onClick={cancel}>Cancel</button>
              </div>
            </section>
          )}
          {((message && !message.startsWith("SAMPLE DATA")) ||
            persistence.includes("failed")) && (
            <div className="note" role="alert">
              {message}{" "}
              {persistence === "Save failed" && (
                <button onClick={retry}>Retry save</button>
              )}
            </div>
          )}
          <Suspense
            key={desk}
            fallback={<p role="status">Opening {label(desk)}…</p>}
          >
            {children ??
              (desk.startsWith("tool-") && work.includes(desk) ? (
                <Tools />
              ) : (
                <Page />
              ))}
          </Suspense>
        </main>
      </div>
    </div>
  );
}
