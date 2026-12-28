import { useState } from "react";
import { safeStorage } from "@/lib/storage";
import { download } from "../components/shared";
import { lessons } from "../console/learningContent";
import { editions, type Framework } from "../console/editions";
import { oralCases } from "./oralCases";
import { workpapers } from "./workpapers";
const primers: Record<Framework, [string, string, string]> = {
  "nist-csf-2": [
    "What needs to keep working when a supplier goes offline? Describe the outcomes you expect before, during and after disruption.",
    "A Current Profile describes outcomes achieved now. The Target Profile describes the desired outcomes.",
    "The database is back online but the team cannot reconnect to the supplier. Recovery for customers remains unresolved until a transaction completes.",
  ],
  "iso-27001": [
    "Build a management system that turns risks into owned decisions and checks the results.",
    "ISMS means information security management system. The Statement of Applicability explains necessary controls, inclusion reasons and justified Annex A exclusions.",
    "A supplier handles payroll but is absent from the treatment plan. Trace the decision to the risk assessment before reporting a finding.",
  ],
  "pci-dss": [
    "Follow a payment from checkout to processor. Which systems could change the journey, even without storing a card number?",
    "The cardholder data environment includes people, processes and technologies that store, process or transmit cardholder or sensitive authentication data.",
    "An outsourced checkout still depends on the merchant page. Check who can change the link and retain test results.",
  ],
  "nist-800-53": [
    "Choose safeguards for a system, then verify that each one achieves its intended result.",
    "A baseline is a starting selection. Tailoring adjusts that selection for the system with documented reasons.",
    "A service inherits access controls from a provider. Inspect the agreement and test the customer-managed roles separately.",
  ],
  dora: [
    "Trace a critical financial service to the technology and suppliers it depends on.",
    "ICT means information and communication technology. A dependency is a resource needed to deliver the service.",
    "Both recovery sites use the same network provider. Exercise the fallback with that connection unavailable.",
  ],
  gdpr: [
    "Follow one person's data from collection through deletion. Explain why each use is necessary.",
    "The controller determines purposes and means of processing. A processor acts on its behalf.",
    "An online store reuses delivery details for marketing. Check purpose, legal basis and transparency for this use separately.",
  ],
  "eu-ai-act": [
    "Identify what the AI system is used for and who places it on the market or uses it.",
    "A provider develops or commissions a system and supplies it under its name. A deployer uses it under its authority, subject to the regulation’s definitions.",
    "Recruitment software ranks candidates. Record the intended purpose, oversight and classification rationale before deployment.",
  ],
  "nist-ai-rmf": [
    "Decide which failure could harm people and how to notice it in use.",
    "A threshold is a decision boundary for a measure. Uncertainty describes what the observations cannot establish.",
    "Average accuracy conceals missed cases for one subgroup. Inspect the size and quality of each sample before deciding.",
  ],
  "iso-22301": [
    "Decide how long a service can be interrupted and how much data it can afford to lose.",
    "RTO is the target time to resume. RPO identifies the point in time to which data should be restored.",
    "A team restores on time but loses a batch of orders. Compare the restored data point with the agreed objective.",
  ],
  itgc: [
    "Trace a financial statement figure to the systems that produce it.",
    "Design asks whether a control could work. Operating effectiveness asks whether it actually worked during the period.",
    "A release process requires approval. Reconcile the release population before drawing a sample and checking timestamps.",
  ],
  "soc-2": [
    "Describe a service, the commitments made to users and the controls supporting those commitments.",
    "Type 1 examines description and design at a date. Type 2 also examines operating effectiveness over a period.",
    "An access review is documented at year end. Check the other scheduled reviews and investigate missing cycles.",
  ],
};
export default function Course({ f }: { f: Framework }) {
  const lesson = lessons[f],
    steps = lesson.steps,
    edition = editions[f],
    [plain, terms, example] = primers[f],
    key = "x1:course:1:" + f;
  const [progress, set] = useState(() => {
    try {
      const v = JSON.parse(safeStorage.get(key) || "null");
      const valid = (i: number) =>
        Number.isInteger(i) && i >= 0 && i < steps.length;
      if (valid(v?.at) && Array.isArray(v.done) && v.done.every(valid))
        return { at: v.at as number, done: [...new Set<number>(v.done)] };
    } catch {}
    return { at: 0, done: [] as number[] };
  });
  const { at, done } = progress,
    [answer, choose] = useState(""),
    [warning, warn] = useState(false);
  const [title, guidance, evidence] = steps[at],
    checks = [...oralCases[f]];
  if (f === "nist-csf-2")
    checks.push(
      [
        "A supplier incident interrupts orders. What should the response team do first?",
        "Coordinate containment and communicate known impact",
        "Wait for full restoration",
        "Respond covers analysis, communication and mitigation while the incident is being managed.",
      ],
      [
        "A service is online again. What shows recovery for customers?",
        "A reconciled order across the supplier boundary",
        "An uptime indicator on the local server",
        "A customer transaction checks the outcome, including the supplier handoff.",
      ],
    );
  const [question, correct, other, why] = checks[at],
    options = (at + f.length) % 2 ? [other, correct] : [correct, other];
  function go(i: number, complete = false) {
    const next = { at: i, done: complete ? [...new Set([...done, at])] : done };
    set(next);
    choose("");
    safeStorage.set(key, JSON.stringify(next));
    warn(safeStorage.get(key) !== JSON.stringify(next));
  }
  const sheet = () =>
    download(
      f + "-reference.txt",
      [
        edition.name,
        edition.edition,
        "X1 educational notes",
        plain,
        terms,
        lesson.terms,
        lesson.example,
        ...steps.flatMap(([t, g, e]) => [t, g, "Evidence · " + e, ""]),
        example,
      ].join("\n"),
      "text/plain;charset=utf-8",
    );
  return (
    <section className="panel course">
      <aside>
        <h2>Course outline</h2>
        <p>
          {done.length} of {steps.length} lessons complete
        </p>
        {steps.map(([t], i) => (
          <button
            key={t}
            aria-current={at === i ? "step" : undefined}
            onClick={() => go(i)}
          >
            {done.includes(i) ? "✓" : i + 1} · {t}
          </button>
        ))}
        <button onClick={sheet}>Download reference sheet</button>
      </aside>
      <div>
        <p>{plain}</p>
        <small>About {Math.ceil(steps.flat().join(" ").split(/\s+/).length/180+steps.length*1.5)} minutes including checks</small>
        <nav className="diagram-course" aria-label="Lesson sequence">{steps.map(([t],i)=><button key={t} aria-pressed={i===at} onClick={()=>go(i)}>{t}{i<steps.length-1?" →":""}</button>)}</nav>
        <h2>{title}</h2>
        <p>
          <b>Lesson goal</b> · {guidance}
        </p>
        <p>
          <b>Evidence to request</b> · {evidence}
        </p>
        <details>
          <summary>Glossary and practitioner notes</summary>
          <p>{terms}</p>
          <p>{lesson.terms}</p>
          <p>{workpapers[f][5]}</p>
          <p>{workpapers[f][6]}</p>
        </details>
        <div className="note">
          <strong>Fictional example</strong>
          <p>{example}</p>
        </div>
        <h3>Knowledge check</h3>
        <p>{question}</p>
        {options.map((o) => (
          <button
            className="answer"
            key={o}
            aria-pressed={answer === o}
            onClick={() => choose(o)}
          >
            {o}
          </button>
        ))}
        <p role="status">
          {answer && (answer === correct ? "Correct. " : "Try again. ") + why}
        </p>
        <button
          className="primary"
          disabled={answer !== correct}
          onClick={() => go(Math.min(at + 1, steps.length - 1), true)}
        >
          {at + 1 === steps.length ? "Complete lesson" : "Next lesson →"}
        </button>
        {warning && <p role="alert">Progress is available in this tab only.</p>}
      </div>
    </section>
  );
}
