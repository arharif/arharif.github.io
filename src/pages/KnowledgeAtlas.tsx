import {RelationshipMap} from "@/experiences/RelationshipMap";
import {CasePin} from "@/academic/campus/CasePin"
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { editions, names, type Framework } from "@/academic/console/editions";

type Topic = {
  id: string;
  label: string;
  question: string;
  evidence: string;
  challenge: string;
  paths: [Framework, string, string][];
};
const topics: Topic[] = [
  {
    id: "recovery",
    label: "Recovery",
    question: "Can the service recover within its time limit?",
    evidence:
      "Collect the approved recovery objective, dependency inventory, timed exercise log and reconciled transaction counts.",
    challenge:
      "A green infrastructure dashboard can hide an uncleared payment queue. Check the last reconciled item against the deadline.",
    paths: [
      ["iso-22301", "Clauses 8.2 and 8.5", "Trace the exercise criteria to the business impact analysis."],
      ["nist-csf-2", "RC.RP", "Identify who confirms restored operations and closes recovery."],
      ["dora", "Articles 11 and 12", "Review continuity tests and the integrity of restored data."],
      ["nist-800-53", "CP-4 and CP-10", "Compare the contingency test record with the recovery procedure."],
    ],
  },
  {
    id: "access",
    label: "Access",
    question: "Who still has access after changing roles?",
    evidence:
      "Match a dated role-change list with before-and-after permissions, approval records and removal timestamps.",
    challenge:
      "Sample a transferred administrator. Verify actual privileges in the system after the access ticket closed.",
    paths: [
      ["iso-27001", "Annex A 5.18", "Review the lifecycle of access rights."],
      ["nist-800-53", "AC-2", "Trace account changes to authorisation records."],
      ["pci-dss", "Requirement 7", "Check business need for access to in-scope systems."],
      ["itgc", "Logical access", "Sample changes on applications that affect financial reporting."],
      ["soc-2", "CC6", "Review logical access controls within the service boundary."],
    ],
  },
  {
    id: "incident",
    label: "Incidents",
    question: "Can the team reconstruct a breach decision?",
    evidence:
      "Build a redacted timeline of detection, impact assessment, escalation, notification decisions and approvals.",
    challenge:
      "Compare awareness and escalation timestamps. Ask the privacy lead to document which reporting duties apply.",
    paths: [
      [
        "gdpr",
        "Articles 33 and 34",
        "Distinguish supervisory authority notification from communication to affected people.",
      ],
      ["nist-csf-2", "RS.CO", "Trace incident communications to responsible teams."],
      ["dora", "Articles 17–19", "Examine classification and reporting decisions for ICT incidents."],
      ["iso-27001", "Annex A 5.25", "Check how events are assessed and classified."],
    ],
  },
  {
    id: "models",
    label: "AI oversight",
    question: "Who can stop an unreliable model?",
    evidence:
      "Trace the model version to its evaluation set, error analysis, monitoring thresholds and human override record.",
    challenge:
      "Replay a missed detection. Ask the operator to demonstrate the override and identify the person responsible for revalidation.",
    paths: [
      ["nist-ai-rmf", "MEASURE and MANAGE", "Connect evaluation results with risk treatment decisions."],
      [
        "eu-ai-act",
        "Articles 14 and 15",
        "Check scope, applicable dates and operator role before reviewing high-risk system oversight and robustness.",
      ],
      ["nist-csf-2", "GV.RR", "Clarify cybersecurity responsibilities for the deployed service."],
    ],
  },
];

export default function KnowledgeAtlas() {
  const [params] = useSearchParams();
  const [query, search] = useState("");
  const available = topics.filter((t) =>
    [
      t.label,
      t.evidence,
      t.question,
      t.challenge,
      ...t.paths.map(([id, a, p]) => names[id] + " " + a + " " + p),
    ]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const topic = available.find((t) => t.id === params.get("topic")) ?? available[0] ?? topics[0];
  const index = topics.indexOf(topic);
  const practice = [
    "/crisis-room?id=0",
    "/crisis-room?id=4",
    "/crisis-room?id=7",
    "/x1-academic/?desk=tool-experiment&standard=nist-ai-rmf",
  ][index];
  const definitions = [
    "Recovery restores a disrupted service and verifies its outputs.",
    "Access governance keeps privileges aligned with current responsibilities.",
    "Incident handling records what happened, who acted and why.",
    "AI oversight gives people responsibility and authority to review model behaviour.",
  ];
  return (
    <article className="x1-study">
      <CasePin step={0} body={topic.question+" "+topic.challenge}/>
      <Link className="x1-kicker" to="/x1-academic">
        X1 Academic / Framework explorer
      </Link>
      <h1>X1 Knowledge Atlas</h1>
      <p>
        Start with a question. Follow the same evidence across standards and decide what still needs testing.
      </p>
      <div className="hx-actions">
        <input
          type="search"
          aria-label="Search concepts"
          placeholder="Find a concept or control"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <Link className="x1-link" to={"/evidence-passport?category=" + [1, 0, 2, 0][index]}>
          Build an Evidence Passport →
        </Link>
      </div>
      <nav className="x1-actions" aria-label="Evidence topics">
        {available.map((t) => (
          <Link key={t.id} to={"?topic=" + t.id} aria-current={t === topic ? "page" : undefined}>
            {t.label}
          </Link>
        ))}
      </nav>
      {!available.length ? (
        <div role="status">
          No matching concepts.{" "}
          <button className="hx-btn" onClick={() => search("")}>
            Clear search
          </button>
        </div>
      ) : (
        <>
          <RelationshipMap key={topic.id} id={index}/>
          <div className="hx-atlas">
            <section className="x1-inquiry" aria-live="polite">
              <span className="x1-kicker">Evidence to collect</span>
              <h2>{topic.question}</h2>
              <p>{definitions[index]}</p>
              <p>{topic.evidence}</p>
              <p>
                <strong>Test the claim. </strong>
                {topic.challenge}
              </p>
              {topic.id === "recovery" && (
                <Link className="x1-link" to="/decision-lab">
                  Try the recovery scenario →
                </Link>
              )}
              <div>
                <Link className="x1-link" to={practice}>
                  Practise {topic.label.toLowerCase()} →
                </Link>
              </div>
            </section>
            <nav className="hx-branches" aria-label="Connected frameworks">
              {topic.paths.map(([id, anchor]) => (
                <a key={id} href={"#atlas-" + id}>
                  {names[id]} · {anchor}
                </a>
              ))}
            </nav>
          </div>
          <h2>Framework connections</h2>
          <p>
            These are X1 thematic mappings. Each source has its own scope and criteria. Shared evidence alone
            does not establish conformity.
          </p>
          <div className="x1-map">
            {topic.paths.map(([id, anchor, prompt]) => (
              <section id={"atlas-" + id} key={id} tabIndex={-1}>
                <span className="x1-kicker">{anchor}</span>
                <h3>{names[id]}</h3>
                <p>{prompt}</p>
                <a href={editions[id].sources[0][1]}>
                  {editions[id].edition} <ArrowUpRight style={{ display: "inline" }} />
                </a>
                <Link
                  className="x1-link"
                  to={"/x1-academic/?desk=assess&standard=" + id}
                >
                  Assess {names[id]} →
                </Link>
              </section>
            ))}
          </div>
        </>
      )}{" "}
    </article>
  );
}
