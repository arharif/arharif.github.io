import { useState } from "react";
import { useDesk } from "./shared";
import { intelligence } from "./intelligence";
import { validDate } from "./methods";
import { day } from "./engagement";
import { today } from "../studio/model";
export function Programme() {
  const { p, link, update } = useDesk(),
    { actions, l, m } = intelligence(p),
    [error, E] = useState("");
  const dated = actions.filter(
    (a) => validDate(a.v.start) && validDate(a.v.due) && a.v.start <= a.v.due,
  );
  const start = Math.min(...dated.map((a) => day(a.v.start))),
    span = Math.max(...dated.map((a) => day(a.v.due))) - start + 1;
  const status = (a: (typeof actions)[number]) =>
    !a.open
      ? "Closure recorded"
      : a.v.progress === "In progress"
        ? "In progress"
        : ["Retest", "Closed"].includes(a.v.progress)
          ? "Retest pending"
          : "Planned";
  const categories = [
    "Planned",
    "In progress",
    "Retest pending",
    "Closure recorded",
  ];
  const bucket = (s: string) =>
    s && Number.isFinite(+s) && +s >= 0
      ? +s <= 8
        ? "≤8 h"
        : +s <= 24
          ? "9–24 h"
          : ">24 h"
      : "Unknown";
  return (
    <section className="panel">
      <h2>Corrective delivery · {actions.length} actions</h2>
      <p>{m.correction}</p>
      <div className="line">
        {categories.map((c) => (
          <b key={c}>
            {c} · {actions.filter((a) => status(a) === c).length}
          </b>
        ))}
        <span>
          Blocked ·{" "}
          {actions.filter((a) => a.open && a.v.blocked === "Yes").length}
        </span>
      </div>
      <h3>Priority by effort</h3>
      <div className="register-scroll">
        <table>
          <thead>
            <tr>
              <th>Priority</th>
              {["≤8 h", "9–24 h", ">24 h", "Unknown"].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {["Critical", "High", "Routine", "Unassigned"].map((x) => (
              <tr key={x}>
                <th>{x}</th>
                {["≤8 h", "9–24 h", ">24 h", "Unknown"].map((y) => (
                  <td key={y}>
                    {
                      actions.filter(
                        (a) =>
                          (a.v.priority || "Unassigned") === x &&
                          bucket(a.v.effort) === y,
                      ).length
                    }
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>Implementation timeline</h3>
      <p>
        {dated.length} of {actions.length} actions have ordered start and due
        dates. Select a reference for ownership, blockers, approval and retest.
      </p>
      {error && <p role="alert">{error}</p>}
      <div
        className="register-scroll editable"
        tabIndex={0}
        role="region"
        aria-label="Corrective delivery"
      >
        <table>
          <thead>
            <tr>
              {[
                "Finding",
                "Owner",
                "Status",
                "Start",
                "Due",
                "Delivery window",
              ].map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {actions.map((a) => (
              <tr key={a.id}>
                <th scope="row">
                  <a className="external" href={link("assess", a.id)}>
                    {a.id}
                  </a>
                </th>
                <td>{a.v.owner || "Assign"}</td>
                <td>
                  {status(a)}
                  {a.open && a.v.blocked === "Yes" ? " · Blocked" : ""}
                  {a.open && a.v.due && a.v.due < (p.caseDate || today())
                    ? " · Overdue"
                    : ""}
                </td>
                {["start", "due"].map((k) => (
                  <td key={k}>
                    <input
                      aria-label={a.id + " action " + k}
                      type="date"
                      value={a.v[k] || ""}
                      disabled={!!p.caseDate || !a.open}
                      onChange={(e) => {
                        const record = {
                          ...a.v,
                          [k]: e.target.value,
                          action: a.v.action || m.correction,
                        };
                        if (
                          record.due &&
                          record.start &&
                          record.due < record.start
                        ) {
                          E("Due date precedes start.");
                          return;
                        }
                        E("");
                        update({
                          findings: {
                            ...l,
                            entries: { ...l.entries, [a.id]: record },
                          },
                        });
                      }}
                    />
                  </td>
                ))}
                <td style={{ minWidth: 240 }}>
                  {dated.includes(a) ? (
                    <div className="time-track">
                      <i
                        style={{
                          bottom: 14,
                          height: 12,
                          background: a.open ? "var(--accent)" : "var(--muted)",
                          left: ((day(a.v.start) - start) * 100) / span + "%",
                          width:
                            ((day(a.v.due) - day(a.v.start) + 1) * 100) / span +
                            "%",
                        }}
                      />
                    </div>
                  ) : (
                    "Unscheduled"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
