import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight, BookOpen, CircuitBoard, CreditCard, Fingerprint, GanttChartSquare,
  Landmark, Layers3, Radar, ShieldCheck, Workflow,
} from "lucide-react";
import { ReplayIntroduction } from "@/components/UniverseTransition";
import { LightTrails } from "@/components/LightTrails";
import { AcademicFrame } from "./AcademicFrame";
import { editions, frameworkCategories, frameworkIds, frameworkMetadata, names, type Framework } from "./editions";
import { isEnterpriseFramework } from "../enterprise/workpapers";
import { savedPersonalProjects } from "./savedProjects";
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
function Card({ id }: { id: Framework }) {
  const Icon = icons[id];
  const edition = editions[id];
  return (
    <article className="standard-card" data-standard={id}>
      <div className="standard-art" aria-hidden="true">
        {id === "dora" || id === "eu-ai-act" ? <div className="standard-art-bars">{[17, 28, 24, 39, 54, 49, 71, 82, 63, 76, 87, 94].map((level, i) => <i key={i} style={{ height: `${level}%` }} />)}</div> : <LightTrails className="standard-art-wave" />}
      </div>
      <div className="standard-copy">
        <Icon className="standard-card-icon" strokeWidth={1.6} aria-hidden="true" />
        <h4>{names[id]}</h4>
        <p className="standard-full-name">{edition.name}</p>
        <p className="standard-edition">{edition.edition}</p>
        <p className="standard-description">{edition.description}</p>
        <a className="standard-source" href={edition.sources[0][1]} target="_blank" rel="noreferrer" aria-label={`Official source for ${names[id]}`}>Official source</a>
        <div className="standard-actions">
          <Link className="standard-explore" to={`${base}?standard=${id}`} aria-label={`Explore ${names[id]}`}>Explore <ArrowRight size={16} /></Link>
          <Link className="standard-demo" to={demoPath(id)} aria-label={`Try Demo for ${names[id]}`}>Try Demo</Link>
        </div>
      </div>
    </article>
  );
}

export default function StandardsLanding() {
  const [query, setQuery] = useSearchParams();
  const search = (query.get("q") ?? "").slice(0, 120);
  const category = frameworkCategories.find(group => group.id === query.get("category"))?.id ?? "all";
  const practice = query.get("practice") === "workpapers";
  const [recent, setRecent] = useState<ReturnType<typeof savedPersonalProjects>>([]);
  useEffect(() => {
    const update = () => setRecent(savedPersonalProjects());
    const deferred = window.setTimeout(update, 0);
    window.addEventListener("storage", update);
    return () => {
      window.clearTimeout(deferred);
      window.removeEventListener("storage", update);
    };
  }, []);
  function filter(key: string, value: string) {
    const next = new URLSearchParams(window.location.search);
    if (value && (key !== "category" || value !== "all")) next.set(key, value);
    else next.delete(key);
    setQuery(next, { replace: true });
  }
  const terms = search.trim().toLowerCase().split(/\s+/);
  const sections = frameworkCategories.filter(group => category === "all" || group.id === category).map(group => ({
    ...group,
    matches: group.frameworks.filter(id => (!practice || isEnterpriseFramework(id)) && terms.every(term =>
      [names[id], editions[id].name, editions[id].edition, editions[id].description, group.title].join(" ").toLowerCase().includes(term),
    )),
  })).filter(group => group.matches.length);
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
    <AcademicFrame title={selected ? names[selected] + " · X1 Academic" : "X1 Academic"} description={standard?.description}>
    <main className="standards-landing" id="xc-main">
      {selected && standard && Icon ? (
        <>
          <div className="standards-heading">
            <Link className="standards-breadcrumb" to={base}>All standards</Link>
            <div className="standards-selected-icon" aria-hidden="true"><Icon size={30} /></div>
            <h1 ref={heading} tabIndex={-1}>{names[selected]}</h1>
            <p>{standard.name} · {standard.edition}</p>
            <p>Verified <time dateTime={frameworkMetadata[selected].verified}>{frameworkMetadata[selected].verified}</time> · <a href={standard.sources[0][1]} target="_blank" rel="noreferrer">Official source</a></p>
            <Link className="standard-demo standalone" to={demoPath(selected)}>Try Demo</Link>
          </div>
          <nav className="standards-paths" aria-label={`${names[selected]} workspaces`}>
            {[
              { label: "Learn", icon: BookOpen, path: "explore", view: "learn", text: "Understand the structure, scope and requirements through examples and publisher guidance." },
              { label: "Assess & Simulate", icon: Workflow, path: "assess-simulate", view: "profile", text: "Evaluate implementation, collect evidence and explore assessed risks." },
              { label: "Plan & Implement", icon: GanttChartSquare, path: "implement-plan", view: "planner", text: "Turn gaps into an editable schedule with owners, milestones and validation." },
              ...(isEnterpriseFramework(selected) ? [{label:"Practitioner workpapers",icon:Workflow,path:"assess-simulate",view:"workpapers",text:"Build project records for the scopes, tests and decisions in this framework."}] : []),
            ].map(({label, icon: PathIcon, path, view, text}) => (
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
          <header className="standards-heading standards-overview-heading">
            <div className="standards-breadcrumb" aria-label="Breadcrumb"><Link to="/">Main website</Link><span aria-hidden="true">/</span> X1 Academic</div>
            <h1 ref={heading} tabIndex={-1}>X1 Academic<span>.</span></h1>
            <p>Apply cybersecurity, resilience, audit, privacy and AI frameworks through guided learning, assessment and implementation planning.</p>
            <LightTrails className="standards-hero-trails" />
          </header>
          {recent.length > 0 && <section className="standard-recent" aria-labelledby="recent-projects">
            <h2 id="recent-projects">Continue an assessment</h2>
            <ul>
              {recent.slice(0, 3).map(({ framework, name, timestamp }) => <li key={framework}>
                <Link to={`${base}/assess-simulate?standard=${framework}&view=profile&project=personal`}>
                  <span><small>{names[framework]}</small><strong>{name}</strong></span>
                  {timestamp > 0 && <time dateTime={new Date(timestamp).toISOString()}>{new Date(timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</time>}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </li>)}
            </ul>
          </section>}
          <section aria-labelledby="frameworks-and-standards">
            <div className="standard-index-heading">
              <h2 id="frameworks-and-standards" className="standard-featured-title">Frameworks &amp; Standards</h2>
              <div className="standard-index-filters">
                <input type="search" aria-label="Search frameworks and standards" placeholder="Search frameworks" value={search} maxLength={120} onChange={event => filter("q", event.target.value)} />
                <select aria-label="Framework category" value={category} onChange={event => filter("category", event.target.value)}>
                  <option value="all">All categories</option>
                  {frameworkCategories.map(group => <option key={group.id} value={group.id}>{group.title}</option>)}
                </select>
                <button type="button" className="standard-practice-filter" aria-pressed={practice} onClick={() => filter("practice", practice ? "" : "workpapers")}>
                  Practitioner workpapers
                </button>
              </div>
            </div>
            {(search || category !== "all" || practice) && <div className="standard-filter-summary">
              <p role="status" className="standard-match-count">{matchCount ? `${matchCount} matching ${matchCount === 1 ? "framework" : "frameworks"}` : "No frameworks match these filters."}</p>
              <button type="button" onClick={() => setQuery({}, { replace: true })}>Clear filters</button>
            </div>}
            {sections.map(group => <section key={group.id} className="standard-category" aria-labelledby={`category-${group.id}`}>
              <h3 id={`category-${group.id}`}>{group.title}</h3>
              <div className="standard-primary">{group.matches.map(id => <Card key={id} id={id} />)}</div>
            </section>)}
          </section>
          <div className="standards-replay"><ReplayIntroduction /></div>
        </>
      )}
    </main>
    </AcademicFrame>
  );
}
