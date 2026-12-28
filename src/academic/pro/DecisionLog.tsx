import { useState } from "react";
import { today } from "../studio/model";
import { useDesk } from "./shared";
import { decisions } from "./advisory";
import type { Report } from "./intelligence";

export function DecisionLog({ report }: { report: Report }) {
  const { p, update, link } = useDesk();
  const [saved, notify] = useState("");
  const log = report.l.decisions ?? [];
  const open = report.actions.filter((r) => r.open);
  return (
    <section className="panel">
      <h2>Decision register</h2>
      <p>
        {decisions[p.framework][0]} · {decisions[p.framework][2]}
      </p>
      <p>
        Local decision notes only. Approval is self-reported and cannot close a
        finding.
      </p>
      {!p.caseDate&&<details>
        <summary>Record a management response</summary>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const fields = new FormData(event.currentTarget);
            const value = (k: string) => String(fields.get(k) ?? "").trim();
            const response = (["Requested","Approved","Deferred","Declined"] as const).find(x => x===value("response"));
            if (!response) return;
            const record = {
              at: new Date().toISOString(),
              ask: decisions[p.framework][0],
              response,
              authority: value("authority"),
              alternative: value("alternative"),
              rationale: value("rationale"),
              conditions: value("conditions"),
              due: value("due"),
              review: value("review"),
              control: value("control"),
              risk: value("risk"),
            };
            if (
              !record.authority ||
              !record.alternative ||
              !record.rationale ||
              !record.conditions ||
              record.review < record.due
            ) {
              notify(
                "Complete the decision details and schedule review on or after the due date.",
              );
              return;
            }
            update({ findings: { ...report.l, decisions: [...log, record] } });
            notify("Response recorded in this workspace.");
            event.currentTarget.reset();
          }}
        >
          <div className="formgrid">
            <label>
              Management response
              <select name="response">
                <option>Requested</option>
                <option>Approved</option>
                <option>Deferred</option>
                <option>Declined</option>
              </select>
            </label>
            <label>
              Accountable role
              <input name="authority" required maxLength={200} />
            </label>
            <label>
              Alternative considered
              <input name="alternative" required maxLength={600} />
            </label>
            <label>
              Reasons for this choice
              <input name="rationale" required maxLength={600} />
            </label>
            <label>
              Resources, constraints and residual risk
              <input name="conditions" required maxLength={600} />
            </label>
            <label>
              Decision due
              <input name="due" type="date" required defaultValue={today()} />
            </label>
            <label>
              Review on
              <input name="review" type="date" required min={today()} />
            </label>
            <label>
              Action reference
              <select name="control">
                <option value="">Whole engagement</option>
                {open.map((r) => (
                  <option key={r.id}>{r.id}</option>
                ))}
              </select>
            </label>
            <label>
              Risk ID
              <select name="risk">
                <option value="">Unlinked</option>
                {p.risks.map((r) => (
                  <option key={r.id}>{r.id}</option>
                ))}
              </select>
            </label>
          </div>
          <button className="btn" disabled={log.length >= 250}>
            Save response
          </button>
          <p role="status">{saved}</p>
        </form>
      </details>}
      {[...log].reverse().map((r) => (
        <details key={r.at}>
          <summary>
            {r.response} · {r.authority} · review {r.review}
          </summary>
          <p>
            {r.at} · {r.ask} · due {r.due}
          </p>
          <p>
            {r.rationale} · Alternative considered · {r.alternative}
          </p>
          <p>
            {r.conditions} · {r.risk || "No risk link"}
          </p>
          {r.control && <a href={link("assess", r.control)}>{r.control}</a>}
        </details>
      ))}
    </section>
  );
}
