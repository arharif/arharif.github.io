import { useState } from "react";
import { save, useDesk } from "./shared";
import { intelligence } from "./intelligence";
import type { Asset } from "./engagement";
export function Assets() {
  const { p, update, link } = useDesk(),
    rows = p.assets || [],
    { metrics: m, indexed } = intelligence(p);
  const [filter, F] = useState(""),
    [owner, O] = useState("");
  const [review, R] = useState(p.scopeReview || "");
  const invalid = rows.filter(
    (a) =>
      !a.name.trim() ||
      !a.owner.trim() ||
      !a.service.trim() ||
      a.scope === "To confirm" ||
      a.criticality === "Unrated" ||
      (a.scope === "Out of scope" && (!a.reason.trim() || !a.evidence.trim())),
  );
  const columns = [
    "service",
    "name",
    "scope",
    "owner",
    "criticality",
    "location",
    "dependency",
    "reason",
    "evidence",
  ] as const;
  const visible = rows.filter((a) => !filter || a.scope === filter);
  const patch = (assets: Asset[]) => update({ assets, scopeReview: undefined });
  return (
    <section className="panel scope-assets">
      <div className="line spread">
        <h2>Systems, services and assets</h2>
        <button
          disabled={rows.length >= 120}
          onClick={() => {
            F("");
            patch([
              ...rows,
              {
                id: crypto.randomUUID(),
                name: "",
                owner: "",
                service: "",
                scope: "To confirm",
                location: "",
                criticality: "Unrated",
                reason: "",
                dependency: "",
                evidence: "",
              },
            ]);
          }}
        >
          Add asset
        </button>
      </div>
      <p>
        Use sanitised names. Changes return affected findings to draft.
        Exclusions need a reason and a supporting reference.
      </p>
      <nav className="scope-counts" aria-label="Scope decisions">
        {["In scope","Out of scope","To confirm"].map(state=>{
          const records=rows.filter(a=>a.scope===state);
          return <button key={state} aria-pressed={filter===state} onClick={()=>F(filter===state?"":state)}>
            {state} · {records.length} / {rows.length}
            {rows.length>0 && <progress aria-hidden value={records.length} max={rows.length}/>}
          </button>
        })}
      </nav>
      <div className="line">
        <button onClick={()=>save("scope-selection",{framework:p.framework,fictional:p.demo,filter,records:visible})}>Export {visible.length} scope assets</button>
        <label>
          Filter assets
          <select value={filter} onChange={(e) => F(e.target.value)}>
            <option value="">All assets</option>
            {["In scope", "Out of scope", "To confirm"].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <label>
          Owner for visible assets
          <input
            maxLength={240}
            value={owner}
            onChange={(e) => O(e.target.value)}
          />
        </label>
        <button
          disabled={!owner.trim() || !visible.length}
          onClick={() => {
            if (
              window.confirm(
                "Assign " +
                  visible.length +
                  " assets? Findings will return to draft.",
              )
            )
              patch(
                rows.map((a) =>
                  visible.includes(a) ? { ...a, owner: owner.trim() } : a,
                ),
              );
          }}
        >
          Assign {visible.length} assets
        </button>
      </div>
      <div
        className="register-scroll editable"
        tabIndex={0}
        role="region"
        aria-label="Scope assets"
      >
        <table>
          <thead>
            <tr>
              {[
                "Service",
                "Asset",
                "Scope",
                "Owner",
                "Criticality",
                "Location / data",
                "Depends on",
                "Rationale",
                "Evidence",
                "",
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((a, i) =>
              !visible.includes(a) ? null : (
                <tr key={a.id}>
                  {columns.map((k) => {
                    const options =
                      k === "scope"
                        ? ["In scope", "Out of scope", "To confirm"]
                        : k === "criticality"
                          ? ["High", "Medium", "Low", "Unrated"]
                          : null;
                    const attrs = {
                      "aria-label": k + " for asset " + (i + 1),
                      value: a[k],
                      disabled: !!p.caseDate,
                      onChange: (
                        e: React.ChangeEvent<
                          HTMLInputElement | HTMLSelectElement
                        >,
                      ) =>
                        patch(
                          rows.map((x) =>
                            x === a ? { ...a, [k]: e.target.value } : x,
                          ),
                        ),
                    };
                    return (
                      <td key={k}>
                        {options ? (
                          <select {...attrs}>
                            {options.map((v) => (
                              <option key={v}>{v}</option>
                            ))}
                          </select>
                        ) : (
                          <input maxLength={240} {...attrs} />
                        )}
                      </td>
                    );
                  })}
                  <td>
                    <button
                      disabled={!!p.caseDate}
                      onClick={() =>
                        window.confirm("Remove this scope record?") &&
                        patch(rows.filter((x) => x !== a))
                      }
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
      <h3>Service → asset → dependency</h3>
      {rows
        .filter((x) => x.scope !== "Out of scope")
        .map((a) => (
          <div className="dep-chain" key={a.id}>
            <span>{a.service || "Service?"}</span>
            <span>
              {a.name || "Asset?"} · {a.scope}
            </span>
            <span>{a.dependency || "Unspecified"}</span>
          </div>
        ))}
      <h3>Applicability and exclusions</h3>
      <a className="external" href={link("assess")}>
        {indexed} indexed · {m.total} selected = {m.applicable} applicable +{" "}
        {m.excluded + m.na} excluded + {m.unknown} unresolved
      </a>
      <p>
        {rows.length} asset records · {invalid.length} incomplete ·{" "}
        {p.scopeReview ? "Review recorded" : "Review pending"}
      </p>
      <label>
        Review rationale
        <input
          maxLength={600}
          value={review}
          onChange={(e) => R(e.target.value)}
        />
      </label>
      <button
        disabled={
          !rows.length ||
          !!invalid.length ||
          !!m.unknown ||
          !m.applicable ||
          !review.trim() ||
          !!p.caseDate
        }
        onClick={() => update({ scopeReview: review })}
      >
        Confirm scope
      </button>
    </section>
  );
}
