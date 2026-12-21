import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Layers,
  ClipboardCheck,
  Radio,
  Building2,
  ShieldCheck,
  Folders,
  Network,
  FlaskConical,
  Flag,
  UsersRound,
  ChartNoAxesCombined,
  CalendarRange,
  Menu,
  X,
  ArrowUpRight,
  ChevronRight,
  Compass,
  Globe,
  BookOpen,
  ArrowLeft,
} from "lucide-react";
import { SiteSearchButton } from "@/components/SiteSearchButton";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { useTheme } from "@/lib/theme";
import { routeFor } from "@/experiences/registry";
import { AcademicFrame } from "../console/AcademicFrame";
import { frameworkIds, type Framework } from "../console/editions";
import { savedPersonalProjects } from "../console/savedProjects";
import "./hybrid.css";
import "../campus/campus.css";

export const base = "/x1-academic";
export function workspace(id: Framework, view = "profile") {
  const route = view === "planner" ? "implement-plan" : "assess-simulate";
  return base + "/" + route + "?standard=" + id + "&view=" + view;
}
export function assessment(id: Framework, code: string) {
  return workspace(id) + "&control=" + encodeURIComponent(code);
}
export const artwork = (n: number, sector = false) =>
  "/art/academic/" + (sector ? "sector" : "node") + "-" + n + ".webp";
export default function Desk({
  children,
  title,
  description,
}: {
  children: ReactNode;
  title: string;
  description?: string;
}) {
  const { pathname, search, hash } = useLocation();
  const path = pathname.replace(/\/$/, "");
  const [theme, setTheme] = useTheme();
  const [collapsed, collapse]=useState(false);
  const [filter, find] = useState("");
  const drawer = useRef<HTMLDialogElement>(null);
  const dest = routeFor(path);
  const selected = new URLSearchParams(search).get("standard") as Framework;
  const framework = frameworkIds.includes(selected)
    ? selected
    : (savedPersonalProjects()[0]?.framework ?? "nist-csf-2");
  const guided=!!dest||path==="/decision-lab"||path==="/knowledge-atlas";
  const groups = guided ? [["X1 Academic",[
    ["Overview",base,LayoutDashboard,"home"],
    ["Frameworks",base+"/?desk=frameworks",Layers,"standards catalogue"],
    ["Workspaces",base+"/?desk=workspaces",Folders,"projects"],
    ["Cyber Labs",base+"/?desk=labs",FlaskConical,"practice simulations"],
    ["Resources",base+"/?desk=resources",BookOpen,"sources"]
  ]]] as const : [
    [
      "Workspace",
      [
        ["Overview", base, LayoutDashboard, "home"],
        ["Framework Library", base + "#frameworks", Layers, "standards catalogue GRC"],
        ["My Workspaces",base+"?area=work",Folders,"saved projects demos"],
        ["Case Files",base+"?area=cases",Layers,"guided scenarios"],
        ["Assessments", workspace(framework,"bench"), ClipboardCheck, "controls risk compliance"],
      ],
    ],
    [
      "Practice & simulations",
      [
        ["Crisis Room", "/crisis-room", Radio, "incident response operational resilience"],
        [
          "Industry Twins",
          "/industry-twins",
          Building2,
          "simulation banking oil manufacturing healthcare telecom cloud",
        ],
        ["Decision Lab", "/decision-lab", FlaskConical, "recovery outage continuity"],
      ],
    ],
    [
      "Evidence & assurance",
      [
        ["Control Atlas",workspace(framework,"atlas"),Network,"mapping"],
        ["Evidence Journey",workspace(framework,"evidence"),ClipboardCheck,"validation"],
        ["Evidence Passport", "/evidence-passport", Folders, "mapping audit"],
        ["Assurance Studio", workspace(framework, "assurance"), ShieldCheck, "test controls"],
      ],
    ],
    [
      "Executive strategy",
      [
        ["Boardroom", "/boardroom", UsersRound, "investment budget"],
        ["Executive Briefing",workspace(framework,"brief"),BookOpen,"memo"],
        ["Executive reports", workspace(framework, "executive"), ChartNoAxesCombined, "dashboard export"],
        ["Implementation", workspace(framework, "planner"), CalendarRange, "planning roadmap"],
      ],
    ],
    [
      "Knowledge & missions",
      [
        ["Knowledge Atlas", "/knowledge-atlas", Network, "framework mapping"],
        ["Field Missions", "/field-missions", Flag, "scenario library"],
        ["Resource library", "/academic-library", BookOpen, "courses pdf"],
      ],
    ],
  ] as const;
  const active = path === base && new URLSearchParams(search).has("area") ? base+"?area="+new URLSearchParams(search).get("area"):path === base && (hash === "#frameworks" || selected) ? base + "#frameworks" : path;
  useEffect(() => {
    drawer.current?.close();
    find("");
    if (hash === "#frameworks" || hash.startsWith("#atlas-"))
      requestAnimationFrame(() => {
        const t = document.getElementById(hash.slice(1));
        t?.focus();
        t?.scrollIntoView();
      });
    else if (!hash) window.scrollTo(0, 0);
  }, [path, hash, selected]);
  const sections = groups.map(([name, links]) => {
    const visible = links.filter(([label, , , keywords]) =>
      (label + " " + name + " " + keywords).toLowerCase().includes(filter.trim().toLowerCase()),
    );
    return visible.length ? (
      <div key={name}>
        <div className="hx-caption">{name}</div>
        {visible.map(([label, url, Icon]) => (
          <Link
            key={url}
            to={url}
            onClick={() => drawer.current?.close()}
            aria-current={(guided ? label==="Cyber Labs" : active === url) ? "page" : undefined}
          >
            <Icon />
            {label}
            {active === url && <ChevronRight />}
          </Link>
        ))}
      </div>
    ) : null;
  });
  const nav = (
    <nav className="hx-nav" aria-label="Academic sections">
      <label className="hx-filter">
        <Compass aria-hidden />
        <input
          type="search"
          aria-label="Find a tool"
          value={filter}
          placeholder="Find a tool"
          onChange={(e) => find(e.target.value)}
        />
      </label>
      {sections}
      {!sections.some(Boolean) && <button onClick={() => find("")}>No matches · Clear search</button>}
    </nav>
  );
  return (
    <AcademicFrame focus title={title} description={description}>
      <div className={"hx"+(guided?" guided-activity":"")+(collapsed?" a2-collapsed":"")}>
        <header className="hx-head">
          <button className="hx-menu" aria-label="Academic menu" onClick={() => drawer.current?.showModal()}>
            <Menu />
          </button>
          <Link className="hx-brand" aria-label="X1 Academic overview" to={base}>
            <span className="x1-mark">X1</span> Academic
          </Link>
          <button className="a2-collapse" aria-label={collapsed?"Show navigation":"Hide navigation"} aria-expanded={!collapsed} onClick={()=>collapse(!collapsed)}><Menu/></button>
          <nav aria-label="Academic navigation">
            <Link to="/" aria-label="X1 Universe · Main website">
              <Globe /> X1 Universe
            </Link>
            <Link to="/insights-innovation" aria-label="X1 Insights">Insights</Link>
            <Link to="/games" aria-label="X1 Arcade">Arcade</Link>
          </nav>
          <div className="hx-tools">
            <SiteSearchButton />
            <ThemeSwitcher mode={theme} onChange={setTheme} />
          </div>
        </header>
        <dialog ref={drawer} className="hx-drawer" aria-label="Academic menu links" onClose={() => find("")}>
          <button aria-label="Close menu" onClick={() => drawer.current?.close()}>
            <X />
          </button>
          {nav}
          <Link to="/">
            <ArrowLeft /> Main website
          </Link>
        </dialog>
        <div className="hx-layout">
          <div className="hx-rail">{nav}</div>
          <main className="hx-main" id="xc-main" tabIndex={-1}>
            {guided&&<div className="activity-path">
              <Link to={base+"/?desk=labs"}><ArrowLeft/> Cyber Labs</Link>
              <details><summary>Practice guide</summary>
                <div>{(dest?.guide??(path==="/decision-lab"?"Select a service, vary the processing capacity and compare recovery times.":"Explore a concept, follow its evidence links and review the corresponding assessment."))}</div>
                <p>Review the result and identify the assumption most likely to change your decision. Use fictional data only.</p>
              </details>
            </div>}
            {children}
            <footer>
              <Link to="/">
                <ArrowLeft /> X1 Universe
              </Link>
              <Link to={base + "/standards?previous=1"}>
                Extended standards library <ArrowUpRight />
              </Link>
            </footer>
          </main>
        </div>
      </div>
    </AcademicFrame>
  );
}
