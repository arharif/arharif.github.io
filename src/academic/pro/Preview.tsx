import { useRef } from "react";
import { ArrowRight, Presentation, X } from "lucide-react";
import { names, editions, type Framework } from "../console/editions";
import { Diagram } from "./Library";
import { url, External } from "./shared";
export const questions: Record<Framework, string> = {
  "nist-csf-2":
    "Which critical service needs a different target Profile, and who accepts the remaining risk?",
  "iso-27001":
    "Which risks drive our Statement of Applicability, and who approves exclusions?",
  "pci-dss":
    "Which systems can affect the cardholder data environment, even without storing card data?",
  "nist-800-53":
    "Which system impact level and tailoring decisions justify our control selection?",
  dora: "Can we maintain critical or important functions if an ICT provider fails?",
  gdpr: "Can we justify each purpose, lawful basis and retention period to the people concerned?",
  "eu-ai-act":
    "Which role do we perform for this system, and which obligations apply at the decision date?",
  "nist-ai-rmf": "Which harms would cause us to suspend this use of AI?",
  "iso-22301":
    "Which activity must return first, at what capacity and within what time?",
  itgc: "Which automated financial assertion depends on this access or change control?",
  "soc-2":
    "What service commitments, system boundaries and criteria will the report address?",
};
export function Preview({ f }: { f: Framework }) {
  const ref = useRef<HTMLDialogElement>(null),
    e = editions[f];
  return (
    <>
      <button
        className="peek"
        aria-label={"Preview " + names[f]}
        onClick={() => ref.current?.showModal()}
      >
        Preview <ArrowRight />
      </button>
      <dialog
        ref={ref}
        className="brief-preview"
        aria-label={names[f] + " preview"}
      >
        {/* The native modal keeps focus within the panel and restores it on close. */}
        <div className="line spread">
          <h2>{names[f]}</h2>
          <button
            aria-label="Close preview"
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
        </div>
        <small>{e.edition}</small>
        <div className="illustration">
          <Diagram f={f} />
        </div>
        <h3>Where it applies</h3>
        <p>{e.application}</p>
        <h3>Decision for leadership</h3>
        <p>{questions[f]}</p>
        <a className="btn primary" href={url("learn", f)}>
          Learn & scope <ArrowRight />
        </a>
        <a className="btn" href={url("executive", f)}>
          <Presentation /> Executive overview
        </a>
        <a className="btn" href={url("assess", f)}>
          Start assessment
        </a>
        <h3>Publisher references</h3>
        {e.sources.map(([n, h]) => (
          <External href={h} key={h}>
            {n}
          </External>
        ))}
      </dialog>
    </>
  );
}
