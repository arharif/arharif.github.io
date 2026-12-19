import { useEffect, useRef, useState } from "react";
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
  return `${base}/assess-simulate?standard=${id}&view=profile&demo=1`;
}
function Card({ id, saved }: { id: Framework; saved: boolean }) {
  const Icon = icons[id],
    edition = editions[id];
  return (
    <article className="standard-card" data-standard={id}>
      <Link className="hx-name" to={base + "?standard=" + id} aria-label={"Explore " + names[id]}>
        <Icon />
        <h4>{names[id]}</h4>
        <ArrowRight />
      </Link>
      <p>{edition.description}</p>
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
          aria-label={(saved ? "Resume " : "Assess ") + names[id]}
          to={workspace(id) + "&project=personal"}
        >
          {saved ? "Resume" : "Assess"}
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
  const terms = search.trim().toLowerCase().split(/\s+/);
  const sections = frameworkCategories
    .filter((group) => category === "all" || group.id === category)
    .map((group) => ({
      ...group,
      matches: group.frameworks.filter(
        (id) =>
          (!savedOnly || projects.some((p) => p.framework === id)) &&
          (!practice || isEnterpriseFramework(id)) &&
          terms.every((term) =>
            [names[id], editions[id].name, editions[id].edition, editions[id].description, group.title]
              .join(" ")
              .toLowerCase()
              .includes(term),
          ),
      ),
    }))
    .filter((group) => group.matches.length);
  const matchCount = sections.reduce((total, group) => total + group.matches.length, 0);
  const requested = query.get("standard") as Framework;
  const selected = frameworkIds.includes(requested) ? requested : undefined;
  const heading = useRef<HTMLHeadingElement>(null);
  const previous = useRef<Framework | undefined>(selected);
  useEffect(() => {
    if (selected !== previous.current) {
      window.scrollTo(0, 0);
      heading.current?.focus({ preventScroll: true });
    }
    previous.current = selected;
  }, [selected]);
  const standard = selected && editions[selected];
  const Icon = selected && icons[selected];
  return (
    <Desk
      title={selected ? names[selected] + " · X1 Academic" : "X1 Academic"}
      description={standard?.description}
    >
      <div className="hx-home">
        {selected && standard && Icon ? (
          <>
            <div className="standards-heading">
              <Link className="standards-breadcrumb" to={base}>
                All standards
              </Link>
              <div className="standards-selected-icon" aria-hidden="true">
                <Icon size={30} />
              </div>
              <h1 ref={heading} tabIndex={-1}>
                {names[selected]}
              </h1>
              <p>
                {standard.name} · {standard.edition}
              </p>
              <p>
                Verified{" "}
                <time dateTime={frameworkMetadata[selected].verified}>
                  {frameworkMetadata[selected].verified}
                </time>{" "}
                ·{" "}
                <a href={standard.sources[0][1]} target="_blank" rel="noreferrer">
                  Official source
                </a>
              </p>
              <p>{standard.description}</p>
              <div className="hx-actions">
                <Link className="hx-btn primary" to={workspace(selected) + "&project=personal"}>
                  {projects.some((p) => p.framework === selected) ? "Resume assessment" : "Open assessment"}
                </Link>
                <Link className="hx-btn" to={demoPath(selected)}>
                  Try Demo
                </Link>
                <Link className="hx-btn" to={workspace(selected, "executive")}>
                  Executive dashboard
                </Link>
              </div>
            </div>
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
            <header className="hx-hero">
              <div className="hx-landscape" aria-hidden="true">
                <svg viewBox="0 0 520 230" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M-40 173h235l120-67h215M55 52h197l201 114h100M126 125l78 47h187l67-42M13 200h154l172-93" />
                  <circle cx="195" cy="173" r="4" />
                  <circle cx="391" cy="172" r="4" />
                </svg>
                {[1, 5, 3].map((n) => (
                  <img key={n} loading={n === 3 ? "eager" : "lazy"} width="320" height="320" src={artwork(n)} alt="" />
                ))}
              </div>
              <div className="hx-caption">Cybersecurity &amp; resilience</div>
              <h1 ref={heading} tabIndex={-1}>
                X1 Academic<span>.</span>
              </h1>
              <p>
                Assess controls, rehearse critical decisions and turn gaps into a plan your team can act on.
              </p>
              <div className="hx-actions">
                <button
                  className="hx-btn primary"
                  onClick={() => {
                    const t = document.getElementById("frameworks");
                    t?.focus();
                    t?.scrollIntoView();
                  }}
                >
                  Explore frameworks <ArrowRight />
                </button>
                <Link className="hx-btn" to="/crisis-room">
                  <Radar />
                  Enter Crisis Room
                </Link>
              </div>
            </header>
            {recent && (
              <Link className="hx-resume" to={workspace(recent.framework) + "&project=personal"}>
                Resume {names[recent.framework]} · {recent.name} <ArrowRight />
              </Link>
            )}
            <nav className="hx-features" aria-label="Signature experiences">
              {features.map(([name, outcome, path, n]) => (
                <Link key={path} to={path}>
                  <img width="320" height="320" src={artwork(n, n === 1)} alt="" />
                  <ArrowRight />
                  <strong>{name}</strong>
                  <span>{outcome}</span>
                </Link>
              ))}
            </nav>
            <section aria-labelledby="frameworks-and-standards" id="frameworks" tabIndex={-1}>
              <div className="hx-index">
                <h2 id="frameworks-and-standards">Frameworks &amp; Standards</h2>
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
              {(search || category !== "all" || practice || savedOnly) && (
                <div className="hx-actions">
                  <p role="status">
                    {matchCount
                      ? `${matchCount} matching ${matchCount === 1 ? "framework" : "frameworks"}`
                      : "No frameworks match these filters."}
                  </p>
                  <button className="hx-btn" onClick={() => setQuery({}, { replace: true })}>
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
            <div className="hx-actions">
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
