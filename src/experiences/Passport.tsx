import {CasePin} from "@/academic/campus/CasePin"
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, FileCheck2, FolderOpen, ShieldCheck, Plus } from "lucide-react";
import { editions, names } from "@/academic/console/editions";
import { assessment, workspace } from "@/academic/hybrid/Desk";
import { records, freshness } from "./evidence";
import { legacy, inventory, reviewSchema, today, state, migrate, empty, type Review } from "./passportModel";
import { useLocal, read, csv, download } from "./storage";
import { indexOf } from "./ui";

export default function Passport() {
  const [params] = useSearchParams();
  const { value, save, message } = useLocal(
    "passport-v2",
    inventory,
    migrate(
      read(
        "passport",
        legacy,
        records.map(() => null),
      ),
    ),
  );
  const initial = indexOf(params.get("category"), records.length);
  const [item, edit] = useState<Review>(
    () => value.items.find((r) => r.id === empty(initial).id) ?? empty(initial),
  );
  const [dirty, flag] = useState(false),
    [filter, find] = useState(""),
    [status, show] = useState("All"),
    [error, warn] = useState(""),
    [target, focus] = useState(0);
  const all = [
    ...records.map((_, i) => value.items.find((r) => r.id === "EV-0" + (i + 1)) ?? empty(i)),
    ...value.items.filter((v) => !records.some((_, i) => v.id === "EV-0" + (i + 1))),
  ];
  const shown = all.filter(
    (r) =>
      (status === "All" || state(r) === status) &&
      [r.id, r.title, r.reference, r.owner, r.source, r.kind]
        .join(" ")
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
  );
  const current = all.filter((r) => state(r) === "In date");
  const category = records[item.category],
    saved = value.items.some((r) => r.id === item.id);
  const [standard, code, why] = category.links[target];
  const [prior,remember]=useState<Review>();
  function patch(fields: Partial<Review>) {
    remember(item);
    edit({ ...item, ...fields });
    flag(true);
    warn("");
  }
  function select(r: Review, force = false) {
    if (!force && dirty && !confirm("Discard unsaved edits?")) return;
    edit(r);
    focus(0);
    flag(false);
    warn("");
  }
  function commit() {
    const parsed = reviewSchema.safeParse(item);
    if (!parsed.success)
      return warn("Enter the required details and check the observation and review dates.");
    const next = { ...value, items: [...value.items.filter((r) => r.id !== item.id), parsed.data] };
    if (!inventory.safeParse(next).success)
      return warn("Inventory limit reached. Export or remove a record first.");
    save(next);
    select(parsed.data, true);
  }
  async function restore(f: File) {
    try {
      if (f.size > 3000000) throw Error();
      const next = inventory.parse(JSON.parse(await f.text()));
      if (confirm("Replace the current inventory and draft with " + next.items.length + " local records?")) {
        save(next);
        select(next.items[0] ?? empty(0), true);
        show("All");
        find("");
      }
    } catch {
      warn("Invalid backup. Select a valid X1 Passport v2 JSON file up to 3 MB. Nothing was replaced.");
    }
  }
  function exportCSV() {
    const rows = all.flatMap((r) =>
      (r.mapped.length ? r.mapped : [-1]).map((i) => {
        const rec = records[r.category],
          link = rec.links[i];
        return [
          rec.title,
          r.reference,
          r.owner,
          r.scope,
          r.review,
          r.due,
          state(r),
          link ? editions[link[0]].edition : "",
          link?.[1] ?? "",
          link?.[2] ?? "",
          rec.need,
          rec.limit,
          r.id,
          r.title,
          r.kind,
          r.source,
          r.finding,
          r.confidence,
          r.notes,
        ];
      }),
    );
    csv("inventory", [
      [
        "Category",
        "Reference",
        "Owner",
        "Scope",
        "Reviewed UTC",
        "Due UTC",
        "State",
        "Edition",
        "Control",
        "Rationale",
        "Request",
        "Limitation",
        "ID",
        "Title",
        "Type",
        "Source",
        "Review",
        "Confidence",
        "Notes",
      ],
      ...rows,
    ]);
  }
  return (
    <>
    <CasePin step={5} body={saved&&!dirty&&!message.includes("unavailable")?[item.id,item.reference,item.scope,item.finding,item.review].join(" · "):""}/>
      <div className="xp-split hx-passport">
        <aside className="hx-box hx-pad">
          <h2>
            <FolderOpen />
            Evidence list
          </h2>
          <p>
            Fictional records only. Saved on this device when storage is available. No uploads or cloud sync.
          </p>
          <input
            type="search"
            placeholder="Find evidence…"
            aria-label="Find evidence"
            value={filter}
            onChange={(e) => find(e.target.value)}
          />
          <select aria-label="Review status filter" value={status} onChange={(e) => show(e.target.value)}>
            {["All", "In date", "Review due", "Conflicting", "Missing"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <div className="hx-list">
            {shown.map((v) => (
              <button key={v.id} aria-pressed={v.id === item.id} onClick={() => select(v)}>
                {v.title}
                <small>
                  {v.id} · {state(v)}
                </small>
              </button>
            ))}
            {!shown.length && (
              <button
                onClick={() => {
                  find("");
                  show("All");
                }}
              >
                No results · Clear filters
              </button>
            )}
          </div>
          <button
            className="hx-btn"
            onClick={() => select(empty(item.category, "EV-" + crypto.randomUUID().toUpperCase()))}
          >
            <Plus />
            New record
          </button>
          <p>
            {current.length} of {all.length} in date · {current.reduce((sum, r) => sum + r.mapped.length, 0)}{" "}
            potential links · {all.length - current.length} missing, conflicting or due
          </p>
        </aside>
        <div className="hx-stack">
          <section className="hx-pass-map hx-box hx-pad">
            <div className="hx-paper" draggable onDragStart={e=>e.dataTransfer.setData("application/x-x1-record",item.id)}>
              <div className="hx-caption">
                <FileCheck2 /> Evidence · {item.id}
              </div>
              <h2>{item.title || "Untitled record"}</h2>
              <p>{item.scope || category.need}</p>
              <strong>{state(item)}</strong> · {item.due ? "Review by " + item.due : "No review date"}
              <p>{item.reference || "Awaiting reference"}</p>
            </div>
            <div className="hx-branches">
              <p>Drag this record to a removed link to restore it, or select the reference and choose Restore mapping. Evaluate each link separately.</p>
              {dirty&&prior?.id===item.id&&<button onClick={()=>{edit(prior);remember(undefined);warn("")}}>Undo record edit</button>}
              {category.links.map(([k, ref], i) => (
                <button key={k} aria-pressed={i === target} onClick={() => focus(i)} onDragOver={e=>e.preventDefault()}
                onDrop={e=>{
                  e.preventDefault();
                  if(e.dataTransfer.getData("application/x-x1-record")!==item.id)return;
                  focus(i);
                  if(!item.mapped.includes(i))patch({mapped:[...item.mapped,i]});
                }}>
                  <ShieldCheck />
                  {names[k]} · {ref}
                  {!item.mapped.includes(i) && " · Removed"}
                </button>
              ))}
            </div>
          </section>
          <section className="hx-box hx-pad">
            <h2>
              Candidate relationships · {item.mapped.length} of {category.links.length}
            </h2>
            <p>
              {code} ·{" "}
              <a href={editions[standard].sources[0][1]} target="_blank" rel="noreferrer">
                {editions[standard].edition} <ArrowUpRight style={{ display: "inline" }} />
              </a>
            </p>
            <p>
              {why} {category.limit} Review dates and candidate links alone cannot establish assurance or
              equivalence.
            </p>
            {dirty && <p>Draft only. Save the record before opening a workspace.</p>}
            <div className="hx-actions">
              <button
                onClick={() =>
                  patch({
                    mapped: item.mapped.includes(target)
                      ? item.mapped.filter((i) => i !== target)
                      : [...item.mapped, target],
                  })
                }
              >
                {item.mapped.includes(target) ? "Remove mapping" : "Restore mapping"}
              </button>
              <Link to={assessment(standard, code)}>Assessment →</Link>
              <Link to={workspace(standard, "assurance")}>Assurance Studio →</Link>
              <Link to={workspace(standard, "planner")}>Implementation plan →</Link>
            </div>
          </section>
          <form
            className="hx-box hx-pad"
            onSubmit={(e) => {
              e.preventDefault();
              commit();
            }}
          >
            <div className="hx-actions">
              <h2>Review record</h2>
              <button
                type="button"
                onClick={() =>
                  patch({
                    reference: "Example · SIM-0" + (item.category + 1),
                    owner: "Example service lead",
                    scope: "Fictional Region A",
                    source: "Exercise workbook",
                    review: today(-14),
                    due: today(16),
                    confidence: "Medium",
                    finding: "Reviewed",
                  })
                }
              >
                Fill fictional example
              </button>
            </div>
            <div className="hx-fields">
              <label>
                Evidence category
                <select
                  value={item.category}
                  disabled={records.some((_, i) => item.id === empty(i).id)}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    focus(0);
                    const r = empty(n);
                    patch({ category: n, title: r.title, kind: r.kind, mapped: r.mapped });
                  }}
                >
                  {records.map((r, i) => (
                    <option key={i} value={i}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </label>
              {(["title", "reference", "owner", "scope", "kind", "source", "review", "due"] as const).map(
                (k, i) => (
                  <label key={k}>
                    {
                      [
                        "Title",
                        "Reference",
                        "Owner",
                        "Scope",
                        "Type",
                        "Source / provenance",
                        "Reviewed (UTC)",
                        "Next review (UTC)",
                      ][i]
                    }
                    <input
                      type={i >= 6 ? "date" : "text"}
                      max={k === "review" ? today() : undefined}
                      maxLength={90}
                      required={k !== "owner"}
                      value={item[k]}
                      placeholder={k === "owner" ? "Optional" : undefined}
                      onChange={(e) => patch({ [k]: e.target.value })}
                    />
                  </label>
                ),
              )}
              <label>
                Confidence
                <select
                  value={item.confidence}
                  onChange={(e) => patch({ confidence: e.target.value as Review["confidence"] })}
                >
                  {["Low", "Medium", "High"].map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
              <label>
                Review finding
                <select
                  value={item.finding}
                  onChange={(e) => patch({ finding: e.target.value as Review["finding"] })}
                >
                  {["Unreviewed", "Reviewed", "Conflicting", "Missing"].map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Reviewer notes
              <textarea
                value={item.notes}
                maxLength={1500}
                onChange={(e) => patch({ notes: e.target.value })}
              />
            </label>
            {freshness(item.review, item.due, today()) === "Invalid dates" && (
              <p role="alert">Use a past or current review and a later due date.</p>
            )}
            {error && <p role="alert">{error}</p>}
            <div className="hx-actions">
              <button className="hx-btn primary" type="submit">
                Save record
              </button>
              <button
                type="button"
                disabled={!saved && !dirty}
                onClick={() => {
                  if (confirm("Clear this record and all its mappings?")) {
                    save({ ...value, items: value.items.filter((v) => v.id !== item.id) });
                    select(
                      all.find((a) => a.id === empty(item.category).id && a.id !== item.id) ??
                        empty(item.category),
                      true,
                    );
                  }
                }}
              >
                Clear record
              </button>
              <span role="status">{dirty ? "Unsaved changes" : message}</span>
            </div>
          </form>
        </div>
      </div>
      <div className="hx-actions">
        <button onClick={exportCSV}>Evidence inventory CSV</button>
        <button
          onClick={() =>
            download(
              "review.txt",
              [
                "X1 · Review as of " + today(),
                "Potential relevance only. Verify each control independently.",
                ...all.map((v) =>
                  [
                    v.title,
                    state(v),
                    v.owner,
                    v.due,
                    records[v.category].need,
                    records[v.category].limit,
                    v.notes,
                  ]
                    .filter(Boolean)
                    .join(" · "),
                ),
              ].join("\n\n"),
            )
          }
        >
          Review summary
        </button>
        <button onClick={() => download("passport.json", JSON.stringify(value, null, 2), "application/json")}>
          Export backup
        </button>
        <label>
          Import backup
          <input
            type="file"
            accept=".json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void restore(f);
              e.target.value = "";
            }}
          />
        </label>
        <button
          onClick={() => {
            if (
              confirm(
                "Reset all Passport records on this device? The original pre-upgrade copy, if any, stays untouched.",
              )
            ) {
              save({ version: 2, items: [] });
              select(empty(0), true);
              show("All");
              find("");
            }
          }}
        >
          Reset inventory
        </button>
      </div>
    </>
  );
}
