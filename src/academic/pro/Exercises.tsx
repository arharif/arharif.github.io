import { useState } from "react";
import {
  MailCheck,
  Network,
  Grid3X3,
  History,
  Scale,
  BriefcaseBusiness,
} from "lucide-react";
import { safeStorage } from "../../lib/storage";
import { names, type Framework } from "../console/editions";
import { url } from "./shared";

export const exercises: [
  string,
  Framework,
  string,
  string[],
  string[],
  number,
  string,
  string,
][] = [
  [
    "Investigate a suspicious email",
    "nist-csf-2",
    "An unexpected invoice asks for a bank change in 10 minutes. The signature says Finance, but replies go to billing@vendor.example. What is the safest first step?",
    ["Invoice received", "Urgent change", "New reply address"],
    [
      "Reply for confirmation",
      "Call the supplier using an approved directory",
      "Open the attached instructions",
    ],
    1,
    "Which channel is independent of the message?",
    "Urgency and changed payment details justify a pause. Verify independently and report the message. A reserved example address alone proves nothing.",
  ],
  [
    "Check a network boundary",
    "pci-dss",
    "A guest tablet can reach a payment terminal through a shared gateway. The cashier still needs access. Select the narrowest suitable policy.",
    ["Guest / cashier", "Gateway", "Payment terminal"],
    [
      "Block guests and allow only authorised cashier traffic",
      "Allow the entire subnet",
      "Disconnect the cashier",
    ],
    0,
    "Protect the boundary and keep checkout working.",
    "Limit traffic to the required path. Verify both the permitted and the denied routes before relying on isolation.",
  ],
  [
    "Prioritise service risks",
    "iso-27001",
    "The team escalates an ordinal risk index of 10 or more. Which open exposure needs attention first?",
    ["Printing 2 × 4", "Payroll 3 × 5", "Chat 2 × 3"],
    ["Chat", "Printing", "Payroll"],
    2,
    "Multiply the two ratings for each exposure.",
    "Payroll scores 15. Printing scores 8 and chat scores 6. These ratings rank priorities within this exercise and do not estimate probabilities.",
  ],
  [
    "Reconstruct an incident",
    "dora",
    "A service resumed after failover. Which observation is still missing before closing the incident?",
    ["09:02 alerts", "09:10 fallback", "09:18 service up"],
    [
      "Alert colour",
      "Reconciliation of queued payments",
      "A second copy of the uptime chart",
    ],
    1,
    "Which customer outcome could still be wrong?",
    "Availability cannot demonstrate transaction integrity. Reconcile missing and duplicate postings before closing the case.",
  ],
  [
    "Evaluate an AI decision",
    "nist-ai-rmf",
    "A fraud model has a maximum false positive rate of 4% per cohort. What should the reviewer do?",
    ["Overall 3%", "Group A 2%", "Group B 9%"],
    [
      "Route affected cases to review and check sample uncertainty",
      "Approve on the overall rate",
      "Remove group B from monitoring",
    ],
    0,
    "The threshold applies separately to every cohort.",
    "The aggregate conceals a threshold breach. Check sample size and potential harms, then retest the changed process.",
  ],
  [
    "Be the CISO",
    "iso-22301",
    "You have 60 planning units. The board requires an independent recovery test and a contact tree. Which portfolio meets both constraints?",
    ["Exercise 45", "Contacts 15", "New tooling 40"],
    ["Exercise and tooling", "Tooling and contacts", "Exercise and contacts"],
    2,
    "Check the mandatory outcomes before comparing costs.",
    "The exercise and contact tree use all 60 units. Document deferred tooling and who will accept the remaining exposure.",
  ],
];
const key = "x1:short-labs:1";
export const paths=["Cyber defence","Networking","GRC and assurance","Operational resilience","AI security","Executive decisions"];
export function Exercises({path,select}:{path:number; select:(index:number)=>void}) {
  const i=path<0?0:path,
    [pick, P] = useState(-1),
    [done, D] = useState(
      () =>
        safeStorage
          .get(key)
          ?.split(",")
          .filter((x) => /^[0-5]$/.test(x)) || [],
    ),
    [warn, W] = useState(false);
  const [name, f, question, nodes, choices, answer, hint, why] = exercises[i];
  return (
    <section className="quick-labs" aria-label="Decision exercises">
      <div className="panel">
        <h2>Learning paths</h2>
        <button aria-pressed={path===-1} onClick={()=>{select(-1);P(-1)}}>Browse all simulations</button>
        <p>{done.length} of 6 completed · one question each · 1–2 min</p>
        {exercises.map(([title], j) => {
          const Icon = [
            MailCheck,
            Network,
            Grid3X3,
            History,
            Scale,
            BriefcaseBusiness,
          ][j];
          return (
            <button
              key={title}
              onClick={() => {
                select(j);
                P(-1);
              }}
              aria-pressed={path === j}
            >
              <Icon />
              {paths[j]} · {title} {done.includes(String(j)) ? "✓" : ""}
            </button>
          );
        })}
      </div>
      <article className="panel" key={i}>
        <small>
          {["Beginner", "Practitioner", "Advanced"][Math.floor(i / 2)]} ·
          Fictional case
        </small>
        <h2>{name}</h2>
        <div className="diagram">
          {nodes.map((x, j) => (
            <span key={x}>
              {j > 0 && " → "}
              <b>{x}</b>
            </span>
          ))}
        </div>
        <p>{question}</p>
        {choices.map((c, j) => (
          <button
            key={c}
            aria-pressed={pick === j}
            onClick={() => {
              P(j);
              if (j === answer) {
                const values = [...new Set([...done, String(i)])];
                D(values);
                safeStorage.set(key, values.join());
                W(safeStorage.get(key) !== values.join());
              }
            }}
          >
            {c}
          </button>
        ))}
        <details>
          <summary>Hint</summary>
          {hint}
        </details>
        <p role="status">
          {pick !== -1 &&
            (pick === answer ? "Correct. " + why : "Try again. " + hint)}
        </p>
        {warn && <p>Progress is available for this session only.</p>}
        <div className="line">
          <button onClick={() => P(-1)}>Retry exercise</button>
          {done.includes(String(i)) && <button onClick={()=>{
            if(!window.confirm("Clear completion for this decision only?")) return;
            const next=done.filter(n=>n!==String(i));
            safeStorage.set(key,next.join());
            W(safeStorage.get(key)!==next.join());
            D(next);P(-1);
          }}>Reset decision</button>}
          <a href={url("learn", f)} className="external">
            Explore {names[f]} →
          </a>
        </div>
      </article>
    </section>
  );
}
