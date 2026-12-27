import { Advisory } from "./Advisory";
import { exercise, intelligence } from "./intelligence";
const photos: Record<string, string> = {
  "nist-csf-2":
    "Cybersecurity analyst at an enterprise security operations workstation.",
  "iso-27001":
    "Information security audit team reviewing documentation in a boardroom.",
  "pci-dss": "Hand presenting an unbranded payment card near a card terminal.",
  "nist-800-53": "A data centre aisle with network and server racks.",
  dora: "Modern glass financial district office buildings by a river.",
  gdpr: "Privacy professional reviewing documentation at a desk.",
  "eu-ai-act":
    "European Union flags outside modern institutional architecture.",
  "nist-ai-rmf": "AI researcher reviewing model evaluation charts on monitors.",
  "iso-22301": "Crisis-management team collaborating in an operations room.",
  itgc: "Technology auditor reviewing printed control workpapers at a desk.",
  "soc-2": "Assurance professionals discussing evidence around a laptop.",
};
import { Engagements } from "./Portfolio";
import { Preview } from "./Preview";
import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Folder,
  Grid2x2,
  Layers,
  List,
  ShieldCheck,
  Workflow,
  FlaskConical,
  ChartNoAxesColumn,
  Scan,
  Route,
  Monitor,
  Server,
  Database,
  Network,
  UserRound,
} from "lucide-react";
import { catalogue, cases } from "../console/catalogue";
import {
  names,
  editions,
  frameworkMetadata,
  frameworkIds,
  frameworkCategories,
  type Framework,
} from "../console/editions";
import {
  savedPersonalProjects,
  consoleProjectKey,
} from "../console/savedProjects";
import { parseProject, demoProject, type Project } from "../console/project";
import { filterResources, resources } from "../data/resources";
import {
  useDesk,
  Title,
  Field,
  External,
  url,
  base,
  Chip,
  label,
  work,
} from "./shared";
import { residualScore } from "../workspace/risk";
import { safeStorage } from "@/lib/storage";
import { labs } from "./Labs";

export function Diagram({
  f,
  select,
  active,
}: {
  f: Framework;
  select?: (id: string) => void;
  active?: string;
}) {
  const groups = catalogue(f).groups;
  const node = (id: string, name: string) =>
    select ? (
      <button
        key={name}
        title={groups.find((g) => g.id === id)?.title}
        aria-pressed={active === id}
        onClick={() => select(id)}
      >
        {name}
      </button>
    ) : (
      <span key={name}>{name}</span>
    );
  if (f === "nist-csf-2")
    return (
      <div className="function-map" aria-label="Six concurrent CSF functions">
        {groups.map((g) => node(g.id, label(g.title.toLowerCase())))}
      </div>
    );
  const box = (title: string, children: React.ReactNode) => (
    <div className={"mapbox " + f}>
      <strong>{title}</strong>
      {children}
    </div>
  );
  const flow = (...pairs: [string, string][]) => (
    <div className="mapflow">{pairs.map(([id, name]) => node(id, name))}</div>
  );
  const matrix = (
    <div className="matrix">{groups.map((g) => node(g.id, g.id))}</div>
  );
  switch (f) {
    case "nist-ai-rmf":
      return box(
        "Continuous risk management",
        <>
          {node("GOVERN", "Govern · across all activities")}
          <div className="junction">
            {node("MAP", "Map context")}
            {node("MEASURE", "Measure harm")}
            {node("MANAGE", "Manage risk")}
          </div>
          <small>Monitoring feeds back into context and decisions</small>
        </>,
      );
    case "iso-27001":
      return box(
        "ISMS · continual improvement",
        <>
          {flow(
            ["CL-4", "4 Context"],
            ["CL-5", "5 Leadership"],
            ["CL-6", "6 Risk planning"],
            ["CL-7", "7 Support"],
          )}
          {flow(
            ["CL-8", "8 Treatment"],
            ["CL-9", "9 Assurance"],
            ["CL-10", "10 Improve ↻"],
          )}
          <small>Statement of Applicability</small>
          <div className="junction">
            {groups.slice(7).map((g) => node(g.id, g.title))}
          </div>
        </>,
      );
    case "iso-22301":
      return box(
        "Continuity lifecycle",
        <>
          {flow(
            ["4", "Context"],
            ["5", "Mandate"],
            ["6", "Strategy"],
            ["7", "Resources"],
          )}
          {node("8", "BIA → dependencies → response → recovery")}
          {flow(["9", "Exercise and evaluate"], ["10", "Correct and repeat"])}
        </>,
      );
    case "pci-dss":
      return box(
        "Payment flow · illustrative scope",
        <>
          <div className="boundary">
            {flow(
              ["pci-1", "Merchant"],
              ["pci-3", "CDE · processing"],
              ["pci-4", "Payment provider"],
            )}
            {node("pci-12", "Connected and security-impacting systems")}
          </div>
          <small>Review all 12 requirement groups</small>
          <div className="matrix">
            {groups.map((g, i) => node(g.id, String(i + 1)))}
          </div>
        </>,
      );
    case "nist-800-53":
      return box(
        "System boundary → tailored baseline",
        <>
          {flow(
            ["RA", "Assess impact"],
            ["PL", "Select baseline"],
            ["CA", "Assess controls"],
          )}
          {matrix}
          <small>Check inherited controls and shared dependencies</small>
        </>,
      );
    case "dora":
      return box(
        "Critical financial function",
        <>
          {node("II", "ICT risk management")}
          <div className="junction">
            {node("III", "Incidents")}
            {node("IV", "Resilience testing")}
            {node("V", "Third parties")}
          </div>
          {node("VI", "Information sharing")}
        </>,
      );
    case "gdpr":
      return box(
        "Personal data lifecycle",
        <>
          {flow(
            ["II", "Collection"],
            ["IV", "Processing"],
            ["V", "Transfers"],
            ["II", "Retention and erasure"],
          )}
          <div className="junction">
            {node("III", "Individual rights")}
            {node("IV", "Accountability")}
          </div>
        </>,
      );
    case "eu-ai-act":
      return box(
        "Scope, actor and intended use",
        <>
          {node("I", "System or model? Check scope and exceptions")}
          <div className="junction">
            {node("II", "Prohibited? Stop")}
            {node("III", "High-risk? Check Article 6")}
            {node("V", "GPAI provider?")}
          </div>
          {node("IV", "Check transparency separately")}
          <small>Map applicable operator duties and transition dates</small>
        </>,
      );
    case "itgc":
      return box(
        "Financial reporting dependencies",
        <>
          {node("GV", "Account → assertion → application")}
          <div className="junction">
            {node("LA", "Logical access")}
            {node("CM", "Changes")}
            {node("OP", "Operations")}
          </div>
          {node("AV", "Validate supporting evidence")}
        </>,
      );
    case "soc-2":
      return box(
        "Service system boundary",
        <>
          <div className="boundary">
            {node("CC1", "Common Criteria + selected categories")}
            {matrix}
          </div>
          {flow(
            ["CC5", "Control mapping"],
            ["CC4", "Evidence by date or period"],
          )}
        </>,
      );
  }
}
export function NetworkArt({ labels }: { labels: string[] }) {
  return (
    <div className="mini">
      {[UserRound, Monitor, Network, Server, Database].map((I, i) => (
        <span key={i}>
          <I size={19} />
          {labels[i]}
        </span>
      ))}
    </div>
  );
}
function getSaved() {
  return savedPersonalProjects().flatMap(({ framework }) => {
    try {
      return [
        parseProject(
          safeStorage.get(consoleProjectKey(framework) + "-work") || "",
        ),
      ];
    } catch {
      return [];
    }
  });
}
function Portfolio({ p }: { p: Project }) {
  const s = intelligence(p).metrics,
    pct = s.applicable ? Math.round((s.assessed / s.applicable) * 100) : null;
  const risks = p.risks.filter((r) => r.status !== "Closed").map(residualScore);
  return (
    <div className="portfolio">
      <div
        className="pro-ring"
        style={{
          background:
            "conic-gradient(var(--accent) " + (pct || 0) + "%,var(--line) 0)",
        }}
      >
        <b>
          {pct === null ? "—" : pct + "%"}
          <small>Assessed</small>
        </b>
      </div>
      <div>
        <b>Open risks</b>
        {["High +", "Medium", "Low"].map((n, i) => (
          <p key={n}>
            <i />
            {n}{" "}
            <strong>
              {risks.filter((v) => (v >= 10 ? 0 : v >= 5 ? 1 : 2) === i).length}
            </strong>
          </p>
        ))}
      </div>
    </div>
  );
}
export function Home() {
  const saved = getSaved(),
    p =
      saved[0] ??
      (() => {
        try {
          return parseProject(
            safeStorage.get(consoleProjectKey("nist-csf-2") + "-demo") || "",
          );
        } catch {
          const demo = demoProject("nist-csf-2");
          return { ...demo, findings: exercise(demo) };
        }
      })(),
    s = intelligence(p).metrics;
  return (
    <>
      <Title
        title="Build cybersecurity expertise, in practice."
        sub="Learn standards, assess risk and build operational resilience."
      >
        <a className="btn demo" href={url("assess", p.framework, true)}>
          Try guided demo <ArrowRight />
        </a>
      </Title>
      <Advisory framework={p.framework} demo={p.demo}/>
      <section className="practice-banner">
        <img
          src="/academic/guided-demo.webp"
          fetchPriority="high"
          width="762"
          height="508"
          alt="Team reviewing a guided assessment"
        />
        <div>
          <h2>Start with a guided practice</h2>
          <p>
            Trace a decision from a security objective to a working control.
          </p>
          <a className="btn primary" href={url("learn", "nist-csf-2")}>
            Explore NIST CSF 2.0 <ArrowRight />
          </a>
        </div>
      </section>
      <div className="grid three hero">
        <a className="panel" href={url("frameworks")}>
          <h2>
            Frameworks <ArrowRight />
          </h2>
          <p>Explore standards, controls and relationships.</p>
          <div className="illustration">
            <Diagram f="nist-csf-2" />
          </div>
          <b>NIST CSF 2.0 · Six functions</b>
        </a>
        <a className="panel" href={url("labs")}>
          <h2>
            Cyber Labs <ArrowRight />
          </h2>
          <p>Test decisions in fictional environments.</p>
          <div className="illustration">
            <NetworkArt
              labels={["Employee", "Guest", "Gateway", "App", "Records"]}
            />
          </div>
          <b>Network access validation</b>
        </a>
        <a className="panel" href={url("workspaces")}>
          <h2>
            My workspaces <ArrowRight />
          </h2>
          <p>
            {p.demo ? "Fictional demo" : "Latest project"} · {p.name}
          </p>
          <div className="illustration">
            <Portfolio p={p} />
          </div>
          <b>
            {s.assessed} of {s.applicable} applicable items assessed
          </b>
        </a>
      </div>
      <div className="line">
        <a className="external" href="/world-tour/">World — AI Guardian Adventure <ArrowRight /></a>
        <a className="external" href="/decision-lab/">
          Test recovery in Decision Lab <ArrowRight />
        </a>
        <a className="external" href={url("board", p.framework, p.demo)}>
          Brief leadership on {names[p.framework]} <ArrowRight />
        </a>
      </div>
      <div className="panel pro-steps">
        <h3>Practice workflow</h3>
        {[
          BookOpen,
          Scan,
          ClipboardCheck,
          ShieldCheck,
          Route,
          Workflow,
          ChartNoAxesColumn,
        ].map((Icon, i) => {
          const d = [
            "learn",
            "scope",
            "assess",
            "evidence",
            "plan",
            "implement",
            "monitor",
          ][i];
          return (
            <a key={d} href={url(d, p.framework, p.demo)}>
              <i>
                <Icon />
              </i>
              {d === "evidence" ? "Validate" : label(d)}
            </a>
          );
        })}
      </div>
      <div className="grid split">
        <div>
          <h2>{p.demo ? "Explore a case" : "Continue your work"}</h2>
          <a className="panel line" href={url("board", p.framework, p.demo)}>
            <Folder />
            <div>
              <b>{p.name}</b>
              <p>
                {names[p.framework]} ·{" "}
                {p.demo ? "Fictional demo" : "Local project"}
              </p>
            </div>
            <ArrowRight />
          </a>
        </div>
        <div>
          <h2>Learning paths</h2>
          <div className="grid four paths">
            {[Layers, ClipboardCheck, ShieldCheck, Workflow].map((I, i) => (
              <a
                key={i}
                className="panel"
                href={url(
                  "frameworks",
                  "nist-csf-2",
                  false,
                  "",
                  frameworkCategories[i].id,
                )}
              >
                <I />
                {["Governance", "Assurance", "Resilience", "AI risk"][i]}
                <ArrowRight />
              </a>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
const sector = [
  "All sectors",
  "All sectors",
  "Payments",
  "All sectors",
  "Finance",
  "All sectors",
  "AI systems",
  "AI systems",
  "All sectors",
  "Finance",
  "Service providers",
];
const level = [
  "Foundation",
  "Practitioner",
  "Advanced",
  "Expert",
  "Advanced",
  "Practitioner",
  "Advanced",
  "Foundation",
  "Practitioner",
  "Advanced",
  "Advanced",
];
const coverage = (f: Framework) =>
  editions[f].category === "EU regulation"
    ? "Selected articles"
    : f === "itgc" || f === "soc-2"
      ? "Workpapers"
      : "Indexed references";
export function Catalogue() {
  const { q } = useDesk(),
    [query, set] = useState(""),
    [cat, C] = useState(
      (frameworkCategories.find((c) => c.id === q)?.title as string) || "",
    ),
    [industry, I] = useState(""),
    [difficulty, D] = useState(""),
    [kind, K] = useState(""),
    [type, T] = useState(""),
    [saved, S] = useState(false),
    [list, L] = useState(false);
  const projects = getSaved();
  const matches = frameworkIds.filter(
    (f, i) =>
      [
        names[f],
        editions[f].name,
        editions[f].description,
        editions[f].application,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (!cat ||
        frameworkCategories.some(
          (c) => c.title === cat && c.frameworks.some((id) => id === f),
        )) &&
      (!industry || sector[i] === industry || sector[i] === "All sectors") &&
      (!difficulty || level[i] === difficulty) &&
      (!kind || coverage(f) === kind) &&
      (!type || editions[f].category === type) &&
      (!saved || projects.some((p) => p.framework === f)),
  );
  return (
    <>
      <Title
        title="Frameworks & standards"
        sub="Choose a framework to study its structure, inspect examples or start an assessment."
      />
      <div className="filters">
        <Field
          name="Find a framework"
          type="search"
          value={query}
          set={set}
          placeholder="Name, topic or purpose"
        />
        <Field
          name="Learning path"
          value={cat}
          set={C}
          options={["", ...frameworkCategories.map((c) => c.title)]}
        />
        <Field
          name="Category"
          value={type}
          set={T}
          options={[
            "",
            ...new Set(frameworkIds.map((f) => editions[f].category)),
          ]}
        />
        <Field
          name="Coverage"
          value={kind}
          set={K}
          options={[
            "",
            "Selected articles",
            "Indexed references",
            "Workpapers",
          ]}
        />
      </div>
      <div className="line spread">
        <b>{matches.length} frameworks</b>
        <details>
          <summary>More filters</summary>
          <div className="line">
            <Field
              name="Sector"
              options={["", ...new Set(sector)]}
              value={industry}
              set={I}
            />
            <Field
              name="Level"
              options={["", ...new Set(level)]}
              value={difficulty}
              set={D}
            />
            <label>
              <input
                type="checkbox"
                checked={saved}
                onChange={(e) => S(e.target.checked)}
              />{" "}
              Saved only
            </label>
          </div>
        </details>
        <div className="line">
          <button aria-pressed={!list} onClick={() => L(false)}>
            <Grid2x2 /> Grid
          </button>
          <button aria-pressed={list} onClick={() => L(true)}>
            <List /> List
          </button>
        </div>
      </div>
      <div className={list ? "list" : "grid three"}>
        {matches.map((f) => {
          const e = editions[f],
            p = projects.find((p) => p.framework === f);
          return (
            <article key={f} className="framework-wrap">
              <a className="panel framework" href={url("learn", f)}>
                <img
                  loading="lazy"
                  src={"/frameworks/" + f + ".webp"}
                  width="762"
                  height="508"
                  alt={photos[f]}
                />
                <div>
                  <h2>{names[f]}</h2>
                  <small>
                    {e.category} · {e.edition}
                  </small>
                  <p>{e.description}</p>
                  {p && (
                    <Chip
                      value={intelligence(p).metrics.assessed + " assessed"}
                    />
                  )}
                </div>
                <span className="external">
                  Learn <ArrowRight />
                </span>
              </a>
              <div className="card-actions">
                <a className="btn demo" href={url("assess", f, true)}>
                  Try guided demo
                </a>
                <a className="btn" href={url("scope", f)}>
                  {p ? "Open workspace" : "Create workspace"}
                </a>
                <Preview f={f} />
              </div>
            </article>
          );
        })}
      </div>
      {!matches.length && (
        <p>No frameworks match. Clear a filter to broaden the search.</p>
      )}
    </>
  );
}
export function Learn() {
  const { f, link, classic, item } = useDesk(),
    e = editions[f],
    m = frameworkMetadata[f],
    { items, groups } = catalogue(f);
  const [id, set] = useState(
      items.find((r) => r.id === item)?.group || groups[0].id,
    ),
    [key, pick] = useState(item);
  const group = groups.find((g) => g.id === id)!,
    rows = items.filter((r) => r.group === id && !r.withdrawn);
  const c = rows.find((r) => r.id === key) ?? rows[0];
  function choose(v: string) {
    set(v);
    pick("");
  }
  return (
    <>
      <Title title={names[f]} sub={e.description}>
        <a className="btn" href={link("academy")}>
          Executive learning
        </a>
        <a className="btn" href={link("executive")}>
          Executive overview
        </a>
        <a className="btn demo" href={url("assess", f, true)}>
          Try guided demo
        </a>
        <a className="btn primary" href={url("scope", f)}>
          {getSaved().some((p) => p.framework === f)
            ? "Open workspace"
            : "Create workspace"}
        </a>
      </Title>
      <div className="grid wide">
        <div>
          <section className="panel">
            <h2>{e.name}</h2>
            <p>
              {e.edition} · {coverage(f)}
            </p>
            <div className="illustration large">
              <Diagram f={f} select={choose} active={id} />
            </div>
            <label>
              Explore all domains
              <select value={id} onChange={(ev) => choose(ev.target.value)}>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.id} · {g.title}
                  </option>
                ))}
              </select>
            </label>
            <p>{group.description}</p>
            {c ? (
              <>
                <label>
                  Reference
                  <select value={c.id} onChange={(ev) => pick(ev.target.value)}>
                    {rows.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.id} · {r.title}
                      </option>
                    ))}
                  </select>
                </label>
                <h3>
                  {c.id} · {c.title}
                </h3>
                <p>{c.explanation}</p>
                <div className="note">
                  <b>Worked example</b>
                  <p>{c.example}</p>
                  <b>Evidence to inspect</b>
                  <p>{c.evidence}</p>
                </div>
                <a className="external" href={link("assess", c.id)}>
                  Assess this reference <ArrowRight />
                </a>
              </>
            ) : (
              <p>
                No selected exercise in this chapter. Consult the official text.
              </p>
            )}
          </section>
        </div>
        <aside>
          <section className="panel">
            <h2>What you will learn</h2>
            {m.plan.map((t) => (
              <p className="objective" key={t}>
                {t}
              </p>
            ))}
            <h3>Scope & application</h3>
            <p>{e.application}</p>
            <h3>{cases[f].name} · Fictional case</h3>
            <p>{e.scenario}</p>
            <a className="btn" href={classic("learn")}>
              Full learning guide
            </a>
          </section>
          <section className="panel">
            <h3>Official sources</h3>
            <p>Edition review · 26 December 2026</p>
            {e.sources.map(([name, href]) => (
              <External key={href} href={href}>
                {name}
              </External>
            ))}
            <p>{m.reuse}</p>
          </section>
        </aside>
      </div>
    </>
  );
}
export function Workspaces() {
  const saved = getSaved();
  return (
    <>
      <Title
        title="Workspaces"
        sub="Manage local engagements. Original projects and fictional cases remain separate."
      >
        <a className="btn primary" href={url("frameworks")}>
          Choose framework
        </a>
      </Title>
      <Engagements />
      {saved.length === 0 && (
        <div className="note">
          No original projects in this browser. Define a scope to begin, or try
          a fictional case.
        </div>
      )}
      {saved.map((p) => (
        <div className="panel line spread" key={p.framework}>
          <div>
            <h2>{p.name}</h2>
            {names[p.framework]} · {intelligence(p).metrics.assessed} assessed
          </div>
          <a className="btn" href={url("board", p.framework)}>
            Open workspace
          </a>
        </div>
      ))}
      <h2>Projects & guided cases</h2>
      <div className="grid three">
        {frameworkIds.map((f) => (
          <section key={f} className="panel">
            <h3>{names[f]}</h3>
            <p>{cases[f].name} · Fictional demo</p>
            <div className="line">
              <a href={url("scope", f)} className="btn primary">
                {saved.some((p) => p.framework === f)
                  ? "Resume"
                  : "Start project"}
              </a>
              <a className="btn demo" href={url("assess", f, true)}>
                Try case
              </a>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
export function Reading() {
  const { q, desk, classic, link } = useDesk(),
    [term, set] = useState(q),
    [type, T] = useState(""),
    [difficulty, D] = useState("");
  const results = filterResources(term, { type, difficulty });
  const test = (v: string) => v.toLowerCase().includes(term.toLowerCase());
  return (
    <>
      <Title
        title={desk === "search" ? "Search X1 Academic" : "Resources"}
        sub="Publisher material, specialist workpapers and X1 tools."
      />
      <div className="filters">
        <Field name="Search" value={term} set={set} type="search" />
        <Field
          name="Resource type"
          value={type}
          set={T}
          options={["", ...new Set(resources.map((r) => r.type))]}
        />
        <Field
          name="Difficulty"
          value={difficulty}
          set={D}
          options={["", ...new Set(resources.map((r) => r.difficulty))]}
        />
      </div>
      {desk === "search" && (
        <section className="panel">
          <h2>Across the academy</h2>
          <div className="line">
            {frameworkIds
              .filter((f) => test(names[f] + editions[f].name))
              .map((f) => (
                <a className="btn" key={f} href={url("learn", f)}>
                  {names[f]}
                </a>
              ))}
            {labs
              .filter((l) => test(l.name + l.skills))
              .map((l) => (
                <a className="btn" key={l.name} href={l.href}>
                  {l.name}
                </a>
              ))}
            {work.filter(test).map((d) => (
              <a key={d} className="btn" href={link(d)}>
                {label(d)}
              </a>
            ))}
            {getSaved()
              .filter((p) => test(p.name))
              .map((p) => (
                <a
                  className="btn"
                  key={p.framework}
                  href={url("board", p.framework)}
                >
                  {p.name}
                </a>
              ))}
          </div>
          {term &&
            frameworkIds.flatMap((f) =>
              catalogue(f)
                .items.filter((r) => test(r.id + " " + r.title))
                .slice(0, 3)
                .map((r) => (
                  <a
                    className="external"
                    key={f + r.id}
                    href={url("learn", f, false, r.id)}
                  >
                    {names[f]} · {r.id} · {r.title}
                  </a>
                )),
            )}
        </section>
      )}
      <div className="grid wide">
        <div>
          <h2>{results.length} learning resources</h2>
          {results.map((r) => (
            <section className="panel" key={r.id}>
              <small>
                {r.publisher} · {r.difficulty}
              </small>
              <External href={r.url}>{r.title}</External>
              <p>{r.description}</p>
            </section>
          ))}
        </div>
        <aside className="panel">
          <h2>Specialist tools</h2>
          {Object.entries({
            graph: "Knowledge graph",
            governance: "Governance radar",
            experiment: "AI experiment",
            flow: "Data flow map",
            assurance: "Assurance Studio",
            atlas: "Control Atlas",
            planner: "Detailed planning",
            profile: "Advanced assessment",
          }).map(([k, n]) => (
            <a key={k} className="external" href={classic(k)}>
              {n} <ArrowRight />
            </a>
          ))}
          <a className="external" href={base + "?classic=1"}>
            Original study library
          </a>
          <a className="external" href={base + "resources/?previous=1"}>
            Resource explorer
          </a>
          <a className="external" href="/academic-library/">
            Published library
          </a>
        </aside>
      </div>
    </>
  );
}
