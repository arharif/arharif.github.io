import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Landmark,
  Search,
  ShieldCheck,
  Activity,
  RefreshCw,
  Radio,
} from "lucide-react";
import { catalogue, names, type Framework } from "../console/catalogue";
import { editions, frameworkMetadata } from "../console/editions";
import { audience, go, image, studios, base, coverage } from "./paths";
import { Journey } from "./Journey";
import "./intro.css";
const glyphs = [Landmark, Search, ShieldCheck, Radio, Activity, RefreshCw];
const related: Record<Framework, Framework> = {
  "nist-csf-2": "nist-800-53",
  "nist-800-53": "nist-csf-2",
  "iso-27001": "iso-22301",
  "iso-22301": "dora",
  "pci-dss": "itgc",
  itgc: "soc-2",
  "soc-2": "iso-27001",
  gdpr: "eu-ai-act",
  dora: "iso-22301",
  "nist-ai-rmf": "eu-ai-act",
  "eu-ai-act": "nist-ai-rmf",
};
const routes: Partial<Record<Framework, string[]>> = {
  "nist-800-53": ["System boundary", "Impact", "Provider", "Inheritance"],
  "nist-ai-rmf": ["Govern", "Map", "Measure", "Manage"],
  "iso-27001": [
    "Interested parties",
    "Risk treatment",
    "Audit scope",
    "Management review",
  ],
  "pci-dss": ["Merchant", "Gateway", "Processor", "Settlement"],
  gdpr: ["Collection", "Use", "Storage", "Sharing", "Retention", "Disposal"],
  "iso-22301": [
    "Service",
    "Dependencies",
    "Alternate site",
    "Recovery",
    "Retest",
  ],
  "soc-2": ["Service", "Commitments", "Subservice", "Observation period"],
  "eu-ai-act": ["Use case", "Actor", "Risk screening", "Review"],
  dora: ["Critical function", "ICT supplier", "Disruption", "Testing"],
  itgc: ["Risk", "Walkthrough", "Design", "Operation", "Exception"],
};
export default function Introduction({
  f,
  saved,
}: {
  f: Framework;
  saved: boolean;
}) {
  const { groups, items } = catalogue(f),
    e = editions[f],
    m = frameworkMetadata[f];
  const [group, pick] = useState(groups[0]),
    [term, search] = useState("");
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    head.current?.focus({ preventScroll: true });
  }, []);
  const rows = items.filter(
      (c) => !c.withdrawn && (f !== "pci-dss" || !c.id.startsWith("PCI-")),
    ),
    members = rows.filter((c) => c.group === group.id);
  const csf = f === "nist-csf-2",
    partner = related[f];
  const show = groups.filter((g) =>
    (g.title + " " + g.id).toLowerCase().includes(term.toLowerCase()),
  );
  return (
    <article className="a2-intro">
      <div className="a2-mast">
        <div>
          <Link to={base + "#frameworks"}>Framework Library</Link> /{" "}
          {studios[f].studio}
          <h1 tabIndex={-1} ref={head}>
            {names[f]}
          </h1>
          <strong>{e.edition}</strong>
          <p>{e.description}</p>
          <div className="hx-actions">
            <Link className="hx-btn primary" to={go(f, "bench", "work")}>
              {saved ? "Resume assessment" : "Start assessment"}
            </Link>
            <Link className="hx-btn" to={go(f, "bench", "demo") + "&guided=1"}>
              Try guided demo
            </Link>
          </div>
        </div>
        {csf ? (
          <div className="a2-ring" role="group" aria-label="Core functions">
            {groups.map((g, i) => {
              const Icon = glyphs[i];
              return (
                <button
                  key={g.id}
                  aria-pressed={g === group}
                  onClick={() => pick(g)}
                >
                  <Icon />
                  {g.title}
                </button>
              );
            })}
            <strong>
              NIST
              <br />
              CSF 2.0
            </strong>
          </div>
        ) : (
          <div className="a2-visual">
            <img width="336" height="336" alt="" src={image(f)} />
            <div>
              <strong>{group.title}</strong>
              <p>{group.description}</p>
              <Link to={go(f, "scope", "work")}>Define scope →</Link>
            </div>
          </div>
        )}
      </div>
      <Journey f={f} mode="work" />
      {routes[f] && (
        <div className="a2-process" aria-label="Example workflow">
          {routes[f]?.map((step, i) => (
            <Link key={step} to={go(f, "scope", "work") + "&zone=" + i}>
              {step} →
            </Link>
          ))}
        </div>
      )}
      <div className="a2-grid">
        <section className="a2-box">
          <h2>Framework architecture</h2>
          <p>
            {groups.length} areas · {rows.length}{" "}
            {f === "soc-2"
              ? "available criteria including optional categories"
              : "X1 items"}
          </p>
          {groups.length > 7 && (
            <input
              className="a2-search"
              type="search"
              aria-label="Find area"
              placeholder="Find area or ID"
              value={term}
              onChange={(e) => search(e.target.value)}
            />
          )}
          <select
            aria-label="Framework area"
            className="a2-search"
            value={show.includes(group) ? group.id : ""}
            onChange={(ev) =>
              pick(groups.find((g) => g.id === ev.target.value)!)
            }
          >
            <option disabled value="">
              Choose area
            </option>
            {show.map((g) => (
              <option key={g.id} value={g.id}>
                {g.id} · {g.title}
              </option>
            ))}
          </select>
          {!show.length && (
            <p>No matching area. Clear the search to see all areas.</p>
          )}
          <div aria-live="polite">
            <h3>{group.title}</h3>
            <p>{group.description}</p>
            {members.length ? (
              <>
                <strong>{members.length} items</strong>
                <p>
                  {members[0].id} · {members[0].title}
                </p>
                <Link to={go(f, "bench", "work", members[0].id)}>
                  Inspect in project →
                </Link>
              </>
            ) : (
              <p>Reference only. No X1 assessment items here.</p>
            )}
          </div>
        </section>
        <section className="a2-box">
          <h2>Practical example</h2>
          <p>Fictional scenario · {e.scenario}</p>
          <img
            src={csf ? "/art/campus/small.webp" : image(f)}
            width="336"
            height="336"
            alt=""
          />
        </section>
        <section className="a2-box">
          <h2>Your first steps</h2>
          <p>For {audience[f].toLowerCase()}</p>
          {m.plan.map((step, i) => (
            <Link
              className="a2-step"
              key={step}
              to={go(f, ["learn", "scope", "bench"][i], "work")}
            >
              <b>{i + 1}</b>
              {step}
            </Link>
          ))}
          <Link to={base + "?standard=" + partner}>
            Related · {names[partner]} →
          </Link>
        </section>
        <section className="a2-box">
          <h2>Official source</h2>
          <a href={e.sources[0][1]} target="_blank" rel="noreferrer">
            {e.sources[0][0]} ↗
          </a>
          <p>Catalogue review · {m.verified}</p>
          <h3>{coverage(f)}</h3>
          <p>{m.reuse}</p>
          <details>
            <summary>Scope and sources</summary>
            <p>{e.application}</p>
            {e.sources.map(([name, url]) => (
              <p key={name}>
                <a target="_blank" rel="noreferrer" href={url}>
                  {name} ↗
                </a>
              </p>
            ))}
          </details>
        </section>
      </div>
    </article>
  );
}
