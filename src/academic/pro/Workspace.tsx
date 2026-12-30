import {Outlook} from "./Outlook";
import {RiskSummary} from "./RiskSummary";
import {Assets} from "./Assets";
import {isOpenRisk} from "../workspace/risk.ts";
import {MethodScope} from "./Findings";
import {intelligence,management} from "./intelligence";
import { useState } from "react";
import { stats } from "../console/project";
import { catalogue, cases } from "../console/catalogue";
import { editions, frameworkMetadata } from "../console/editions";
import { FrameworkScope } from "../console/FrameworkScope";
import {
  useDesk,
  Field,
  Metrics,
  Title,
  Chip,
  External,
  scale,
  num,
  save,
  type Row,
} from "./shared";
import {
  blankRisk,
  validateRisk,
  band,
  inherentScore,
  residualScore,
  riskStatuses,
  riskMethod,
  type RiskRecord,
} from "../workspace/risk";
import { today } from "../studio/model";
import { Target, ArrowRight, Download } from "lucide-react";
import { isEnterpriseFramework } from "../enterprise/workpapers";
import { assurance } from "./engine";
export function Scope() {
  const { p, update, pro, edit, link, f, classic } = useDesk();
  return (
    <>
      <Title title="Define the scope" sub={frameworkMetadata[f].scope}>
        <a href={link("assess")} className="btn primary">
          Assess controls <ArrowRight />
        </a>
      </Title>
      <div className="grid wide">
        <div className="panel">
          <h2>Business context</h2>
          <p>Changes to the business boundary or inventory return tests to draft and preserve prior recorded findings.</p>
          <div className="formgrid">
            <Field
              name="Project or organisation"
              value={p.name}
              set={(v) => update({ name: v || "Untitled" })}
            />
            <Field
              name="Accountable owner"
              value={pro.owner}
              set={(v) => edit({ owner: v })}
              placeholder={p.demo ? cases[f].owner : ""}
            />
            <Field
              name="Critical service"
              value={pro.service}
              set={(v) => edit({ service: v })}
              placeholder={p.demo ? cases[f].scope : ""}
            />
            <Field
              name="Systems & assets"
              value={pro.assets}
              set={(v) => edit({ assets: v })}
            />
          </div>
          <Field
            name="Dependencies & suppliers"
            value={pro.dependencies}
            set={(v) => edit({ dependencies: v })}
            max={3000}
            type="area"
          />
          {f === "soc-2" && (
            <fieldset>
              <legend>Additional trust categories</legend>
              {(["A", "PI", "C", "P"] as const).map((c, i) => (
                <label key={c}>
                  <input
                    type="checkbox"
                    checked={p.trustCategories.includes(c)}
                    onChange={(e) =>
                      update({
                        trustCategories: e.target.checked
                          ? [...p.trustCategories, c]
                          : p.trustCategories.filter((k) => k !== c),
                      })
                    }
                  />{" "}
                  {
                    [
                      "Availability",
                      "Processing integrity",
                      "Confidentiality",
                      "Privacy",
                    ][i]
                  }
                </label>
              ))}
            </fieldset>
          )}
          <FrameworkScope expanded />
          <MethodScope/>
        </div>
        <aside className="panel">
          <h2><Target aria-hidden="true" /> Scope review</h2>
          <p>{p.assets?.length || 0} inventory records</p>
          {["In scope","Out of scope","To confirm"].map(s=><p key={s}>{s} · {p.assets?.filter(a=>a.scope===s).length||0}</p>)}
          <p>Changing the boundary returns current tests to draft. Export a backup before revising it.</p>
          <p>{editions[f].application}</p>
          <h3>{stats(p).rows.length} available references</h3>
          <p>
            Set applicability and document exclusions in the assessment
            register. Revising boundaries triggers evidence review.
          </p>
          <a className="external" href={classic("scope")}>
            Specialist scope editor
          </a>
          {isEnterpriseFramework(f) && (
            <a className="external" href={classic("workpapers")}>
              Practitioner workpapers
            </a>
          )}
        </aside>
      </div>
      <Assets/>
    </>
  );
}
export function Counts() {
  const { p } = useDesk(),
    s = stats(p);
  return (
    <Metrics
      data={[
        [s.scored.length + " / " + s.applicable.length, "Rated / applicable"],
        [s.met, "At target"],
        [s.gaps.length, "Below target"],
        [s.applicable.length - s.scored.length, "Unassessed"],
        [s.rows.length - s.applicable.length, "Excluded"],
      ]}
    />
  );
}
export function Assessment() {
  const { p, link, f, item, q, classic, status, assess } = useDesk(),
    s = stats(p);
  const [id, pick] = useState(item),
    [group, G] = useState(q),
    [term, S] = useState(""),
    [state, F] = useState(""),
    [evidence, E] = useState(""),
    [guided, guide] = useState(p.demo && !q),
    [page, P] = useState(
      Math.max(0, Math.floor(s.rows.findIndex((a) => a.id === item) / 20)),
    );
  const tag = (r: Row) =>
    r.applicability === "Excluded"
      ? "Excluded"
      : r.current === null
        ? "Unassessed"
        : r.current < r.target
          ? "Below target"
          : "At target";
  const rows = s.rows.filter(
    (r) =>
      (!group || r.group === group) &&
      (!state || state === tag(r)) &&
      (!evidence || status(r.id) === evidence) &&
      (r.id + " " + r.title + " " + r.owner + " " + r.category)
        .toLowerCase()
        .includes(term.toLowerCase()),
  );
  const current = rows.find((r) => r.id === id) ?? rows[0],
    offset = page * 20 >= rows.length ? 0 : page * 20;
  const next = (rows.indexOf(current) + 1) % rows.length;
  const step = () => {
    pick(rows[next].id);
    P(Math.floor(next / 20));
  };
  const r = current;
  return (
    <>
      <Title
        title="Internal planning ratings"
        sub="Planning only. These ratings never determine assessment findings or compliance."
      >
        <button onClick={() => guide(!guided)}>
          {guided ? "Expert register" : "Guided mode"}
        </button>
        <a className="btn" href={classic("profile")}>
          Specialist editor
        </a>
      </Title>
      <Counts />
      <div className={"grid " + (guided ? "guided" : "wide")}>
        <section className="panel">
          <div className="filters">
            <Field
              name="Search references"
              value={term}
              set={(v) => {
                S(v);
                P(0);
                pick("");
              }}
              type="search"
            />
            <label>
              Domain
              <select
                value={group}
                onChange={(e) => {
                  G(e.target.value);
                  P(0);
                  pick("");
                }}
              >
                <option value="">All domains</option>
                {catalogue(f).groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </label>
            {!guided && (
              <>
                <Field
                  name="Status"
                  value={state}
                  set={(v) => {
                    F(v);
                    P(0);
                    pick("");
                  }}
                  options={[
                    "",
                    "Unassessed",
                    "Below target",
                    "At target",
                    "Excluded",
                  ]}
                />
                <Field
                  name="Evidence"
                  value={evidence}
                  set={(v) => {
                    E(v);
                    P(0);
                    pick("");
                  }}
                  options={["", ...new Set(s.rows.map((r) => status(r.id)))]}
                />
              </>
            )}
          </div>
          <h3>{rows.length} results</h3>
          {guided ? (
            <div className="scroll tall">
              {rows.slice(offset, offset + 20).map((a) => (
                <button
                  className="entry"
                  key={a.id}
                  aria-pressed={a === r}
                  onClick={() => pick(a.id)}
                >
                  <b>{a.id}</b> {a.title}
                </button>
              ))}
            </div>
          ) : (
            <div className="scroll tall">
              <table>
                <thead>
                  <tr>
                    {[
                      "Reference",
                      "Current",
                      "Target",
                      "Gap",
                      "Evidence",
                      "Owner",
                    ].map((t) => (
                      <th key={t}>{t}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(offset, offset + 20).map((a) => (
                    <tr key={a.id} className={r === a ? "selected" : ""}>
                      <td>
                        <button className="flat" onClick={() => pick(a.id)}>
                          {a.id}
                        </button>
                      </td>
                      <td>
                        {a.applicability === "Excluded"
                          ? "Excluded"
                          : (a.current ?? "—")}
                      </td>
                      <td>{a.target}</td>
                      <td>
                        {a.applicability === "Excluded" || a.current === null
                          ? "—"
                          : Math.max(0, a.target - a.current)}
                      </td>
                      <td>
                        <Chip value={status(a.id)} />
                      </td>
                      <td>{a.owner || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {rows.length > 20 && (
            <div className="line">
              <button
                disabled={!offset}
                onClick={() => {
                  P(offset / 20 - 1);
                  pick(rows[offset - 20].id);
                }}
              >
                Previous
              </button>
              {offset + 1}–{Math.min(rows.length, offset + 20)}
              <button
                disabled={offset + 20 >= rows.length}
                onClick={() => {
                  P(offset / 20 + 1);
                  pick(rows[offset + 20].id);
                }}
              >
                Next page
              </button>
            </div>
          )}
        </section>
        {r ? (
          <section className="panel" key={r.id}>
            <div className="line spread">
              <b>
                {r.id} · {r.category}
              </b>
              <Chip value={tag(r)} />
            </div>
            <h2>{r.title}</h2>
            <p>{r.explanation}</p>
            <details open={guided}>
              <summary>Testing prompts & source</summary>
              <p>{r.example}</p>
              <p>{catalogue(f).items.find((a) => a.id === r.id)?.evidence}</p>
              <External href={editions[f].sources[0][1]}>
                {editions[f].sources[0][0]}
              </External>
            </details>
            {(["current", "target"] as const).map((k) => (
              <fieldset key={k}>
                <legend>{k === "current" ? "Current rating" : "Target"}</legend>
                <div className="segments">
                  {scale.map((v, i) => (
                    <button
                      key={v}
                      title={v}
                      aria-label={k + " " + i + " " + v}
                      disabled={r.applicability === "Excluded"}
                      aria-pressed={r[k] === i}
                      onClick={() => assess(r.id, { [k]: i })}
                    >
                      {i}
                    </button>
                  ))}
                  {k === "current" && (
                    <button
                      aria-pressed={r.current === null}
                      onClick={() => assess(r.id, { current: null })}
                    >
                      Unknown
                    </button>
                  )}
                </div>
              </fieldset>
            ))}
            <small>{scale.map((v, i) => i + " " + v).join(" · ")}</small>
            <Field
              name="Rating rationale"
              type="area"
              max={3000}
              value={r.note}
              set={(note) => assess(r.id, { note })}
            />
            <div className="formgrid">
              <Field
                name="Owner"
                value={r.owner}
                set={(owner) => assess(r.id, { owner })}
              />
              <Field
                name="Next review"
                type="date"
                value={r.validUntil || ""}
                set={(validUntil) => assess(r.id, { validUntil })}
              />
            </div>
            <details open={r.applicability === "Excluded"}>
              <summary>Applicability & findings</summary>
              <Field
                name="Exclusion justification"
                type="area"
                max={3000}
                value={r.exclusion}
                set={(exclusion) =>
                  assess(r.id, {
                    exclusion,
                    ...(!exclusion.trim()
                      ? { applicability: "Applicable" }
                      : {}),
                  })
                }
              />
              <label>
                <input
                  type="checkbox"
                  disabled={!r.exclusion.trim()}
                  checked={r.applicability === "Excluded"}
                  onChange={(e) =>
                    assess(r.id, {
                      applicability: e.target.checked
                        ? "Excluded"
                        : "Applicable",
                    })
                  }
                />{" "}
                Exclude with justification
              </label>
              <Field
                name="Finding"
                value={r.finding}
                max={3000}
                type="area"
                set={(finding) => assess(r.id, { finding })}
              />
            </details>
            <div className="line spread">
              <a className="external" href={link("evidence", r.id)}>
                Evidence · {status(r.id)}
              </a>
              {rows.length > 1 && (
                <button className="primary" onClick={step}>
                  Save & next <ArrowRight />
                </button>
              )}
            </div>
          </section>
        ) : (
          <div className="note">
            No matches. Check domain, filters and scope.
          </div>
        )}
      </div>
    </>
  );
}
function Profiles() {
  const { p, link } = useDesk(),
    s = stats(p);
  return (
    <section className="panel">
      <div className="line spread">
        <h2>Current vs target profile</h2>
        <small>
          ■ Current　<span className="blue">■ Target</span>
        </small>
      </div>
      {s.profiles
        .filter((g) => g.total)
        .map((g) => {
          const rated = s.scored.filter((r) => r.group === g.id),
            target = rated.reduce((a, r) => a + r.target, 0) / rated.length;
          return (
            <a className="bars" key={g.id} href={link("assess", "", g.id)}>
              <b>
                {g.title}
                <small>
                  {g.assessed} / {g.total} rated
                </small>
              </b>
              <div>
                {rated.length
                  ? [g.current, target].map((v, i) => (
                      <div key={i}>
                        <i style={{ width: v * 22 + "%" }} />
                        {v.toFixed(1)}
                      </div>
                    ))
                  : "Unassessed"}
              </div>
            </a>
          );
        })}
      <p>
        Equal weights for rated, applicable items only. Both bars use the same
        records. X1 scale 0–4, independent of certification or official Tiers.
      </p>
    </section>
  );
}
export function Matrix() {
  const { p, link, pro, edit, q, desk } = useDesk(),
    [residual, R] = useState(!(desk==="risks" && q.startsWith("0-")));
  return (
    <section className="panel">
      <div className="line spread">
        <h2>Risk matrix</h2>
        <button onClick={() => R(!residual)}>
          {residual ? "Show inherent" : "Show residual"}
        </button>
      </div>
      <p>{residual ? "Residual" : "Inherent"} · Impact ↑ × Likelihood →</p>
      <div className="matrix">
        {[5, 4, 3, 2, 1].map((i) => (
          <div key={i}>
            <b>{i}</b>
            {[1, 2, 3, 4, 5].map((l) => {
              const n = p.risks.filter(
                (r) =>
                  isOpenRisk(r) &&
                  (residual ? r.residualLikelihood : r.likelihood) === l &&
                  (residual ? r.residualImpact : r.impact) === i,
              ).length;
              return (
                <a
                  key={l}
                  href={link("risks", "", [+residual, l, i].join("-"))}
                  aria-label={
                    l + " likelihood, " + i + " impact, " + n + " risks"
                  }
                  className={band(i * l)}
                >
                  {n || "·"}
                </a>
              );
            })}
          </div>
        ))}
        <div>
          <b />
          {[1, 2, 3, 4, 5].map((n) => (
            <b key={n}>{n}</b>
          ))}
        </div>
      </div>
      <label>
        Escalate from score {pro.threshold}
        <input
          type="range"
          min={5}
          max={25}
          value={pro.threshold}
          onChange={(e) => edit({ threshold: +e.target.value })}
        />
      </label>
      <small>
        Open risks per cell. Green 1–4 · Yellow 5–9 · Orange 10–16 · Red 17–25
      </small>
    </section>
  );
}
export function Dashboard() {
  const { desk, p, link, pro, status, classic } = useDesk(),
    s = stats(p),
    risks = p.risks
      .filter((r) => isOpenRisk(r))
      .sort((a, b) => residualScore(b) - residualScore(a)),
    gaps = [...s.gaps].sort(
      (a, b) => b.target - b.current! - (a.target - a.current!),
    );
  const due = s.applicable.filter(
    (r) =>
      (r.validUntil && r.validUntil <= today()) ||
      ["Conflict", "Expired", "Contradicted", "Review due"].includes(
        status(r.id),
      ),
  );
  const supported = s.applicable.filter((r) => status(r.id) === "Supported");
  const actions = [
    ...due.map((r) => [r.id, status(r.id), link("evidence", r.id)]),
    ...risks
      .filter((r) => r.reviewDate && r.reviewDate <= today())
      .map((r) => [r.id, r.reviewDate, link("risks", r.id)]),
    ...Object.entries(pro.records)
      .filter(([, r]) => r.review && r.review <= today())
      .map(([id, r]) => [
        p.tasks.find((t) => t.id === id)?.title || id,
        r.review,
        link("implement", id),
      ]),
  ];
  return (
    <>
      <Title
        title={
          desk === "monitor" ? "Risk & assurance" : "Maturity & gap analysis"
        }
        sub="Internal planning ratings only. Executive reporting uses separate findings."
      >
        <button onClick={() => window.print()}>Print report</button>
        <button
          className="primary"
          onClick={() =>
            save("management",management(p))
          }
        >
          <Download /> Executive report
        </button>
      </Title>
      <Counts />
      <div className="grid wide">
        <Profiles />
        {desk === "monitor" ? (
          <Matrix />
        ) : (
          <section className="panel">
            <h2>Priority gaps</h2>
            <div className="scroll tall">
              {gaps.map((r) => (
                <a className="entry" key={r.id} href={link("assess", r.id)}>
                  <b>
                    {r.id} · Gap {r.target - r.current!}
                  </b>
                  {r.title}
                </a>
              ))}
              {!gaps.length && <p>No recorded shortfalls.</p>}
            </div>
            <a className="external" href={link("plan")}>
              Open remediation roadmap →
            </a>
          </section>
        )}
      </div>
      <div className="grid two">
        <section className="panel">
          <h2>Escalated risks · ≥ {pro.threshold}</h2>
          {risks
            .filter((r) => residualScore(r) >= pro.threshold)
            .map((r) => (
              <a key={r.id} className="entry" href={link("risks", r.id)}>
                <b>
                  {r.id} · {residualScore(r)}
                </b>
                {r.threat}
              </a>
            ))}
          <a className="external" href={link("risks")}>
            Review {risks.length} open risks →
          </a>
        </section>
        <section className="panel">
          <h2>Maintenance & retests</h2>
          <p>
            {supported.length} of {s.applicable.length} applicable references
            have supported workpapers. {actions.length} reviews due.
          </p>
          {actions.map(([title, date, to], i) => (
            <a className="entry" key={i} href={to}>
              {title} · {date}
            </a>
          ))}
          <a className="external" href={link("evidence")}>
            Review evidence →
          </a>
          <a className="external" href={classic("executive")}>
            Detailed reporting tools →
          </a>
        </section>
      </div>
    </>
  );
}
export function Risks() {
  const { p, pro, update, q, item, link, classic } = useDesk(),
    [res, l, i] = q.split("-").map(Number),
    [error, E] = useState("");
  const [page,turn]=useState(0);
  const statusFilter = riskStatuses.find(status=>q==="status-"+status);
  const rows = statusFilter ? p.risks.filter(r=>r.status===statusFilter) : q
    ? p.risks.filter(
        (r) =>
          isOpenRisk(r) &&
          (res ? r.residualLikelihood : r.likelihood) === l &&
          (res ? r.residualImpact : r.impact) === i,
      )
    : p.risks;
  const [draft, D] = useState<RiskRecord>(
      rows.find((r) => r.id === item) ?? rows[0] ?? blankRisk(),
    ),
    [adding, A] = useState(!rows.length);
  const open=p.risks.filter(isOpenRisk).sort((a,b)=>residualScore(b)-residualScore(a));
  const fields = {
    asset: "Service / asset",
    threat: "Threat scenario",
    vulnerability: "Dependencies & vulnerability",
    businessImpact: "Impact, likelihood rationale & uncertainty",
    controls: "Control IDs (comma separated)",
    safeguard:"Existing safeguards",openedDate:"Assessment date",dueDate:"Treatment due",acceptance:"Acceptance rationale",
    treatment: "Treatment",
    owner: "Owner",
    reviewDate: "Review date",
    evidence: "Evidence reference",
    unit: "Business unit",
  };
  return (
    <>
      <Title title="Risk register" sub={frameworkMetadata[p.framework].risk}>
        <button onClick={()=>save("risk-register",{framework:p.framework,demo:p.demo,filter:q,risks:rows})}>Export {rows.length} risks</button>
        <button
          className="primary"
          onClick={() => {
            A(true);
            D(blankRisk());
            E("");
          }}
        >
          Add risk
        </button>
      </Title>
      <RiskSummary/>
      <Outlook/>
      <div className="grid two">
        <div>
          <section className="panel" aria-label="Risk status">
            <h2>Disposition · {p.risks.length} risks</h2>
            <p>The matrix includes open risks and treatments in progress. Select a status for its register entries. Each saved record requires both scores.</p>
            {p.risks.length>0 ? riskStatuses.map(status=>{
              const n=p.risks.filter(r=>r.status===status).length;
              return <a className="entry" key={status} aria-current={statusFilter===status?"true":undefined} href={link("risks","","status-"+status)+"#risk-results"}>
                {status} · {n} / {p.risks.length}
                <progress aria-label={status+" risks"} value={n} max={p.risks.length}/>
              </a>
            }): <p>Distribution unavailable until a risk is saved.</p>}
          </section>
          <Matrix />
          <section className="panel">
          <h2>Service dependencies</h2><div className="dep-chain">{[pro.service||"Service unknown",pro.assets||"Assets unknown",pro.dependencies||"Dependencies unknown"].map((v,i)=><span key={i}>{v}</span>)}</div>
          <h2>Exposure and tolerance</h2>
          <p>Scores are ordinal judgements. Use the slider above to set the escalation threshold.</p>
          <p>{open.filter(r=>residualScore(r)>=pro.threshold).length} / {open.length} open at or above tolerance. Accepted exposure remains subject to review.</p>
          {p.risks.filter(r=>r.status==="Accepted").map(r=><a className="entry" key={r.id} href={link("risks",r.id)}>Accepted · {r.asset} · {residualScore(r)}/25 · {r.owner} · {r.reviewDate||"Review unscheduled"}</a>)}
          <h2>Open exposure</h2><p>Inherent → residual · ordinal scores out of 25</p>
          {open.length?open.slice(0,5).map(r=><a key={r.id} className="entry" href={link("risks",r.id)}>{r.asset} · {r.threat}<progress aria-label={r.id+" residual"} value={residualScore(r)} max="25"/> {inherentScore(r)} → {residualScore(r)}</a>):<p>Exposure unknown. No open risks recorded.</p>}
          <p>{open.filter(r=>r.status==="In progress").length} treatments in progress · {p.risks.filter(r=>r.status==="Accepted").length} accepted · {p.risks.filter(r=>r.status==="Closed").length} closed</p>
          <h3>Exposure history</h3>
          <small>{p.demo ? "Illustrative case snapshots" : "Capture a snapshot in the Boardroom"} · Counts reflect the recorded scope and threshold on each date.</small>
          {!p.findings?.history.some(h=>h.exposure) && <p>No exposure snapshots recorded.</p>}
          {p.findings?.history.map(({at,exposure:e,baseline},index)=>e && (
            <div className="entry" key={index}>
              <strong>{at.slice(0,10)} · Scope revision {baseline ?? "unknown"}</strong>
              <p>{e.open} open · {e.escalated} at or above {e.threshold} · {e.accepted} accepted · {e.closed} closed</p>
            </div>
          ))}
        </section>
          <section className="panel">
            <h2 id="risk-results" tabIndex={-1}>
              {statusFilter && statusFilter+" · "}{rows.length} risks{" "}
              {q && (
                <a className="external" href={link("risks")}>
                  {statusFilter?"Clear status filter":"Clear cell filter"}
                </a>
              )}
            </h2>
            {rows.length>12&&<nav className="line"><button disabled={page===0} onClick={()=>turn(page-1)}>Previous</button><span>{page+1} / {Math.ceil(rows.length/12)}</span><button disabled={(page+1)*12>=rows.length} onClick={()=>turn(page+1)}>Next</button></nav>}
            {rows.slice(page*12,page*12+12).map((r) => (
              <button
                key={r.id}
                className="entry"
                aria-pressed={!adding && draft.id === r.id}
                onClick={() => {
                  D(r);
                  A(false);
                  E("");
                }}
              >
                <b>
                  {r.id} · {inherentScore(r)} → {residualScore(r)}
                </b>
                {r.threat}
              </button>
            ))}
          </section>
        </div>
        <section className="panel">
          <h2>{adding ? "New risk" : draft.id}</h2>
          <p>{riskMethod}</p>
          {!adding && <details><summary>Risk history · {(p.riskHistory||[]).filter(h=>h.previous.id===draft.id).length} prior records</summary>
          {(p.riskHistory||[]).filter(h=>h.previous.id===draft.id).slice().reverse().map(({at,previous:r},i)=><p key={i}>{at.slice(0,10)} · {r.status} · {r.owner} · {r.threat} · {inherentScore(r)} → {residualScore(r)} · {r.treatment} · {r.evidence}</p>)}</details>}
          <div className="formgrid">
            {adding && (
              <Field
                name="Risk ID"
                value={draft.id}
                set={(id) => D({ ...draft, id })}
              />
            )}
            {Object.entries(fields).map(([k, v]) => (
              <Field
                key={k}
                name={v}
                value={String(draft[k as keyof RiskRecord]??"")}
                max={3000}
                set={(s) => D({ ...draft, [k]: s })}
                type={
                  k.endsWith("Date")
                    ? "date"
                    : ["businessImpact", "threat"].includes(k)
                      ? "area"
                      : "text"
                }
              />
            ))}
            {(
              [
                "likelihood",
                "impact",
                "residualLikelihood",
                "residualImpact",
              ] as const
            ).map((k, i) => (
              <Field
                name={
                  [
                    "Likelihood",
                    "Impact",
                    "Residual likelihood",
                    "Residual impact",
                  ][i]
                }
                key={k}
                value={String(draft[k])}
                options={["1", "2", "3", "4", "5"]}
                set={(v) => D({ ...draft, [k]: +v })}
              />
            ))}
            <Field
              name="Status"
              value={draft.status || "Open"}
              options={riskStatuses}
              set={(status) => D({ ...draft, status })}
            />
          </div>
          <p role="status">{error}</p>
          <button
            className="primary"
            onClick={() => {
              if(p.caseDate)return E("Open Try demo to change this risk.")
              const { record, errors } = validateRisk(
                { ...draft },
                new Set(
                  p.risks
                    .filter((r) => adding || r.id !== draft.id)
                    .map((r) => r.id.toLowerCase()),
                ),
              );
              if (errors.length) return E(errors.join(" · "));
              if(record.status==="Accepted"&&(!record.acceptance||!record.owner||!record.reviewDate))return E("Record an owner, review date and rationale before acceptance.");
              if(record.dueDate && record.openedDate>record.dueDate)return E("Treatment cannot precede assessment.");
              if(record.status==="Closed"&&(!record.owner||!record.evidence||!record.treatment||!record.reviewDate))return E("Record the treatment, accountable owner, review date and validation evidence before closure. Closure is self-reported.")
              if(record.status==="Closed"){
                const controls=record.controls.split(/[,;]/).map(id=>id.trim()).filter(Boolean)
                const verified=intelligence(p).actions.filter(x=>!x.open&&x.v.progress==="Closed"&&x.support==="Recorded evidence support")
                if(!controls.length||!controls.every(id=>verified.some(x=>x.id===id))||!verified.some(x=>controls.includes(x.id)&&x.v.closure===record.evidence))return E("Link each affected reference to a reviewed corrective action with a passing retest. Enter its closure evidence ID.")
              }
              const previous=p.risks.find(r=>r.id===record.id)
              update({
                ...(previous&&!adding&&JSON.stringify(previous)!==JSON.stringify(record)?{riskHistory:[...(p.riskHistory||[]),{at:new Date().toISOString(),previous}]}:{}),
                risks: adding
                  ? [...p.risks, record]
                  : p.risks.map((r) => (r.id === draft.id ? record : r)),
              });
              A(false);
              D(record);
              turn(0);E("Risk saved");
            }}
          >
            Save risk
          </button>
        </section>
      </div>
    </>
  );
}
