import { useState } from "react";
import type { Report } from "./intelligence";
import { validDate, type Values } from "./methods";
import { useDesk } from "./shared";

type Actions = Report["actions"];
// Group by the complete path. The lowest reference is a deterministic anchor
// for predecessor links, even when priorities or sort order change.
export function ProjectBoard({
  actions,
  visible,
  l,
}: {
  actions: Actions;
  visible: Actions;
  l: Report["l"];
}) {
  const { p, update, link } = useDesk();
  const [error, warn] = useState("");
  const [selected, pick] = useState("");
  const [undo, remember] = useState<{
    previous: Record<string, Values>;
    saved: string;
  }>();
  const projects = new Map<string, Actions>();
  for (const a of actions) {
    if (!a.v.deliveryProject?.trim()) continue;
    const key = JSON.stringify([
      a.v.programme,
      a.v.initiative,
      a.v.deliveryProject,
    ]);
    if (!projects.has(key)) projects.set(key, []);
    projects.get(key)!.push(a);
  }
  const rows = Array.from(projects.values(), (items) => {
    const first = [...items].sort((a, b) => a.id.localeCompare(b.id))[0];
    const { id, v } = first;
    const start =
      v.projectStart ||
      items
        .map((a) => a.v.start)
        .filter(validDate)
        .sort()[0] ||
      "";
    const due =
      v.projectDue ||
      items
        .map((a) => a.v.due)
        .filter(validDate)
        .sort()
        .pop() ||
      "";
    const open = items.filter((a) => a.open);
    const status = !open.length
      ? "Validated"
      : open.some((a) => a.v.blocked === "Yes") || v.projectStatus === "Blocked"
        ? "Blocked"
        : v.projectStatus ||
          (open.some((a) => a.v.progress === "In progress")
            ? "Delivering"
            : "Planned");
    return {
      id,
      v,
      items,
      open,
      start,
      due,
      status,
      after: v.projectAfter || "",
    };
  });
  const included = rows.filter((r) => r.items.some((a) => visible.includes(a)));
  const current = included.find((r) => r.id === selected) || included[0];
  if (!current) return null;
  const find = (id: string) =>
    rows.find((r) => r.items.some((a) => a.id === id));
  const needsReview = (r: typeof current) => {
    const prev = find(r.after);
    return (
      (r.after && (!prev || !prev.due || prev.due >= r.start)) ||
      r.items.some(
        (a) =>
          (a.v.start && a.v.start < r.start) || (a.v.due && a.v.due > r.due),
      )
    );
  };
  const { v, start, due, after, items } = current;
  function save(form: HTMLFormElement) {
    const data = Object.fromEntries(new FormData(form)) as Record<
      string,
      string
    >;
    const { projectStart: s, projectDue: d, projectAfter: pred } = data;
    if (!data.projectLead.trim() || !validDate(s) || !validDate(d) || s > d)
      return warn("Enter an owner and an ordered delivery window.");
    if (
      items.some(
        (a) => (a.v.start && s > a.v.start) || (a.v.due && d < a.v.due),
      )
    )
      return warn("Include all dated actions in this delivery window.");
    const visited = new Set([current.id]);
    let cursor = pred;
    while (cursor) {
      const parent = find(cursor);
      if (!parent) return warn("Resolve the missing predecessor.");
      if (visited.has(parent.id)) return warn("Circular project dependency.");
      visited.add(parent.id);
      if (cursor === pred && (!parent.due || parent.due >= s))
        return warn("The predecessor must finish before this project starts.");
      cursor = parent.after;
    }
    if (
      rows.some((r) => find(r.after) === current && (!r.start || d >= r.start))
    )
      return warn("A successor starts before this project finishes.");
    const entries = { ...l.entries };
    for (const item of items) entries[item.id] = { ...item.v, ...data };
    remember({ previous: l.entries, saved: JSON.stringify(entries) });
    update({ findings: { ...l, entries } });
    warn("");
  }
  return (
    <details className="project-board">
      <summary>Project board · {included.length} delivery projects</summary>
      <p>
        Projects matching the filters include their full action sets. Windows
        default to recorded action dates. Validation requires closure of every
        linked finding.
      </p>
      <div className="v7-summary">
        {["Planned", "Delivering", "Blocked", "Validated"].map((stage) => {
          const list = included.filter((r) => r.status === stage);
          return (
            <div key={stage}>
              <strong>
                {stage} · {list.length}
              </strong>
              {list.map((r) => (
                <p key={r.id}>
                  <button
                    type="button"
                    aria-pressed={r === current}
                    onClick={() => {
                      pick(r.id);
                      warn("");
                    }}
                  >
                    {r.v.deliveryProject}
                    {needsReview(r) ? " · Review dates" : ""}
                  </button>
                </p>
              ))}
            </div>
          );
        })}
      </div>
      <h3>
        {v.programme} → {v.initiative} → {v.deliveryProject}
      </h3>
      <p>
        {items.length - current.open.length} / {items.length} validated ·{" "}
        {v.projectLead || v.owner || "Unassigned"} · {start || "Undated"} –{" "}
        {due || "Undated"}
      </p>
      {after && (
        <p>
          Predecessor · {find(after)?.v.deliveryProject || "Missing"} ·{" "}
          {find(after)?.status || "Review"}
        </p>
      )}
      {items.map((a) => (
        <a key={a.id} className="external" href={link("assess", a.id)}>
          {a.id} · {a.open ? "Review action" : "Inspect closure"}
        </a>
      ))}
      <form
        key={JSON.stringify([
          current.id,
          start,
          due,
          v.projectLead,
          v.projectStatus,
          after,
        ])}
        onSubmit={(e) => {
          e.preventDefault();
          save(e.currentTarget);
        }}
      >
        <fieldset
          className="formgrid"
          disabled={!!p.caseDate || !current.open.length}
        >
          <label>
            Project lead
            <input
              required
              name="projectLead"
              defaultValue={v.projectLead || v.owner || ""}
              maxLength={180}
            />
          </label>
          <label>
            Project start
            <input
              required
              type="date"
              name="projectStart"
              defaultValue={start}
            />
          </label>
          <label>
            Project finish
            <input required type="date" name="projectDue" defaultValue={due} />
          </label>
          <label>
            Delivery stage
            <select
              name="projectStatus"
              defaultValue={v.projectStatus || current.status}
            >
              <option>Planned</option>
              <option>Delivering</option>
              <option>Blocked</option>
            </select>
          </label>
          <label>
            Predecessor project
            <select name="projectAfter" defaultValue={find(after)?.id || ""}>
              <option value="">None</option>
              {rows
                .filter((r) => r !== current)
                .map((r) => (
                  <option value={r.id} key={r.id}>
                    {r.v.initiative} · {r.v.deliveryProject} ({r.id})
                  </option>
                ))}
            </select>
          </label>
          <button className="btn" type="submit">
            Save project schedule
          </button>
        </fieldset>
      </form>
      {error && <p role="alert">{error}</p>}
      {!p.caseDate && undo && undo.saved === JSON.stringify(l.entries) && (
        <div role="status">
          Project schedule updated.{" "}
          <button
            type="button"
            onClick={() => {
              update({ findings: { ...l, entries: undo.previous } });
              remember(undefined);
              warn("");
            }}
          >
            Undo schedule
          </button>
        </div>
      )}
      <small>
        Action blockers take precedence over the planned stage. Review
        dependencies after reassignment. Project edits leave test results and
        approvals unchanged.
      </small>
    </details>
  );
}
