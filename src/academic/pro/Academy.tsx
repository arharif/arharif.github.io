import { oralCases } from "./oralCases";
import { workpapers } from "./workpapers";
import { useState, useEffect } from "react";
import { frameworkIds, editions, names } from "../console/editions";
import { catalogue } from "../console/catalogue";
import { Title, useDesk, save } from "./shared";
import { useCheckpoint } from "@/astra/local";
import { z } from "../studio/schema";
import "./academy.css";
export const sectors = [
  [
    "Banking & Payments",
    "Harbour Payments",
    "Payment authorisation",
    "Clearing partner",
    "Settlement director",
    "The settlement window closes in 40 minutes. A second gateway processed only the rehearsal batch.",
    "Reconcile the canary batch before routing more payments",
    "Divert the full queue before checking duplicates",
  ],
  [
    "Oil & Gas",
    "Meridian Energy",
    "Plant telemetry",
    "Maintenance broker",
    "Plant owner",
    "A sensor feed is stale. Maintenance access ends at the next shift and cannot override the local safety process.",
    "Confirm readings locally and constrain the vendor window",
    "Trust the last green signal until the next shift",
  ],
  [
    "Telecom",
    "Atlas Connect",
    "Subscriber activation",
    "Identity service",
    "Network director",
    "A supplier outage has stalled 600 activations. The recovery queue contains subscriber identifiers.",
    "Reconcile pseudonymous queue references with the supplier",
    "Send complete subscriber files to speed up fault isolation",
  ],
  [
    "Manufacturing & OT",
    "ForgeWorks",
    "Line scheduling",
    "Cell controller",
    "Site reliability lead",
    "A firmware change falls outside the production stop. No failover trial covered the legacy cell.",
    "Schedule a supervised trial with a rollback condition",
    "Apply the change across cells using the lab result",
  ],
  [
    "Government",
    "Civic Services Agency",
    "Benefits portal",
    "Eligibility register",
    "Service director",
    "The portal opens tomorrow. An assisted-access channel was absent from the rehearsal.",
    "Test the assisted route and retain manual review",
    "Open digital processing as the only channel",
  ],
  [
    "Cloud & SaaS",
    "Juniper Ledger",
    "Tenant reconciliation",
    "Cloud identity",
    "Platform lead",
    "A release changed tenant roles. Logs for a second region are incomplete.",
    "Verify tenant separation in both regions before widening access",
    "Use the primary region as proof for both",
  ],
];
const dossiers = [
  [
    "Six functions organise outcomes. A Profile records selected outcomes in context. Tiers describe the rigour of governance and risk management.",
    "Compare Current and Target Profiles",
    "A recovery exercise succeeded but excluded a supplier. The target covers the whole service.",
    "Record a partial outcome and a supplier exercise",
    "Infer an organisation-wide Tier from the mean",
    "Current and Target Profile",
  ],
  [
    "An ISMS defines its boundaries and manages risks through treatment, review and improvement. Control choices need justification.",
    "Review the Statement of Applicability",
    "A risk treatment refers to access reviews but the applicability record omits the outsourced team.",
    "Reconcile scope, risk treatment and control rationale",
    "Assume an external supplier is automatically excluded",
    "ISMS scope and applicability decision",
  ],
  [
    "Trace account data and systems that can affect its security. A network label cannot establish isolation.",
    "Map the payment boundary",
    "A support path reaches the payment segment. The last segmentation test pre-dates that path.",
    "Include the path pending a new segmentation test",
    "Rely on the network diagram alone",
    "Card data flow and scope worksheet",
  ],
  [
    "Select a relevant baseline and document tailoring. Separate design intent from assessment results.",
    "Tailor a cloud baseline",
    "An inherited control is listed without evidence of what the provider operates.",
    "Assign shared responsibilities and request provider evidence",
    "Mark all inherited controls satisfied",
    "Tailoring and assessment plan",
  ],
  [
    "Start with a critical service and trace its ICT dependencies, contracts, incident facts and resilience tests.",
    "Challenge supplier resilience",
    "A recovery drill excluded the subcontractor that hosts the backup. Incident classification remains open.",
    "Test the dependent restore and escalate classification",
    "Treat the supplier contract as a successful test",
    "ICT dependency and resilience register",
  ],
  [
    "Document purpose, roles, necessity, rights and retention for each processing activity. Screen for high risk before use.",
    "Screen a processing change for a DPIA",
    "The proposed analytics copy retains identifiers indefinitely and has no recorded purpose review.",
    "Minimise the copy and document the DPIA screening",
    "Treat encryption as a lawful purpose",
    "Data inventory and DPIA worksheet",
  ],
  [
    "Determine intended purpose, operator role and location. Check relevant exceptions and application dates against the current law.",
    "Classify a recruitment workflow",
    "A ranking system influences interview selection. The supplier calls it administrative. Human review is undocumented.",
    "Review the actual influence, role and legal timing before use",
    "Adopt the marketing classification unchanged",
    "Classification and obligations register",
  ],
  [
    "Govern assigns responsibility. Map sets context, Measure tests risks and Manage chooses and monitors responses.",
    "Evaluate a fraud triage model",
    "Overall recall is high but the new-customer cohort has no validation results.",
    "Test cohort errors and define a human review route",
    "Extrapolate safety from overall recall",
    "AI evaluation and residual risk register",
  ],
  [
    "Business impact analysis identifies time-dependent impacts. Recovery targets must be tested with the dependencies needed to resume.",
    "Compare recovery objectives and results",
    "The service restarted in 35 minutes against a 45-minute objective. Reconciliation ended at minute 62.",
    "Record a 17-minute gap if reconciliation defines recovery",
    "Report a ten-minute margin from restart alone",
    "BIA and recovery exercise report",
  ],
  [
    "Trace a business assertion to its application and the access, change and operations controls supporting reliance.",
    "Test a change sample",
    "Two of twelve release records lack approval. Emergency releases were missing from the population.",
    "Reconcile the population and investigate exceptions",
    "Project a precise failure rate from this incomplete sample",
    "Sample trace and exception workpaper",
  ],
  [
    "Define system boundaries, commitments and relevant trust services criteria. Readiness work cannot issue an assurance opinion.",
    "Evaluate period coverage",
    "The evidence covers the final month of a six-month service commitment.",
    "Obtain evidence for the remaining period and assess exceptions",
    "Issue a clean opinion from the last month",
    "Readiness evidence matrix",
  ],
];
const roles = [
  [
    "Foundation",
    "15–25",
    "Identify the service boundary",
    "Trace one dependency before interpreting the control.",
    "What establishes scope?",
    "The actual service and its dependencies",
    "The policy title",
  ],
  [
    "Practitioner",
    "25–45",
    "Rate an outcome",
    "Trace the expected result to an operational record. Retain unknowns until tested.",
    "What supports an operating rating?",
    "A dated test of the scoped service",
    "An unsigned design proposal",
  ],
  [
    "Consultant & Auditor",
    "35–60",
    "Challenge the sample",
    "Reconcile the population, inspect exclusions and distinguish design from operation.",
    "How should a missing population be reported?",
    "Document a limitation and expand testing",
    "Extrapolate from the clean records",
  ],
  [
    "CISO & Executive",
    "30–45",
    "Defend an investment",
    "Compare the exposure with appetite. Assign a decision owner, funding and review trigger.",
    "Which decision can be monitored?",
    "A conditional treatment with an owner and review date",
    "A permanent exception with no trigger",
  ],
];
const pathState = z.strictObject({
  version: z.literal(1),
  exam: z.literal(2).optional(),
  sector: z.number().int().min(0).max(5),
  count: z
    .string()
    .regex(/^\d{0,4}$/)
    .default(""),
  control: z.string().max(200),
  record: z.string().max(1500),
  evidence: z.number().int().min(0).max(2),
  answers: z.array(z.number().int().min(-1).max(1)).length(3),
  tries: z.number().int().nonnegative(),
});
function Brief({ shots }: { shots: string[] }) {
  const [n, set] = useState(-1);
  useEffect(() => {
    if (n < 0) return;
    const t = setTimeout(() => set(n === 3 ? -1 : n + 1), 15000);
    return () => clearTimeout(t);
  }, [n]);
  return n < 0 ? (
    <button className="btn" onClick={() => set(0)}>
      Watch case briefing · 60 s
    </button>
  ) : (
    <section className="brief">
      <small>Scene {n + 1} / 4</small>
      <h2 aria-live="polite">{shots[n]}</h2>
      <button className="btn" onClick={() => set(n === 3 ? -1 : n + 1)}>
        Next scene
      </button>{" "}
      <button className="btn" onClick={() => set(-1)}>
        Skip briefing
      </button>
    </section>
  );
}
export default function Academy() {
  const { f, link, item } = useDesk(),
    r = Math.max(
      0,
      roles.findIndex((_, i) => String(i) === item),
    ),
    k = frameworkIds.indexOf(f);
  const e = editions[f],
    d = dossiers[k],
    role = roles[r],
    items = catalogue(f).items.filter((x) => !x.withdrawn);
  const fresh = {
    version: 1 as const,
    exam: 2 as const,
    sector: 0,
    control: "",
    count: "",
    record: "",
    evidence: 0,
    answers: [-1, -1, -1],
    tries: 0,
  };
  const [a, set, error] = useCheckpoint(
    "x1:academy:v1:" + f + ":" + r,
    pathState,
    fresh,
  );
  const s = sectors[a.sector],
    c = items.find((x) => x.id === a.control) ?? items[(r * 3) % items.length];
  // Honour a previously marked exam until the learner deliberately starts again.
  const legacy = !a.exam && a.answers[2] !== -1;
  const questions = [
    [d[1], d[3], d[4], d[2]],
    ["Choose an operational response", s[6], s[7], s[5]],
    legacy ? role.slice(4).concat(role[3]) : oralCases[f][r],
  ];
  const exercise = workpapers[f];
  const checked = a.count !== "" && Number(a.count) === exercise[2];
  const task = String(exercise[4 + r]);
  const score =
    20 *
    (a.answers.filter((x) => x === 1).length +
      Number(a.evidence === 2) +
      Number(checked));
  const complete = score === 100 && a.record.trim().length >= 24;
  return (
    <div className="academy">
      <Title
        title={names[f] + " · Executive learning"}
        sub={e.edition + " · " + role[1] + " min · Fictional exercise"}
      >
        <a className="btn" href={link("learn")}>
          Framework library
        </a>
      </Title>
      <nav className="line" aria-label="Learning level">
        {roles.map(([name], i) => (
          <a
            className={"btn " + (r === i ? "primary" : "")}
            key={name}
            href={link("academy", String(i))}
          >
            {name}
          </a>
        ))}
      </nav>
      <div className="line spread">
        <label>
          Industry environment{" "}
          <select
            value={a.sector}
            onChange={(ev) => {
              if (
                (!a.tries && !a.record && !a.count && !a.control) ||
                confirm(
                  "Start a new case for this level and replace its checkpoint?",
                )
              )
                set({ ...fresh, sector: +ev.target.value });
            }}
          >
            {sectors.map(([name], i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <Brief
          key={a.sector}
          shots={[s[1] + " · " + s[2], s[5], d[2], role[2] + " — " + role[3]]}
        />
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="line spread">
        <label htmlFor="learning-progress">
          {role[0]} · {Math.round(score / 20)} of 5 checks passed
        </label>
        <progress id="learning-progress" value={score} max={100} />
        <span>
          {complete
            ? "Work product ready"
            : score === 100
              ? "Write your conclusion"
              : "Review the open checks"}
        </span>
      </div>
      <div className="grid wide">
        <section className="panel">
          <small>01 / Learn</small>
          <h2>{role[2]}</h2>
          <p>{d[0]}</p>
          <h3>Role objective</h3>
          <p>
            {role[3]} {task}
          </p>
          <h3>Worked example</h3>
          <p>
            {d[2]} {d[3]}. Record the limit on what can be concluded.
          </p>
          <a
            className="external"
            target="_blank"
            rel="noopener noreferrer"
            href={e.sources[0][1]}
          >
            {e.sources[0][0]} ↗
          </a>
          <p>{e.application}</p>
        </section>
        <section className="panel">
          <small>02 / Apply</small>
          <h2>{s[1]}</h2>
          <img
            className="case-photo"
            src={"/art/practice/lab-" + a.sector + ".webp"}
            alt=""
          />
          <p>{s[5]}</p>
          <ol className="flowline" aria-label="Owner, service and dependency">
            {[s[4], s[2], s[3]].map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
        </section>
      </div>
      <section className="panel">
        <small>03 / Review evidence</small>
        <label>
          Select a control or outcome
          <select
            value={c.id}
            onChange={(e) => {
              if (
                (a.tries || a.record || a.count) &&
                !confirm(
                  "Change control and clear the current answers and workpaper notes?",
                )
              )
                return;
              set({
                ...a,
                exam: 2,
                control: e.target.value,
                record: "",
                evidence: 0,
                answers: [-1, -1, -1],
                count: "",
              });
            }}
          >
            {items.map((x) => (
              <option key={x.id} value={x.id}>
                {x.id} · {x.title}
              </option>
            ))}
          </select>
        </label>
        <p>{c.explanation}</p>
        <p>{c.example}</p>
        <h3>Which record lets you challenge operating coverage?</h3>
        <div className="line">
          {[
            "Policy signed by " + s[4],
            "Test log · " + s[2] + " · scope and exception recorded",
          ].map((x, i) => (
            <button
              className="btn"
              key={x}
              onClick={() => set({ ...a, evidence: i + 1, tries: a.tries + 1 })}
            >
              {x}
            </button>
          ))}
        </div>
        {a.evidence > 0 && (
          <p role="status">
            {a.evidence === 1
              ? "A policy establishes intent. Find an operational record."
              : "The log reveals this limitation. " +
                d[2] +
                " Follow up with " +
                c.evidence}
          </p>
        )}
      </section>
      <div className="grid three">
        {questions.map(([question, yes, no, why], i) => (
          <section className="panel" key={i}>
            <small>
              {["Case decision", "Service impact", "Scenario exam"][i]}
            </small>
            <h3>{question}</h3>
            {((k + r + i) % 2 ? [no, yes] : [yes, no]).map((x) => (
              <button
                className="btn answer"
                key={x}
                disabled={a.evidence !== 2 || (i > 0 && a.answers[i - 1] !== 1)}
                onClick={() =>
                  set({
                    ...a,
                    tries: a.tries + 1,
                    exam: legacy && i === 2 ? undefined : 2,
                    answers: a.answers.map((v, j) =>
                      j < i ? v : j === i ? Number(x === yes) : -1,
                    ),
                  })
                }
              >
                {x}
              </button>
            ))}
            {a.answers[i] !== -1 && (
              <p role="status">
                {a.answers[i] ? "Supported. " : "Reconsider. "}
                {why}
                {a.answers[i] === 0 &&
                  i === 1 &&
                  " Revisit the dependency with " +
                    s[4] +
                    " before proceeding."}
                {a.answers[i] === 0 &&
                  i === 2 &&
                  " Use the case file below to challenge your conclusion."}
              </p>
            )}
          </section>
        ))}
      </div>
      <section className="panel">
        <small>04 / Reconcile the case file</small>
        <h2>
          {s[1]} · {s[2]}
        </h2>
        <p>{exercise[0]}</p>
        <label>
          {exercise[1]}
          <input
            aria-label="Case calculation"
            inputMode="numeric"
            maxLength={4}
            value={a.count}
            onChange={(ev) => {
              if (/^\d{0,4}$/.test(ev.target.value))
                set({ ...a, count: ev.target.value });
            }}
          />
        </label>
        <p role="status">
          {checked
            ? exercise[3]
            : a.count
              ? "Reconcile the full population with the records in scope. Try again."
              : "Enter a whole number. This check affects only the learning score."}
        </p>
      </section>
      <section className="panel">
        <small>05 / Report</small>
        <h2>{d[5]}</h2>
        <p>
          {score}/100 · 20 per supported decision, evidence review and case
          calculation. This exercise does not certify compliance.
        </p>
        <h3>{task}</h3>
        <label>
          Record the evidence, remaining uncertainty and next action (24
          characters minimum).
          <textarea
            maxLength={1500}
            value={a.record}
            onChange={(e) => set({ ...a, record: e.target.value })}
          />
        </label>
        <div className="line">
          <button
            className="btn primary"
            disabled={!complete}
            onClick={() =>
              save(f + "-" + r, {
                ...a,
                framework: f,
                edition: e.edition,
                workProduct: d[5],
                objective: task,
                caseReview: {
                  population: exercise[0],
                  question: exercise[1],
                  result: Number(a.count),
                  interpretation: exercise[3],
                },
                level: role[0],
                organisation: s[1],
                service: s[2],
                dependency: s[3],
                owner: s[4],
                control: c.id,
                evidenceRequested: c.evidence,
                exception: d[2],
                decisions: questions.map((q) => q[1]),
                oralExam: {
                  question: questions[2][0],
                  answer: questions[2][1],
                  reasoning: questions[2][3],
                },
                evidenceBoundary: s[5],
                scope: {
                  industry: s[0],
                  controlTitle: c.title,
                  operationalTest: c.example,
                },
                sources: e.sources,
                score,
              })
            }
          >
            Download work product
          </button>
          <a className="btn" href={link("scope")}>
            Continue to scope →
          </a>
          <button
            className="btn"
            onClick={() => confirm("Reset this level?") && set(fresh)}
          >
            Retry level
          </button>
        </div>
      </section>
    </div>
  );
}
