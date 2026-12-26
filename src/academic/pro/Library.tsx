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
import {
  parseProject,
  demoProject,
  stats,
  type Project,
} from "../console/project";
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
      <button key={id} aria-pressed={active === id} onClick={() => select(id)}>
        {name}
      </button>
    ) : (
      <span key={id}>{name}</span>
    );
  if (f === "nist-csf-2")
    return (
      <div className="function-map" aria-label="Six concurrent CSF functions">
        {groups.map((g) => node(g.id, label(g.title.toLowerCase())))}
      </div>
    );
  const gov = f === "nist-ai-rmf";
  const cycle = f === "iso-27001" || f === "iso-22301";
  if (gov)
    return (
      <div className="structure">
        {node(groups[0].id, "Govern")}
        <div className="branches">
          {groups.slice(1).map((g) => node(g.id, label(g.title.toLowerCase())))}
        </div>
      </div>
    );
  if (cycle)
    return (
      <div className="cycle">
        {[0, 4, 5, 6].map((n, i) =>
          node(
            groups[n].id,
            ["Plan · 4–7", "Do · 8", "Check · 9", "Act · 10"][i],
          ),
        )}
        <b>{f === "iso-27001" ? "ISMS" : "BCMS"}</b>
      </div>
    );
  if (f === "pci-dss")
    return (
      <div className="chain">
        {node(groups[0].id, "Network")}→{node(groups[2].id, "Stored data")}→
        {node(groups[3].id, "Transmission")}
      </div>
    );
  if (f === "nist-800-53" || f === "soc-2")
    return <div className="tiles">{groups.map((g) => node(g.id, g.id))}</div>;
  const topics = {
    dora: ["ICT risk", "Incidents", "Testing", "Third parties"],
    gdpr: ["Principles", "Rights", "Controller", "Transfers"],
    "eu-ai-act": ["Prohibited", "High risk", "Disclosure", "GPAI"],
    itgc: groups
      .slice(0, 4)
      .map((g) => g.title.split(" ").slice(0, 2).join(" ")),
  };
  const tags = topics[f as keyof typeof topics];
  return (
    <div className="columns">
      {tags.map((name, i) => {
        const g = groups[i + (f === "itgc" ? 0 : 1)];
        return node(g.id, g.id + " · " + name);
      })}
    </div>
  );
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
  const s = stats(p),
    pct = s.applicable.length
      ? Math.round((s.scored.length / s.applicable.length) * 100)
      : null;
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
          <small>Rated</small>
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
          return demoProject("nist-csf-2");
        }
      })(),
    s = stats(p);
  return (
    <>
      <Title
        title="Build cybersecurity expertise, in practice."
        sub="Learn standards, assess risk and build operational resilience."
      >
        <a className="btn primary" href={url("assess", p.framework, p.demo)}>
          {p.demo ? "Try guided demo" : "Resume workspace"} <ArrowRight />
        </a>
      </Title>
      <section className="practice-banner">
        <img
          src="/art/practice/02.webp"
          fetchPriority="high"
          width="960"
          height="720"
          alt=""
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
            {s.scored.length} of {s.applicable.length} applicable items rated
          </b>
        </a>
      </div>
      <div className="line">
        <a className="external" href="/decision-lab/">
          Test recovery in Decision Lab <ArrowRight />
        </a>
        <a className="external" href={url("executive", p.framework, p.demo)}>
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
          <a className="panel line" href={url("maturity", p.framework, p.demo)}>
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
                {!list && (
                  <div className="illustration">
                    <Diagram f={f} />
                  </div>
                )}
                <div>
                  <h2>{names[f]}</h2>
                  <small>{e.edition}</small>
                  <p>{e.description}</p>
                  {p && <Chip value={stats(p).scored.length + " rated"} />}
                </div>
                <span className="btn primary">
                  Explore framework <ArrowRight />
                </span>
              </a>
              <Preview f={f} />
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
        <a className="btn primary" href={link("academy")}>Executive learning</a>
        <a className="btn" href={link("executive")}>
          Executive overview
        </a>
        <a className="btn" href={url("assess", f, true)}>
          Try guided demo
        </a>
        <a className="btn primary" href={link("scope")}>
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
      <Engagements/>
      {saved.length === 0 && (
        <div className="note">
          No original projects in this browser. Define a scope to begin, or try a fictional
          case.
        </div>
      )}
      {saved.map((p) => (
        <div className="panel line spread" key={p.framework}>
          <div>
            <h2>{p.name}</h2>
            {names[p.framework]} · {stats(p).scored.length} rated
          </div>
          <a className="btn" href={url("monitor", p.framework)}>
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
              <a className="btn" href={url("assess", f, true)}>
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
                  href={url("monitor", p.framework)}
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
