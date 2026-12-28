import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { isEnterpriseFramework } from "../enterprise/workpapers";
import { filterResources, resources } from "../data/resources";
import { names, editions, frameworkIds } from "../console/editions";
import { catalogue } from "../console/catalogue";
import {
  useDesk,
  Title,
  Field,
  External,
  url,
  base,
  label,
  work,
} from "./shared";
import { labs } from "./Labs";
import { getSaved } from "./Library";

export default function Reading() {
  const { q, desk, classic, link, f } = useDesk(),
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
            ...(isEnterpriseFramework(f)
              ? { workpapers: "Practitioner workpapers" }
              : {}),
            planner: "Detailed planning",
            profile: "Advanced assessment",
          }).map(([k, n]) => (
            <a key={k} className="external" href={classic(k)}>
              {n} <ArrowRight />
            </a>
          ))}
          <a className="external" href={base + "learning/"}>
            Learning library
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
