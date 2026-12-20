import { Link, useSearchParams } from "react-router-dom";
import { useProject } from "../console/context";
import { FrameworkScope } from "../console/FrameworkScope";
import { stats } from "../console/project";
import { editions, type Framework } from "../console/editions";
import {
  isEnterpriseFramework,
  trustCategories,
} from "../enterprise/workpapers";
import { metrics, predictions } from "../utils/engines";
import { go, image, studios } from "./paths";
const prompts: Record<Framework, string[]> = {
  "nist-csf-2": [
    "Service and stakeholders",
    "Risk appetite",
    "Profile sponsor",
    "Review milestones",
  ],
  "nist-800-53": [
    "System boundary",
    "Information types and impact",
    "Common control provider",
    "Inherited service agreement",
  ],
  "iso-27001": [
    "Interested parties",
    "Risk and treatment register",
    "Internal audit scope",
    "Management review inputs",
  ],
  "pci-dss": ["Merchant", "Gateway", "Processor", "Settlement"],
  itgc: ["Risk", "Walkthrough", "Design", "Operation", "Exception"],
  "soc-2": ["Service", "Commitments", "Subservice", "Observation period"],
  "iso-22301": [
    "Service",
    "Dependencies",
    "Alternate site",
    "Recovery",
    "Retest",
  ],
  dora: ["Critical function", "ICT supplier", "Disruption", "Testing"],
  gdpr: ["Collection", "Use", "Storage", "Sharing", "Retention", "Disposal"],
  "nist-ai-rmf": ["Govern", "Map", "Measure", "Manage"],
  "eu-ai-act": ["Use case", "Actor", "Risk screening", "Review"],
};
const cues: Record<Framework, string[]> = {
  "nist-csf-2": [
    "Which services depend on the organisation?",
    "Which impacts need escalation?",
    "Who approves the Current and Target Profiles?",
    "When will gaps be reassessed? Tiers describe governance practices separately from X1 scores.",
  ],
  "nist-800-53": [
    "Record components inside and outside the system.",
    "Describe how impact informed your starting baseline.",
    "Identify inherited controls and responsibilities.",
    "Where are parameters and provider evidence documented?",
  ],
  "iso-27001": [
    "Define the ISMS boundary and expectations.",
    "Justify Annex A selections against risk treatment. Record each SoA decision in Assess.",
    "Identify the audit criteria and independence checks.",
    "Which changes and corrective actions need approval?",
  ],
  "pci-dss": [
    "Describe checkout channels. Never enter account numbers.",
    "Identify access paths, termination points and segmentation tests.",
    "Describe outsourced services and provider responsibilities.",
    "Trace stored data and identify systems that could affect security.",
  ],
  itgc: [
    "Trace the assertion to its supporting application.",
    "Which event did you follow end to end?",
    "Separate design from implementation.",
    "State the population, sample rationale and period.",
    "Record deviations without extrapolating beyond the sample.",
  ],
  "soc-2": [
    "Describe boundaries and exclusions.",
    "What commitments does the system support?",
    "Document subservice dependencies and treatment.",
    "Identify a Type I date or Type II period. Confirm evidence dates in the workpapers.",
  ],
  "iso-22301": [
    "Describe the critical activity and impact over time.",
    "Identify bottlenecks shared by primary and standby sites.",
    "Choose a recovery strategy and accountable role.",
    "Compare elapsed service restoration with the RTO. RPO concerns data loss.",
    "Record observations and assign the next exercise.",
  ],
  dora: [
    "Describe entity context, function and impact.",
    "Identify parties, subcontractors and exit options.",
    "Record detection, escalation and classification references. Check applicable technical standards.",
    "Set resilience objectives, scenario and lessons.",
  ],
  gdpr: [
    "Identify role, categories and purpose. Use fictional records only.",
    "Record the lawful basis to verify and relevant rights.",
    "Identify security measures and breach escalation.",
    "Describe processors, recipients and transfer safeguards.",
    "What justifies the retention period?",
    "Document deletion checks and any outstanding DPIA actions.",
  ],
  "nist-ai-rmf": [
    "Who owns oversight and stop decisions?",
    "Identify intended use, affected people and foreseeable misuse.",
    "Set evaluation criteria and document uncertainty.",
    "Record treatment, monitoring and escalation.",
  ],
  "eu-ai-act": [
    "Describe intended purpose and deployment context.",
    "Identify provider, deployer or other responsibilities.",
    "Record assumptions about scope and potential category.",
    "Record the source, outstanding questions and review date. Seek qualified review before deciding.",
  ],
};
export default function Scope() {
  const { project: p, change } = useProject(),
    f = p.framework,
    fields = p.practice ?? {},
    steps = prompts[f],
    s = stats(p);
  const [params, set] = useSearchParams(),
    i = Number(params.get("zone")) || 0,
    z = steps[i] ? i : 0;
  const mode = p.demo ? "demo" : "work";
  const update = (key: string, value: string) =>
    change((old) => ({ ...old, practice: { ...old.practice, [key]: value } }));
  function input(label: string, options?: string[], type = "text") {
    return (
      <label key={label}>
        {label}
        {options ? (
          <select
            value={fields[label] ?? ""}
            onChange={(e) => update(label, e.target.value)}
          >
            <option value="">Unspecified</option>
            {options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ) : (
          <input
            type={type}
            min={type === "number" ? 0 : undefined}
            maxLength={1500}
            value={fields[label] ?? ""}
            onChange={(e) => update(label, e.target.value)}
          />
        )}
      </label>
    );
  }
  const time = [
    "Impact tolerance (min)",
    "RTO (min)",
    "RPO (min)",
    "Restoration time (min)",
    "Data loss (min)",
  ];
  const seq = time.map((k) => (fields[k]?.trim() ? Number(fields[k]) : NaN));
  const role = fields["Actor role"],
    risk = fields["Potential category"];
  const ai = predictionsFor(f, p.experiment.prevalence);
  return (
    <div className="a2-pane">
      <div className="a2-duo">
        <section className="a2-box">
          <h2>{studios[f].studio}</h2>
          <p>{editions[f].application}</p>
          <FrameworkScope expanded />
          {isEnterpriseFramework(f) && (
            <Link to={go(f, "workpapers", mode)}>
              Open practitioner workpapers · {p.workpapers.length} records →
            </Link>
          )}
          {f === "soc-2" && (
            <fieldset>
              <legend>Additional criteria beyond common criteria</legend>
              {trustCategories.map(([key, name]) => (
                <label key={key}>
                  <input
                    type="checkbox"
                    checked={p.trustCategories.includes(key)}
                    onChange={(e) => {
                      const add = e.target.checked;
                      change((old) => ({
                        ...old,
                        trustCategories: add
                          ? [...old.trustCategories, key]
                          : old.trustCategories.filter((k) => k !== key),
                      }));
                    }}
                  />
                  {name}
                </label>
              ))}
            </fieldset>
          )}
          <p>
            {s.rows.length} items in this project · {s.scored.length} rated
          </p>
          <Link className="a2-primary" to={go(f, "bench", mode)}>
            Assess in-scope items →
          </Link>
        </section>
        <section className="a2-box">
          <img className="a2-thumb" src={image(f)} alt="" />
          <h2>Scope record</h2>
          <p>
            Local working notes. Use references only. No sensitive information.
          </p>
          <div className="a2-actions">
            {steps.map((label, j) => (
              <button
                key={label}
                aria-pressed={z === j}
                onClick={() => {
                  params.set("zone", String(j));
                  set(params, { replace: true });
                }}
              >
                {label} {fields[steps[j]]?.trim() ? "✓" : ""}
              </button>
            ))}
          </div>
          <label>
            {steps[z]} · {cues[f][z]}
            <textarea
              maxLength={1500}
              key={steps[z]}
              value={fields[steps[z]] ?? ""}
              onChange={(e) => update(steps[z], e.target.value)}
            />
          </label>
          {f === "pci-dss" && (
            <>
              {input(steps[z] + " boundary", [
                "CDE",
                "Connected",
                "Security-impacting",
                "Out of scope for review",
                "Uncertain",
              ])}
              {input(steps[z] + " basis and validation reference")}
              <Link to={go(f, "flow", mode)}>
                Model transaction dependencies →
              </Link>
            </>
          )}
          {f === "iso-22301" && (
            <>
              <p>
                Exercise assumptions in minutes. RTO is the restoration
                objective. RPO is the acceptable loss window. Tolerance is the
                maximum disruption used for this exercise.
              </p>
              {time.map((k) => input(k, undefined, "number"))}
              <p role="status">
                {seq.every((n) => Number.isFinite(n) && n >= 0)
                  ? ["Tolerance", "RTO", "RPO"]
                      .map(
                        (k, i) =>
                          k +
                          (seq[i === 2 ? 4 : 3] <= seq[i]
                            ? " met"
                            : " exceeded"),
                      )
                      .join(" · ")
                  : "Enter all five non-negative assumptions to compare."}
              </p>
            </>
          )}
          {f === "dora" && (
            <>
              <Link to="/crisis-room?id=0">Practise a payments incident →</Link>{" "}
              · <Link to="/industry-twins?id=0">Compare dependencies →</Link>
            </>
          )}
          {f === "gdpr" && (
            <>
              {input("Processing role", [
                "Controller",
                "Processor",
                "Joint controller",
                "Needs review",
              ])}
              {input("DPIA screening rationale")}
              <Link to={go(f, "flow", mode)}>Open processing map →</Link>
            </>
          )}
          {f === "eu-ai-act" && (
            <>
              {input("Actor role", [
                "Provider",
                "Deployer",
                "Other",
                "Uncertain",
              ])}
              {input("Potential category", [
                "High-risk candidate",
                "Transparency review",
                "Uncertain",
              ])}
              {input("Source review date", undefined, "date")}
              <p role="status">
                {!role ||
                !risk ||
                role === "Other" ||
                [role, risk].includes("Uncertain")
                  ? "Uncertain · Expert review required. Verify the use case, role and applicable date."
                  : "Candidate checks only · " +
                    (risk === "Transparency review"
                      ? "Art. 50"
                      : role === "Provider"
                        ? "Arts. 9–15"
                        : "Arts. 26–27") +
                    ". Check applicability and exceptions with an expert."}
              </p>
              <a
                href={editions[f].sources[0][1]}
                target="_blank"
                rel="noreferrer"
              >
                Check consolidated text ↗
              </a>
            </>
          )}
          {f === "nist-ai-rmf" && (
            <>
              <h3>Classifier trade-offs</h3>
              <p>
                Fictional holdout · {ai.length} synthetic observations · seed
                2026 · {p.experiment.prevalence}% configured prevalence. Results
                do not predict deployment performance.
              </p>
              {[0.35, 0.7].map((t) => {
                const m = metrics(ai, t);
                return (
                  <p key={t}>
                    Threshold {t} · {m.fp} false positives · {m.fn} misses ·
                    recall {(100 * m.recall).toFixed(1)}%
                  </p>
                );
              })}
              <Link to={go(f, "experiment", mode)}>Run AI experiment →</Link>
            </>
          )}
          {f === "nist-csf-2" && (
            <Link to={go(f, "profile", mode)}>
              Compare Current and Target Profiles →
            </Link>
          )}
          {f === "iso-27001" && (
            <Link to={go(f, "risk", mode)}>Open risk register →</Link>
          )}
        </section>
      </div>
    </div>
  );
}
function predictionsFor(f: Framework, prevalence: number) {
  return f === "nist-ai-rmf"
    ? predictions({
        split: "holdout",
        threshold: 0.5,
        features: 4,
        shift: 0,
        seed: 2026,
        prevalence,
      })
    : [];
}
