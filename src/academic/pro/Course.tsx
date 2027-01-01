import { evidenceCases } from "./evidenceCases";
import {CaseExercise} from "./CaseExercise";
import {practicum} from "./practicum";
import { notes } from "./fieldNotes";
import { Diagram } from "./Library";
import { useDesk } from "./shared";
import { useState } from "react";
import { safeStorage } from "@/lib/storage";
import { download } from "../components/shared";
import { lessons } from "../console/learningContent";
import { editions, type Framework } from "../console/editions";
import { oralCases } from "./oralCases";
import { workpapers } from "./workpapers";
const decisions:Record<Framework,[string,string]>={
 "nist-csf-2":["A plant has an approved target for recovery but no exercise log. Can the current profile show the target as achieved?","Keep the target separate. Record what the plant can demonstrate today, assign the missing recovery exercise and update the current outcome after review."],
 "iso-27001":["Does a signed policy close a finding about supplier monitoring?","Test the monitoring process against the defined requirement. Inspect sampled reviews and escalation records. Verify corrective action effectiveness before closure."],
 "pci-dss":["The payment team could not test a connected support host. Is that enough to exclude it?","Keep the boundary question visible. Trace access and segmentation, then test applicable controls. A missing test cannot justify Not Applicable."],
 "nist-800-53":["An inherited service supplies identity checks. Which evidence still belongs to the system team?","Map the shared responsibility boundary. Inspect provider results for the inherited objectives and test local enrolment, configuration and exceptions separately."],
 dora:["A supplier met its uptime promise. Can the business assume payments can resume on time?","Trace the critical function through its dependencies. Exercise recovery, reconcile queued transactions and compare observed disruption with service objectives."],
 gdpr:["An archive was omitted from a deletion exercise. What evidence would resolve the gap?","Map copies, evaluate retention obligations and exceptions, then verify the documented outcome on the archive and any restored copy."],
 "eu-ai-act":["A model now informs a different business decision. Can the old assessment be reused unchanged?","Revisit intended purpose, organisational role and classification. Document the new use, the applicable dates and obligations, and the evidence still missing."],
 "nist-ai-rmf":["A model improved average quality but worsened outcomes for one group. What should change?","Map the affected population and context. Measure the disparity and uncertainty, obtain a risk decision and test mitigations against a documented threshold."],
 "iso-22301":["Recovery met the time objective but lost a day of orders. Is the exercise successful?","Compare both elapsed time and the recovered data point against the approved objectives. Test reconciliation before concluding that continuity is effective."],
 itgc:["An approval workflow is configured today. What demonstrates it operated through the reporting period?","Reconcile the change population, sample dated approvals and deployments, and examine exceptions. A current setting supports design only."],
 "soc-2":["Does one successful backup establish readiness across the review period?","Connect commitments to criteria and control frequency. Test the completeness of the population, sample across the period and record exceptions without promising an opinion."]
}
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
  const {link}=useDesk();
  const discussion = evidenceCases[f];
  const lesson = lessons[f],
    advanced=practicum[f],
    reading=[...notes[f],...advanced.map(([,concept,example,task])=>[concept,example,task])],
    steps = [...lesson.steps,...advanced.map(([title,,,task,record])=>[title,task,record] as const)],
    edition = editions[f],
    [plain, terms, example] = primers[f],
    prior = "x1:course:1:" + f,
    key = f==="nist-csf-2" ? "x1:course:2:"+f : prior;
  const [progress, set] = useState(() => {
    try {
      const v = JSON.parse(safeStorage.get(key) || "null");
      if(f==="nist-csf-2" && !v){
        const old=JSON.parse(safeStorage.get(prior)||"null");
        const known=(n:number)=>Number.isInteger(n)&&n>=0&&n<=5;
        if(known(old?.at)&&Array.isArray(old.done)&&old.done.every(known))
          return {at:old.at+4,done:[...new Set<number>(old.done.map((n:number)=>n+4))]};
      }
      const valid = (i: number) =>
        Number.isInteger(i) && i >= 0 && i < steps.length;
      if (valid(v?.at) && Array.isArray(v.done) && v.done.every(valid))
        return { at: v.at as number, done: [...new Set<number>(v.done)] };
    } catch {}
    return { at: 0, done: [] as number[] };
  });
  const [deep,clearDeep]=useState(()=>{
    const n=new URLSearchParams(location.search).get("lesson");
    return n!==null && /^\d{1,2}$/.test(n) && +n<steps.length ? +n : undefined;
  });
  const {done}=progress, at=deep??progress.at,
    [answer, choose] = useState(""),
    [warning, warn] = useState(false);
  const [title, guidance, evidence] = steps[at],
    checks = [...oralCases[f],...advanced.map(([,,,,,question,answer,mistake,why])=>[question,answer,mistake,why] as [string,string,string,string])];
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
  if(f==="nist-csf-2") checks.splice(0,checks.length,
    ["What should anchor the risk discussion?","A service promise and consequence","A list of products","A consequence helps people agree which outcomes matter."],
    ["What is ID.AM-01?","A Subcategory outcome","A required inventory product","The organisation chooses how to achieve the outcome."],
    checks[1],
    ["What justifies a Tier?","Governance and management practice","Average safeguard rating","Tiers describe organisational practices across the chosen scope."],
    ["Who defines emergency access authority?","Accountable leadership","Whichever engineer is available","Governance assigns authority and sets escalation expectations."],
    ["A maintenance record mentions an unknown gateway. What next?","Reconcile it with operations","Assume it is retired","Determine whether the current inventory is complete."],
    ["What demonstrates expiry?","A denied session after expiry","An approved request","Testing checks whether the intended limit operates."],
    ["What should follow an empty event stream?","Check source health and timestamps","Assume there were no events","Collection failure can conceal activity."],
    checks[4],checks[5],checks[3],checks[2]);
  const [concept,exampleText,task]=reading[at];
  const words=[concept,exampleText,task,guidance,evidence].join(" ").split(/\s+/).length;
  const [question, correct, other, why] = checks[at],
    options = (at + f.length) % 2 ? [other, correct] : [correct, other];
  function go(i: number, complete = false) {
    const next = { at: i, done: complete ? [...new Set([...done, at])] : done };
    if(deep!==undefined){
      const nextURL=new URL(location.href);
      nextURL.searchParams.delete("lesson");
      history.replaceState(history.state,"",nextURL);
    }
    clearDeep(undefined);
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
        ...steps.flatMap(([t, g, e],i) => [t, g, reading[i][0], reading[i][1], "Evidence · " + e, reading[i][2], ""]),
        discussion.question, discussion.initial, discussion.changed, discussion.implication,
        ...edition.sources.map(([name,url])=>name+" · "+url),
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
            {done.includes(i) ? "✓ " : ""}{f==="nist-csf-2"?String(i).padStart(2,"0"):i+1} · {t}
          </button>
        ))}
        <button onClick={sheet}>Download reference sheet</button>
      </aside>
      <div>
        <small>X1 teaching case · {Math.ceil(words/180)+2} min including practice · {at ? "Builds on "+steps[at-1][0] : "No prerequisites"}</small>
        <h2>{title}</h2>
        <p><b>Lesson goal</b> · {guidance}</p>
        <article className="lesson-text">
          <p>{concept}</p>
          <p><a href={edition.sources[0][1]} rel="noopener noreferrer" target="_blank" className="external">{edition.sources[0][0]} ↗</a></p>
          {at===(f==="nist-csf-2"?1:0)&&<figure>
            <div className="illustration"><Diagram f={f}/></div>
            <figcaption>{f==="nist-csf-2"?"Govern informs all five other Functions. They operate together and feed lessons back to governance.":lesson.structure}</figcaption>
          </figure>}
          <h3>Worked example</h3><p>{exampleText}</p>
          <div className="note"><b>In practice</b><p>{task}</p>
            <b>Evidence to request</b><p>{evidence}</p></div>
        </article>
        <details className="decision-case"><summary>Management exercise · {decisions[f][0]}</summary><p>{decisions[f][1]}</p></details>
        <details>
          <summary>Glossary and practitioner notes</summary>
          <p>{terms}</p>
          <p>{lesson.terms}</p>
          {at>=lesson.steps.length&&<p>Common mistake · {other}. {why}</p>}
          <p>{workpapers[f][5]}</p>
          <p>{workpapers[f][6]}</p>
        </details>
        <details key={f} className="decision-case">
          <summary>Evidence review · {discussion.question}</summary>
          <p><strong>Fictional case</strong> · {discussion.initial}</p>
          <p>Write down the conclusion you could defend. Identify one missing record.</p>
          <details>
            <summary>Reveal the next finding</summary>
            <p>{discussion.changed}</p>
            <details>
              <summary>Compare your decision</summary>
              <p>{discussion.implication}</p>
              <a className="external" href={link("evidence")}>Review workspace evidence</a>
            </details>
          </details>
        </details>
        <nav className="line" aria-label="Apply this lesson">
          <a className="external" href={link("plan")}>Plan implementation</a>
          <a className="external" href={link("assess")}>Open register</a>
          <a className="external" href={link("labs")}>Practise in Labs</a>
        </nav>
        {at===steps.length-1&&<CaseExercise key={f} f={f}/>}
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
        {at>0 && <button onClick={()=>go(at-1)}>← Previous lesson</button>}
        {warning && <p role="alert">Progress is available in this tab only.</p>}
      </div>
    </section>
  );
}
