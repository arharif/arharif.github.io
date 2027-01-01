import {Finance} from "./Finance";
import {referenceDay} from "./referenceDay.ts";
import {Perspective} from "./Perspective";
import {isOpenRisk} from "../workspace/risk.ts";
import { DecisionLog } from "./DecisionLog";
import { decisions, fraction } from "./advisory";
import { Intelligence } from "./ExecutiveDashboard";
import { intelligence } from "./intelligence";
import { allocation } from "./investment";
import { useState } from "react";
import { resources } from "../console/project";

import { residualScore } from "../workspace/risk";
import { today } from "../studio/model";
import { save, Title, useDesk, Field } from "./shared";
import "./academy.css";
const challenges = [
  [
    "Select an initiative",
    "Address the highest supported exposure",
    "Select the easiest gap",
    "Compare service impact and residual risk before counting closed items.",
  ],
  [
    "Allocate 100 fictional units",
    "60 continuity and 40 assurance",
    "90 continuity and 30 assurance",
    "Exceeding the cap requires a revised proposal. Assurance capacity still has to be funded.",
  ],
  [
    "Approve a treatment",
    "Require named risk authority and expiry",
    "Accept indefinitely on a project lead’s word",
    "A time-bound decision identifies who may accept risk and when to revisit it.",
  ],
  [
    "Supplier service has failed",
    "Invoke a tested fallback and escalate",
    "Wait for the supplier’s next report",
    "Continuity depends on an exercised alternate route and timely escalation.",
  ],
  [
    "Defend an uncertain rating",
    "Report the evidence gap separately",
    "Treat every rating as independently tested",
    "Implementation and tested evidence have different denominators.",
  ],
];
export default function Board() {
  const { p, f, pro, link, update } = useDesk();
  const g = p.governance ?? {
    industry: "",
    objective: "",
    rubric: "",
    decisions: [],
    snapshots: [],
  };
  const risks = p.risks
    .filter((r) => isOpenRisk(r))
    .sort((a, b) => residualScore(b) - residualScore(a));
  const report = intelligence(p);

  const [assuranceOpen,showAssurance]=useState(false);
  const [domain,select]=useState("");
  const [i, pick] = useState(0),
    [owner, O] = useState(pro.owner),
    [reason, R] = useState(""),
    [option, H] = useState(""),
    [risk, K] = useState(""),
    [message, M] = useState("");
  const tasks = p.tasks.map((t) => ({
      ...t,
      rate: resources.find((x) => x.id === t.resourceId)?.rate ?? 0,
    })),
    cost = tasks.reduce((n, t) => n + t.effort * t.rate, 0);
  const lead = report.actions.find((r) => r.open);
  const escalation = risks.filter((r) => residualScore(r) >= pro.threshold);
  const t = report.metrics;
  const capacity = p.engagement ? p.engagement.tasks.reduce((n,t)=>n+t.actual,0)+" / "+p.engagement.tasks.reduce((n,t)=>n+t.estimate,0)+" engagement hours" :
    tasks.length && tasks.every((t) => t.rate > 0)
      ? cost.toLocaleString("en-GB") + " modelled units · effort × role rates"
      : "Resource estimate unavailable";
  const reviewDate = risks
    .map((r) => r.reviewDate)
    .filter(Boolean)
    .sort()[0];
  const priorities = [
    decisions[f][0],
    risks.length
      ? escalation.length +
        " / " +
        risks.length +
        " open risks at or above " +
        pro.threshold +
        "/25 · " +
        [risks[0].asset,risks[0].threat,risks[0].owner||"Owner missing"].join(" · ")
      : "Exposure unknown · no open risks recorded",
    lead
      ? [
          lead.id,
          lead.v.owner || "Assign an owner",
          lead.v.due || "Set a due date",
        ].join(" · ")
      : report.recommendation,
    capacity,
    reviewDate
      ? (reviewDate < (referenceDay(p))
          ? "Review overdue since "
          : "Next risk review · ") + reviewDate
      : "Review unscheduled",
  ];
  const money=p.programmeFinance
  const currency=(n:number)=>money?.currency+" "+n.toLocaleString("en-GB",{maximumFractionDigits:2})
  const assets=(p.assets??[]).filter(a=>a.scope==="In scope")
  const dependencies=assets.filter(a=>a.dependency.trim())
  const aiFramework=f==="nist-ai-rmf"||f==="eu-ai-act"
  const ai=(s:string)=>/\b(ai|agentic|llm|machine learning|model evaluation|autonomous agents?)\b/i.test(s)
  const aiRows=report.rows.filter(r=>!["Not Applicable","Excluded"].includes(r.state)&&(aiFramework||ai(r.title+" "+(r.v.test||""))))
  const evaluated=aiRows.filter(r=>r.tested)
  const aiRisks=risks.filter(r=>aiFramework||ai(r.asset+" "+r.threat))
  const views=[
    {role:"CEO",measure:report.actions.length?report.open+" open actions":"No actions recorded",detail:t.unknown+" unresolved scope decisions · "+decisions[f][0],desk:"roadmap",value:report.open,total:report.actions.length},
    {role:"CISO",measure:risks.length?escalation.length+" of "+risks.length+" escalated":"No open risks recorded",detail:report.supported+" of "+t.assessed+" assessed with evidence support · threshold "+pro.threshold+"/25",desk:"risks",value:escalation.length,total:risks.length},
    {role:"CFO",measure:money?currency(money.forecast)+" forecast":"Forecast unavailable",detail:money?currency(money.spent)+" spent · "+currency(money.committed)+" committed · "+currency(money.approved)+" approved":"Set the programme budget in Roadmap.",desk:"roadmap",value:money?.forecast??0,total:money?Math.max(money.approved,money.forecast):0},
    {role:"CTO",measure:assets.length?dependencies.length+" of "+assets.length+" mapped":"No confirmed assets",detail:"Assets with a recorded dependency · "+assets.filter(a=>a.criticality==="High").length+" high criticality. Review resilience evidence.",desk:"scope",value:dependencies.length,total:assets.length},
    {role:"Chief AI Officer",measure:aiRows.length?evaluated.length+" of "+aiRows.length+" tested":"No AI tests identified",detail:aiRows.length||aiRisks.length?aiRisks.length+" open AI-related risks. Review model evaluations and agent oversight. "+(aiFramework?"AI framework scope.":"Based on explicit AI terms only."):"AI governance scope has not been established.",desk:aiRows.length?"assess":"scope",value:evaluated.length,total:aiRows.length}
  ]
  const trace = {
    openActions: report.actions.filter(a=>a.open).map(a=>a.id),
    escalatedRisks: escalation.map(r=>r.id),
    dependencyAssets: dependencies.map(a=>a.id),
    testedAI: evaluated.map(r=>r.id),
  };
  const data = {
    views,
    priorities,
    name: p.name,
    framework: report.heading,
    report,
    register:p.risks,finance:p.programmeFinance,
    engagement:p.engagement,assets:p.assets,risks, accepted:p.risks.filter(r=>r.status==="Accepted"),
    governance: g,
    tasks,
  };
  async function output(type: "xlsx" | "pptx") {
    try {
      M("Preparing local export…");
      await (await import("./boardExports"))[type](data);
      M("Export prepared. Check your downloads.");
    } catch {
      M("Could not create the file. Keep a JSON backup and retry.");
    }
  }
  const q = challenges[i];
  const urgent = risks.some((x) => residualScore(x) >= pro.threshold);
  const [continuity, setContinuity] = useState(urgent ? 60 : 40);
  const [assurance, setAssurance] = useState(urgent ? 40 : 60);
  const plan = allocation(continuity, assurance, urgent);
  const consequences = [
    [
      "Prioritise the highest supported exposure. Verify the residual score after treatment.",
      "The easiest gap closes first. The largest supported exposure remains in the queue.",
    ],
    [plan.outcome, allocation(90, 30, urgent).outcome],
    [
      "The exception has a review point. Escalate it if the treatment misses its deadline.",
      "No authorised end date exists. Return the exception to the accountable risk owner.",
    ],
    [
      "The tested fallback gives the service owner a recovery route. Check transaction integrity before returning.",
      "The outage continues while the team waits. The service owner must now decide when to invoke recovery.",
    ],
    [
      "The board can distinguish the observed rating from the unverified portion.",
      "The brief overstates confidence. Withdraw the claim and reconcile evidence before resubmission.",
    ],
  ];
  const choices =
    i === 1 ? [plan.label, "Submit the 90 / 30 proposal"] : q.slice(1, 3);
  const position = choices.indexOf(option);
  const points = position !== 0 ? 0 : i === 1 ? plan.score : 100;
  const impact = position < 0 ? "" : consequences[i][position];

  const [band, selectBand] = useState<number | null>(null);
  const matrix = [5, 4, 3, 2, 1].map((impact) =>
    [1, 2, 3, 4, 5].map((likelihood) =>
      risks.filter(
        (r) =>
          r.residualImpact === impact && r.residualLikelihood === likelihood,
      ),
    ),
  );
  return (
    <div className="academy board">
      <Title
        title="Executive Intelligence"
        sub={report.heading + " · " + report.m.title}
      >
        <button className="btn" onClick={()=>window.print()}>Print brief</button>
        <button className="btn" onClick={() => output("xlsx")}>
          Excel workpapers
        </button>
        <button className="btn" onClick={() => output("pptx")}>
          PowerPoint brief
        </button>
      </Title>
      <section aria-label="Executive perspectives" className="council">
        {views.map(({role,measure,detail,desk,value,total},index)=>
          <a key={role} href={link(desk)}>
            <small>{role}</small><strong>{measure}</strong>
            {index===1 && risks.length>0 ? <div className="board-cells" role="img" aria-label={"Residual exposure by impact and likelihood. "+risks.length+" open. See matrix below."}>
              {matrix.flat().map((cell,i)=><i key={i} style={{opacity:cell.length ? .32+.68*cell.length/Math.max(...matrix.flat().map(c=>c.length)) : .08}}/>)}
            </div> : index===2 && money ? <div className="board-funds">
              {([["Approved",money.approved],["Spent",money.spent],["Forecast",money.forecast]] as const).map(([label,v])=>
                <div key={label}>{label}<progress aria-label={label+" "+currency(v)} max={Math.max(1,money.approved,money.forecast)} value={v}/></div>)}
            </div> : total>0 && <progress aria-label={role+" · "+measure} max={total} value={value}/>}
            <span>{detail}</span>
          </a>)}
      </section>
      <div className="line spread"><p>{p.demo?"Fictional scenario":"Workspace"} · {referenceDay(p)} · All five views use the complete workspace. Filters below apply within their panels.</p>
       <button onClick={()=>save("boardroom",{framework:f,asOf:referenceDay(p),fictional:p.demo,views,priorities,trace,residualMatrix:matrix.map(row=>row.map(cell=>cell.length)),finance:p.programmeFinance})}>Export five perspectives</button>
      </div>
      <section className="brief-priorities" aria-label="Decision required">
        <div>
          <small>
            {p.name} · {p.demo ? "Fictional scenario" : "Internal review"}
          </small>
          <h2>{priorities[0]}</h2>
          <p>
            {p.demo
              ? decisions[f][1]
              : report.l.scope.boundary || "Define the business boundary."}
          </p>
          <a href={link("risks")}>{priorities[1]} · {data.accepted.length} accepted exposures</a>
        </div>
        <div>
          <strong>
            {t.unknown
              ? "Confirm scope before relying on results"
              : t.assessed < t.applicable
                ? "Complete outstanding testing"
                : t.applicable
                  ? "Review residual exposure"
                  : "No applicable population established"}
          </strong>
          <p>
            Unresolved scope {fraction(t.unknown, t.total)} · Tested among
            applicable {fraction(t.assessed, t.applicable)} · Tested across
            index {fraction(t.assessed, report.indexed)}
          </p>
          <a href={lead ? link("assess", lead.id) : link("scope")}>
            {priorities[2]}
          </a>
          <p>
            {capacity} · {priorities[4]}
          </p>
        </div>
      </section>
      <section className="panel">
        <h2>Decisions for management</h2>
        <p>{report.m.correction} · {report.open} open actions. Showing up to three by priority.</p>
        <div className="brief-actions">{report.actions.filter(a=>a.open).slice(0,3).map(a=>
          <a key={a.id} href={link("assess",a.id)}>
            <small>{a.id} · {a.v.priority||"Set priority"}</small>
            <b>{a.v.initiative || a.v.action || a.title}</b>
            <span>{a.v.owner||"Assign owner"} · {a.v.due||"Set review date"}</span>
            <span>{a.v.investment ? "Proposed investment · "+a.v.investment+" entered units":"Investment unspecified"}</span>
          </a>)}</div>
      </section>
      <Finance/>
      <details className="board-assurance" onToggle={e=>showAssurance(e.currentTarget.open)}><summary>Assurance by domain · tests and exceptions</summary>
        {assuranceOpen && <>
        <Perspective data={report} domain={domain} select={select}/>
        <section className="panel">
          <h2>Test exceptions and evidence gaps</h2>
          <p>{domain || "All domains"} · select a reference to examine its working papers. Dashboard filters below are separate.</p>
          <div className="register-scroll" tabIndex={0} role="region" aria-label="Test exceptions and evidence gaps">
            <table><thead><tr>{["Reference","Finding","Support","Response"].map(x=><th key={x} scope="col">{x}</th>)}</tr></thead>
            <tbody>{report.rows.filter(r=>(!domain||r.group===domain)&&!["Excluded","Not Applicable"].includes(r.state)&&(r.gap||!r.tested||r.support!=="Recorded evidence support")).map(r=>
              <tr key={r.id}><th scope="row"><a className="external" href={link("assess",r.id)}>{r.id}</a></th><td>{r.state}</td><td>{r.support}</td><td>{r.v.action||"Investigate"}</td></tr>)}</tbody></table>
          </div>
        </section>
        </>}
      </details>
      <Intelligence data={report} />
      <div className="grid wide">
        <section className="panel">
          <h2>Priority risks</h2>
          <p>Residual likelihood × impact · escalate at {pro.threshold}/25</p>
          {risks.length ? (
            <div className="risk-map">
              <table>
                <caption>
                  Open risks by residual impact ↓ and likelihood →
                </caption>
                <thead>
                  <tr>
                    <th scope="col">I / L</th>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <th scope="col" key={n}>
                        {n}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {matrix.map((row, y) => (
                    <tr key={y}>
                      <th scope="row">{5 - y}</th>
                      {row.map((cell, x) => {
                        const n = y * 5 + x;
                        return (
                          <td key={x}>
                            {cell.length ? (
                              <button
                                className="btn"
                                data-high={(5 - y) * (x + 1) >= pro.threshold}
                                aria-pressed={band === n}
                                aria-label={
                                  "Impact " +
                                  (5 - y) +
                                  ", likelihood " +
                                  (x + 1) +
                                  ", " +
                                  cell.length +
                                  " open risks"
                                }
                                onClick={() =>
                                  selectBand(band === n ? null : n)
                                }
                              >
                                {cell.length}
                              </button>
                            ) : (
                              "–"
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              <small>
                {risks.filter((r) => residualScore(r) >= pro.threshold).length}{" "}
                at or above tolerance. Select a count to inspect the underlying
                risks.
              </small>
              {band !== null && (
                <div role="status">
                  {matrix[Math.floor(band / 5)][band % 5].map((x) => (
                    <p key={x.id}>
                      {x.id} · {x.threat} · {x.owner} ·{" "}
                      {x.reviewDate || "Review date missing"}
                    </p>
                  ))}
                  <button className="btn" onClick={() => selectBand(null)}>
                    Clear selection
                  </button>
                </div>
              )}
            </div>
          ) : (
            <p>
              No open risks recorded. Check completeness before relying on this
              result.
            </p>
          )}
          {risks.slice(0, 5).map((r) => (
            <details key={r.id}>
              <summary>
                {residualScore(r)}/25 · {r.threat}
              </summary>
              <p>
                {r.businessImpact} · {r.treatment} · {r.owner} · {r.reviewDate}
              </p>
              <p>
                {r.controls} · {r.evidence}
              </p>
              <a
                className="external"
                href={link("evidence", r.controls.split(";")[0])}
              >
                Inspect evidence
              </a>
            </details>
          ))}
          <a className="external" href={link("risks")}>
            Manage risks & findings
          </a>
          {p.engagement&&<><h3>Engagement effort</h3><a className="external" href={link("plan")}>{capacity}</a></>}
          {!p.caseDate&&<><h3>Investment scenario</h3>
          <p>
            {tasks.length?cost.toLocaleString()+" modelled units":"No implementation estimate"} · {pro.settings.budget.toLocaleString()} assumed cap.{" "}
            {!tasks.length
              ? "Add work packages to estimate costs."
              : cost > pro.settings.budget
                ? "Reprioritise over-budget actions."
                : "Within the modelled cap."}
          </p>
          {tasks.slice(0, 5).map((t) => (
            <p key={t.id}>
              {t.title} · {t.owner} · {t.deadline || "No deadline"} · {t.status}{" "}
              · {t.effort}h × {t.rate}
            </p>
          ))}
          <a className="external" href={link("delivery")}>
            Compare plans
          </a></>}
        </section>
        {p.caseDate?<section className="panel"><h2>Engagement terms</h2><p>{p.engagement?.objective}</p><p>{p.engagement?.constraints}</p><p>Lead · {p.engagement?.lead} · Sponsor · {p.engagement?.sponsor}</p></section>:<section className="panel">
          <h2>Engagement terms</h2>
          {(["industry", "objective", "rubric"] as const).map((k) => (
            <Field
              key={k}
              name={
                {
                  industry: "Industry",
                  objective: "Scope objective",
                  rubric: "Rating guidance for the 0–4 scale",
                }[k]
              }
              value={g[k]}
              set={(v) => update({ governance: { ...g, [k]: v } })}
            />
          ))}
          <h3>Legacy planning snapshots</h3>
          {g.snapshots.map((v, j) => (
            <p key={j}>
              {v.date} · {v.rated}/{v.total} rated · {v.mean ?? "Unrated"} ·{" "}
              {v.supported} supported
            </p>
          ))}
        </section>}
      </div>
      <DecisionLog report={report} />
      {!p.caseDate&&<section className="panel">
        <h2>Management decisions</h2>
        <p>
          Simulated governance challenge. Record the decision maker and
          rationale for the selected risk.
        </p>
        <Field
          name="Challenge"
          options={challenges.map((x) => x[0])}
          value={q[0]}
          set={(v) => {
            pick(challenges.findIndex((x) => x[0] === v));
            H("");
            M("");
          }}
        />
        <Field
          name="Linked risk"
          options={["", ...risks.map((x) => x.id)]}
          value={risk}
          set={K}
        />
        <Field name="Decision owner" value={owner} set={O} />
        {i === 1 && (
          <fieldset className="allocation">
            <legend>Investment rehearsal · 100 fictional units</legend>
            <p>
              {urgent
                ? "A risk exceeds or meets tolerance. Prioritise continuity."
                : "No risk currently meets tolerance. Prioritise evidence review."}{" "}
              The rehearsal needs {plan.minimum} units and the retest needs{" "}
              {100 - plan.minimum}. Each funded unit up to each need earns one
              point. Exceeding the cap voids the proposal.
            </p>
            <label>
              Continuity · {continuity}
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={continuity}
                onChange={(e) => {
                  setContinuity(+e.target.value);
                  H("");
                  M("");
                }}
              />
            </label>
            <label>
              Assurance · {assurance}
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={assurance}
                onChange={(e) => {
                  setAssurance(+e.target.value);
                  H("");
                  M("");
                }}
              />
            </label>
            <p aria-live="polite">
              {plan.remaining < 0
                ? -plan.remaining + " over budget"
                : plan.remaining + " units unallocated"}{" "}
              · {plan.outcome}
            </p>
          </fieldset>
        )}
        <div className="line">
          {choices.map((v) => (
            <button
              key={v}
              className={"btn " + (option === v ? "primary" : "")}
              aria-pressed={option === v}
              onClick={() => {
                H(v);
                M("");
              }}
            >
              {v}
            </button>
          ))}
        </div>
        {option && <p aria-live="polite">{impact}</p>}
        <Field
          name="Decision rationale and review conditions"
          type="area"
          value={reason}
          set={R}
          max={2000}
        />
        <button
          className="btn primary"
          disabled={
            !option ||
            !owner.trim() ||
            reason.trim().length < 12 ||
            g.decisions.length >= 250
          }
          onClick={() => {
            const score = points;
            update({
              governance: {
                ...g,
                decisions: [
                  ...g.decisions,
                  {
                    challenge: q[0],
                    option,
                    owner,
                    reason,
                    date: today(),
                    score,
                    risk,
                  },
                ],
              },
            });
            M(score + "/100 · " + impact + " " + q[3]);
            R("");
            H("");
          }}
        >
          Record decision
        </button>
        {g.decisions.map((v, j) => (
          <details key={j}>
            <summary>
              {v.date} · {v.challenge} · {v.score}/100
            </summary>
            {v.risk} {v.option} · {v.owner} · {v.reason}
          </details>
        ))}
      </section>}
      <p role="status">{message}</p>
    </div>
  );
}
