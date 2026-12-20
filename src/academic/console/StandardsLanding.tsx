import {lazy,Suspense} from 'react'
import { Welcome, Workspaces } from "../campus/Welcome"
import {go,coverage,image,audience,catalogueEntry} from "../campus/paths"
import {searchItems} from "../campus/academic-helpers.mjs"
import "../campus/campus.css"
const Introduction=lazy(()=>import("../campus/Introduction"))
const Cases=lazy(()=>import("../campus/Cases"))
import { useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CircuitBoard,
  CreditCard,
  Fingerprint,
  GanttChartSquare,
  Landmark,
  Layers3,
  Radar,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import { ReplayIntroduction } from "@/components/UniverseTransition";
import { savedPersonalProjects } from "./savedProjects";
import Desk, { artwork, workspace } from "../hybrid/Desk";
import {
  editions,
  frameworkCategories,
  frameworkIds,
  frameworkMetadata,
  names,
  type Framework,
} from "./editions";
import { isEnterpriseFramework } from "../enterprise/workpapers";
import "./standardsLanding.css";

const base = "/x1-academic";
const icons = {
  "nist-800-53": ShieldCheck,
  dora: Landmark,
  gdpr: Fingerprint,
  "eu-ai-act": CircuitBoard,
  "nist-csf-2": Radar,
  "nist-ai-rmf": CircuitBoard,
  "iso-27001": Layers3,
  "pci-dss": CreditCard,
  "iso-22301": Workflow,
  itgc: GanttChartSquare,
  "soc-2": ShieldCheck,
};
function demoPath(id: Framework) {
  return go(id,"profile","demo");
}
function Card({ id, saved }: { id: Framework; saved: boolean }) {
  const goal=useSearchParams()[0].get("goal");
  const Icon = icons[id],
    edition = editions[id];
  return (
    <article className="standard-card" data-standard={id}>
      <img className="a2-tile" loading="lazy" width="336" height="336" src={image(id)} alt=""/>
      <Link className="hx-name" to={base + "?classic=1&standard=" + id} aria-label={"Explore " + names[id]}>
        <Icon />
        <h4>{names[id]}</h4>
        <ArrowRight />
      </Link>
      <p>{edition.description}</p><small>{coverage(id)} · {audience[id]}</small>
      <a
        href={edition.sources[0][1]}
        target="_blank"
        rel="noreferrer"
        aria-label={edition.edition + " · Official source for " + names[id]}
      >
        {edition.edition} <ArrowUpRight />
      </a>
      <div className="hx-actions">
        <Link
          className="hx-btn"
          aria-label={goal==="learn"?"Learn "+names[id]:goal==="plan"?"Plan "+names[id]:(saved ? "Resume " : "Assess ") + names[id]}
          to={goal==="learn"?go(id,"learn"):goal==="plan"?go(id,"planner","work"):go(id,saved?"bench":"scope","work")}
        >
          {goal==="learn"?"Learn":goal==="plan"?"Plan":saved ? "Resume" : "Assess"}
        </Link>
        <Link aria-label={"Try Demo for " + names[id]} to={demoPath(id)}>
          Try Demo
        </Link>
      </div>
    </article>
  );
}
const features = [
  ["Crisis Room", "Lead an incident response", "/crisis-room", 2],
  ["Industry Twins", "Compare recovery paths", "/industry-twins", 1],
  ["Evidence Passport", "Map evidence to controls", "/evidence-passport", 4],
  ["Executive Boardroom", "Build an investment plan", "/boardroom", 3],
] as const;
export default function StandardsLanding() {
  const [query, setQuery] = useSearchParams();
  const projects = savedPersonalProjects(),
    recent = projects[0],
    savedOnly = query.get("status") === "saved";
  const search = (query.get("q") ?? "").slice(0, 120);
  const category = frameworkCategories.find((group) => group.id === query.get("category"))?.id ?? "all";
  const practice = query.get("practice") === "workpapers";
  function filter(key: string, value: string) {
    const next = new URLSearchParams(window.location.search);
    if (value && (key !== "category" || value !== "all")) next.set(key, value);
    else next.delete(key);
    setQuery(next, { replace: true });
  }
  const area=query.get("area"),goal=query.get("goal"),kind=query.get("coverage")
  const hits=new Set(searchItems(frameworkIds.map(catalogueEntry),search).map(x=>x.id))
  const sections = frameworkCategories
    .filter((group) => category === "all" || group.id === category)
    .map((group) => ({
      ...group,
      matches: group.frameworks.filter(
        (id) =>
          (!savedOnly || projects.some((p) => p.framework === id)) &&
          (!practice || isEnterpriseFramework(id)) &&
          (!kind||coverage(id)===kind) && hits.has(id)
      ),
    }))
    .filter((group) => group.matches.length);
  const matchCount = sections.reduce((total, group) => total + group.matches.length, 0);
  const requested = query.get("standard") as Framework;
  const selected = frameworkIds.includes(requested) ? requested : undefined;
  const heading = useRef<HTMLHeadingElement>(null);
  const previous = useRef<Framework | undefined>(selected);
  useEffect(() => {
    if (!location.hash) window.scrollTo(0,0);
    if (selected !== previous.current) {
      window.scrollTo(0, 0);
      heading.current?.focus({ preventScroll: true });
    }
    previous.current = selected;
  }, [selected,area]);
  const standard = selected && editions[selected];
  const Icon = selected && icons[selected];
  return (
    <Desk
      title={selected ? names[selected] + " · X1 Academic" : "X1 Academic"}
      description={standard?.description}
    >
      <div className="hx-home">
        {area==="work"?<Workspaces/>:area==="cases"?<Suspense fallback={<p role="status">Opening Case Files…</p>}><Cases/></Suspense>:selected && standard && Icon ? (
          <>
            <Suspense fallback={<p role="status">Opening {names[selected]}…</p>}><Introduction key={selected} f={selected} saved={projects.some(p=>p.framework===selected)}/></Suspense>
            <nav className="standards-paths" aria-label={`${names[selected]} workspaces`}>
              {[
                {
                  label: "Learn",
                  icon: BookOpen,
                  path: "explore",
                  view: "learn",
                  text: "Understand the structure, scope and requirements through examples and publisher guidance.",
                },
                {
                  label: "Assess & Simulate",
                  icon: Workflow,
                  path: "assess-simulate",
                  view: "profile",
                  text: "Evaluate implementation, collect evidence and explore assessed risks.",
                },
                {
                  label: "Plan & Implement",
                  icon: GanttChartSquare,
                  path: "implement-plan",
                  view: "planner",
                  text: "Turn gaps into an editable schedule with owners, milestones and validation.",
                },
                ...(isEnterpriseFramework(selected)
                  ? [
                      {
                        label: "Practitioner workpapers",
                        icon: Workflow,
                        path: "assess-simulate",
                        view: "workpapers",
                        text: "Build project records for the scopes, tests and decisions in this framework.",
                      },
                    ]
                  : []),
              ].map(({ label, icon: PathIcon, path, view, text }) => (
                <Link key={view} to={`${base}/${path}?standard=${selected}&view=${view}`}>
                  <PathIcon aria-hidden="true" />
                  <h2>{label}</h2>
                  <p>{text}</p>
                  <ArrowRight className="standard-path-arrow" aria-hidden="true" />
                </Link>
              ))}
            </nav>
          </>
        ) : (
          <>
            <Welcome/>
            {recent && (
              <Link className="hx-resume" to={workspace(recent.framework) + "&project=personal"}>
                Resume {names[recent.framework]} · {recent.name} <ArrowRight />
              </Link>
            )}
            <section aria-labelledby="frameworks-and-standards" id="frameworks" tabIndex={-1}>
              <div className="hx-index">
                <h2 className="a2-heading" id="frameworks-and-standards" aria-label="Frameworks &amp; Standards">Framework Library</h2>
                <input
                  type="search"
                  aria-label="Search frameworks and standards"
                  placeholder="Search frameworks…"
                  value={search}
                  maxLength={120}
                  onChange={(event) => filter("q", event.target.value)}
                />
                <select
                  aria-label="Framework category"
                  value={category}
                  onChange={(event) => filter("category", event.target.value)}
                >
                  <option value="all">All categories</option>
                  {frameworkCategories.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.title}
                    </option>
                  ))}
                </select>
                <select aria-label="Practitioner goal" value={goal??""} onChange={e=>filter("goal",e.target.value)}><option value="">All journeys</option><option value="learn">Learn</option><option value="assess">Assess</option><option value="plan">Plan</option></select>
                <select aria-label="Coverage type" value={kind??""} onChange={e=>filter("coverage",e.target.value)}><option value="">All coverage</option>{Array.from(new Set(frameworkIds.map(coverage))).map(v=><option key={v}>{v}</option>)}</select>
              </div>
              <div className="hx-chips">
                {[
                  ["all", "All"],
                  ["security", "Cybersecurity"],
                  ["assurance", "Audit"],
                  ["resilience", "Resilience & privacy"],
                  ["ai", "AI governance"],
                ].map(([id, title]) => (
                  <button key={id} aria-pressed={category === id} onClick={() => filter("category", id)}>
                    {title}
                  </button>
                ))}
                <button
                  aria-pressed={practice}
                  onClick={() => filter("practice", practice ? "" : "workpapers")}
                >
                  Practitioner workpapers
                </button>
                <button aria-pressed={savedOnly} onClick={() => filter("status", savedOnly ? "" : "saved")}>
                  Saved
                </button>
              </div>
              {(search || goal || kind || category !== "all" || practice || savedOnly) && (
                <div className="hx-actions">
                  <p role="status">
                    {matchCount
                      ? `${matchCount} matching ${matchCount === 1 ? "framework" : "frameworks"}`
                      : "No frameworks match these filters."}
                  </p>
                  <button className="hx-btn" onClick={() => setQuery({ classic: "1" }, { replace: true })}>
                    Clear filters
                  </button>
                </div>
              )}
              {sections.map((group) => (
                <section key={group.id} className="hx-category" aria-labelledby={`category-${group.id}`}>
                  <h3 id={`category-${group.id}`}>{group.title}</h3>
                  <div className="standard-primary">
                    {group.matches.map((id) => (
                      <Card key={id} id={id} saved={projects.some((p) => p.framework === id)} />
                    ))}
                  </div>
                </section>
              ))}
            </section>
            <h2 className="a2-heading">Signature experiences</h2>
            <nav className="hx-features" aria-label="Signature experiences">
              {features.map(([name, outcome, path, n]) => (
                <Link key={path} to={path}>
                  <img loading="lazy" width="320" height="320" src={artwork(n, n === 1)} alt="" />
                  <ArrowRight />
                  <strong>{name}</strong>
                  <span>{outcome}</span>
                </Link>
              ))}
            </nav>
            <div className="hx-actions">
              <Link className="hx-btn" to={workspace(recent?.framework??"nist-csf-2","assurance")}>Review tests in Assurance Studio →</Link>
              <Link className="hx-btn" to="/knowledge-atlas">
                Map evidence in Knowledge Atlas →
              </Link>
              <Link className="hx-btn" to="/decision-lab">
                Test recovery in Decision Lab →
              </Link>
              <Link className="hx-btn" to="/field-missions">
                Field Missions →
              </Link>
            </div>
            <div className="standards-replay">
              <ReplayIntroduction />
            </div>
          </>
        )}
      </div>
    </Desk>
  );
}
