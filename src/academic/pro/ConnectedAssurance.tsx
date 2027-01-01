import {save as saveSelection} from "./shared";
import {referenceDay} from "./referenceDay.ts";
import {Tracking,evidenceSlices} from "./Tracking";
import { useEffect, useState } from "react";
import { parseProject } from "../console/project";
import { consoleProjectKey } from "../console/savedProjects";
import { catalogue } from "../console/catalogue";
import {
  editions,
  frameworkIds,
  names,
  type Framework,
} from "../console/editions";
import { today } from "../studio/model";
import { intelligence } from "./intelligence";
import { useDesk } from "./shared";

// Read only mappings explicitly addressed to this edition. Never import conclusions
// or modify a target ledger, even when reference labels happen to match.
function lookup(id: string, target: Framework, demo: boolean) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return [];
  try {
    const matches = [];
    for (const key of Object.keys(localStorage)) {
      const source = frameworkIds.find(
        (f) =>
          f !== target &&
          (demo && [":case-copy-v4-demo",":case-copy-v10-demo"].some(suffix => key === consoleProjectKey(f)+suffix) || key === consoleProjectKey(f) + (demo ? "-demo" : "-work") ||
            (!demo &&
              key.startsWith(consoleProjectKey(f) + ":engagement:") &&
              key.endsWith("-work"))),
      );
      if (!source || localStorage.getItem(key + ":archive")) continue;
      const raw = localStorage.getItem(key);
      if (!raw || !raw.includes(id)) continue;
      const p = parseProject(raw);
      if (p.framework !== source || p.demo !== demo || p.identity?.id !== id)
        continue;
      const r = intelligence(p);
      matches.push(
        r.mappings
          .filter((m) => m.target === target)
          .map((m) => ({
            source,
            m,
            name: p.name,
            evidence: r.staleMapping(m)
              ? undefined
              : r.evidence.find((e) => e.id === m.origin)?.v,
          })),
      );
    }
    // A duplicate project identity is ambiguous, including after backup restoration.
    return matches.length === 1 ? matches[0] : [];
  } catch {
    return [];
  }
}

function SharedReferences() {
  const { p, f, link } = useDesk();
  const [input, setInput] = useState("");
  const [links, setLinks] = useState<ReturnType<typeof lookup> | null>(null);
  useEffect(() => {
    const clear = () => setLinks(null);
    window.addEventListener("storage", clear);
    window.addEventListener("focus", clear);
    return () => {
      window.removeEventListener("storage", clear);
      window.removeEventListener("focus", clear);
    };
  }, []);
  return (
    <details>
      <summary>Review shared evidence from another engagement</summary>
      <p>
        Enter a source engagement ID saved in this browser. Only links addressed
        to this framework and workspace mode appear. Check that the service and
        dates match before using a reference in your own test.
      </p>
      <div className="formgrid">
        <label>
          Source engagement ID
          <input
            maxLength={36}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setLinks(null);
            }}
          />
        </label>
        <button
          className="btn"
          disabled={!input.trim()}
          onClick={() => setLinks(lookup(input.trim(), f, p.demo))}
        >
          Find shared references
        </button>
      </div>
      {links?.length === 0 && (
        <p role="status">
          No unambiguous active source with a link to this framework was found.
        </p>
      )}
      {links?.map(({ source, m, name, evidence: v }) => (
        <article key={m.origin + "|" + m.destination}>
          <h4>
            {name} · {names[source]} {m.origin} → {m.destination}
          </h4>
          <p>
            {m.boundary} · {m.relation} · {m.reason} · {m.limitations}
          </p>
          {v ? (
            <>
              <p>
                {v.reference} · {v.source} · {v.custodian} · {v.observation} ·
                Expires {v.expires}
              </p>
              <p>
                {v.procedure} · {v.basisSample} · {v.limitations}
              </p>
              <p>
                Mapping reviewed by {m.reviewer} on {m.date} · {m.confidence}{" "}
                confidence
              </p>
              <a className="external" href={link("assess", m.destination)}>
                Test target independently →
              </a>
            </>
          ) : (
            <p>Review needed at source before reuse.</p>
          )}
        </article>
      ))}
    </details>
  );
}

export function ConnectedAssurance() {
  const { p, f, link, update, item } = useDesk();
  const report = intelligence(p);
  const [query,search]=useState("");
  const [active,setActive]=useState("Referenced");
  const slices=evidenceSlices(referenceDay(p));
  const retired=(report.l.revisions||[]).filter(({id,record})=>record.reference?.trim()&&report.l.entries[id]?.reference!==record.reference);
  const groups=[...new Set(report.rows.map(r=>r.group))];
  for(const group of groups)slices.push({label:"Referenced · "+group,includes:r=>r.group===group&&!!r.v.reference?.trim()});
  const subset=slices.find(s=>s.label===active);
  const visible=report.rows.filter(r=>!subset||subset.includes(r));
  const selection=visible.filter(({id,v})=>[f+"/"+id,id,f,v.reference,v.source,v.custodian,v.test,v.review].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const [origin, select] = useState(item);
  const [target, choose] = useState<Framework>(
    frameworkIds.find((x) => x !== f)!,
  );
  const [destination, pick] = useState("");
  const [reason, explain] = useState("");
  const [limitations, limit] = useState("");
  const [boundary, scope] = useState("");
  const [reviewer, review] = useState("");
  const [confidence, grade] = useState<"Low" | "Moderate" | "High">("Low");
  const [relation, relate] = useState<"Supports" | "Related" | "Partial">(
    "Partial",
  );
  const row =
    report.evidence.find((r) => r.id === origin) ?? report.evidence[0];
  const previous = report.mappings.find(
    (m) =>
      m.origin === row?.id &&
      m.target === target &&
      m.destination === destination,
  );
  const duplicate = previous && !report.staleMapping(previous);
  const choices = catalogue(target).items.filter(
    (r) => !r.withdrawn && !(target === "pci-dss" && r.id.startsWith("PCI-")),
  );
  const ready =
    row?.support === "Recorded evidence support" &&
    !duplicate &&
    choices.some((r) => r.id === destination) &&
    [reason, limitations, reviewer, boundary].every((s) => s.trim()) &&
    (previous || report.mappings.length < 250);
  function record() {
    if (!ready) return;
    update({
      mappings: [
        ...report.mappings.filter((m) => m !== previous),
        {
          origin: row.id,
          sourceBaseline: report.l.baseline ?? 0,
          sourceRevision: (report.l.revisions ?? []).filter(
            (r) => r.id === row.id,
          ).length,
          sourceEdition: editions[f].edition,
          target,
          targetEdition: editions[target].edition,
          destination,
          reason,
          reviewer,
          date: today(),
          relation,
          confidence,
          boundary,
          limitations,
          evidence: row.v.reference,
        },
      ],
    });
    pick("");
    explain("");
    limit("");
  }
  return (
    <section className="panel connected-register">
      <Tracking evidence data={report} slices={slices} active={active} select={s=>{search("");setActive(s)}}/>
      <details><summary>Superseded references · {retired.length} historical revisions</summary>
        {retired.map(({id,at,record},i)=><p key={i}>{at.slice(0,10)} · {id} · {record.reference} · {record.review||"Review unknown"}</p>)}
      </details>
      <div className="line spread"><h2>Evidence register</h2>
        <button onClick={()=>saveSelection("evidence-selection",{framework:f,asOf:referenceDay(p),fictional:p.demo,filters:{active,query},records:selection.map(({id,v,support})=>({id,...v,support:v.expires&&v.expires<referenceDay(p)?"Stale · refresh required":support}))})}>Export {selection.length} evidence records</button>
      </div>
      <p>Collect → Reference → Evaluate → Review</p>
      <label>Search evidence<input type="search" value={query} onChange={e=>search(e.target.value)}/></label>
      <p>Select a reference to inspect the linked test.</p><p>Use sanitised metadata only. Never paste confidential records or credentials.</p>
      <div className="register-scroll" tabIndex={0} role="region" aria-label="Evidence records">
      <table><thead><tr>{["Evidence ID","Reference","Source","Version","Owner","Observed","Expires","Review","Support"].map(t=><th scope="col" key={t}>{t}</th>)}</tr></thead>
      <tbody>{selection.map(({id,v,support})=><tr key={id}>
      <th scope="row"><a className="external" href={link("assess",id)}>{f}/{id}</a></th><td>{v.reference||"Missing"}</td><td>{v.source||"Unknown"}</td><td>{v.sourceVersion||"Unspecified"}</td><td>{v.custodian||"Unassigned"}</td><td>{v.observation||"Unknown"}</td><td>{v.expires||"Unknown"}</td><td>{v.review||"Pending"}</td><td>{v.expires&&v.expires<(referenceDay(p))?"Stale · refresh required":support}</td></tr>)}</tbody></table></div>
      <p>
        {report.metrics.assessed
          ? report.supported +
            " of " +
            report.metrics.assessed +
            " assessed references have complete metadata."
          : "Evidence coverage unavailable until testing begins."}{" "}
        Reviews are {p.demo ? "simulated" : "self-reported"}. Independent
        verification is unavailable.
      </p>
      <details>
        <summary>
          Evidence register · {report.evidence.length} references
        </summary>
        {report.evidence.map(({ id, state, v, support }) => (
          <details key={id}>
            <summary>
              {id} · {v.reference} · {state}
            </summary>
            <p>
              Evidence ID {report.identity?.id ?? "Legacy"}/{f}/{id}
            </p>
            <p>
              {support} · {v.source || "Source missing"} ·{" "}
              {v.custodian || "Owner missing"}
            </p>
            <p>
              {v.observation || "Undated"} · {v.procedure || "Method missing"} ·{" "}
              {v.basisSample || "Sample unknown"}
            </p>
            <p>
              {v.test || "Result missing"} · {v.review || "Unreviewed"} ·{" "}
              {v.reviewer || "Reviewer unknown"} · {v.reviewed || "Undated"}
            </p>
            <p>
              Expiry {v.expires || "unknown"} · Retention{" "}
              {v.retention || "unknown"} · Dependencies{" "}
              {v.dependency || "unknown"} ·{" "}
              {v.limitations || "Limitations missing"}
            </p>
            <a className="external" href={link("assess", id)}>
              Inspect test and remediation →
            </a>
          </details>
        ))}
      </details>
      <details>
        <summary>Previous findings · {report.l.revisions?.length ?? 0}</summary>
        {report.l.revisions?.map(({ at, id, record, scope }, i) => (
          <details key={i}>
            <summary>
              {id} · {at} · {record.finding}
            </summary>
            <p>
              {scope.boundary} · {record.reference} · {record.test} ·{" "}
              {record.review} · {record.reviewer} · {record.progress}
            </p>
          </details>
        ))}
      </details>
      <h3>X1 Connected Assurance</h3>
      <p>
        Map a shared control to another edition. Evidence stays with this
        engagement. Every target needs its own applicability decision, test and
        retest. Links never change another project's findings.
      </p>
      <SharedReferences key={f + String(p.demo) + p.identity?.id} />
      {report.mappings.length > 0 && (
        <p>
          Source engagement ID · <code>{p.identity?.id}</code>
        </p>
      )}
      {report.mappings.map((m) => {
        const stale = report.staleMapping(m);
        return (
          <details key={[m.origin, m.target, m.destination].join("|")}>
            <summary>
              {m.origin} → {names[m.target]} · {m.destination} ·{" "}
              {stale ? "Review needed" : m.relation}
            </summary>
            <p>
              {m.sourceEdition} → {m.targetEdition} · {m.boundary} ·{" "}
              {m.evidence}
            </p>
            <p>
              {m.reason} · {m.limitations} · {m.confidence} confidence
            </p>
            <p>
              {m.reviewer} · {m.date} · self-recorded
            </p>
            <a className="external" href={link("assess", m.origin)}>
              Review source control
            </a>
          </details>
        );
      })}
      {row ? (
        <details>
          <summary>Link a control and its evidence</summary>
          <div className="formgrid">
            <label>
              Source control
              <select value={row.id} onChange={(e) => select(e.target.value)}>
                {report.evidence.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.id} · {r.v.reference}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Target edition
              <select
                value={target}
                onChange={(e) => {
                  choose(e.target.value as Framework);
                  pick("");
                }}
              >
                {frameworkIds
                  .filter((x) => x !== f)
                  .map((x) => (
                    <option key={x} value={x}>
                      {editions[x].edition}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Target reference
              <select
                value={destination}
                onChange={(e) => pick(e.target.value)}
              >
                <option value="">Choose reference</option>
                {choices.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.id} · {r.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Relationship
              <select
                value={relation}
                onChange={(e) => relate(e.target.value as typeof relation)}
              >
                <option>Partial</option>
                <option>Supports</option>
                <option>Related</option>
              </select>
            </label>
            <label>
              Confidence
              <select
                value={confidence}
                onChange={(e) => grade(e.target.value as typeof confidence)}
              >
                <option>Low</option>
                <option>Moderate</option>
                <option>High</option>
              </select>
            </label>
            <label>
              Shared service and scope
              <input
                value={boundary}
                maxLength={240}
                onChange={(e) => scope(e.target.value)}
              />
            </label>
            <label>
              Mapping rationale
              <input
                value={reason}
                maxLength={1200}
                onChange={(e) => explain(e.target.value)}
              />
            </label>
            <label>
              Mapping limitations
              <input
                value={limitations}
                maxLength={240}
                onChange={(e) => limit(e.target.value)}
              />
            </label>
            <label>
              Mapping reviewer
              <input
                value={reviewer}
                maxLength={240}
                onChange={(e) => review(e.target.value)}
              />
            </label>
          </div>
          {row.support !== "Recorded evidence support" && (
            <p>Choose a reviewed test with current evidence metadata.</p>
          )}
          {previous && !duplicate && (
            <p>
              Recording this review replaces the previous mapping. The source
              finding history is retained.
            </p>
          )}
          {duplicate && <p>This relationship is already recorded.</p>}
          <button className="btn" disabled={!ready} onClick={record}>
            {previous && !duplicate ? "Renew link" : "Record link"}
          </button>
        </details>
      ) : (
        <a className="external" href={link("assess")}>
          Record a source assessment
        </a>
      )}
    </section>
  );
}
