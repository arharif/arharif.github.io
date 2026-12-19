import { useState } from "react";
import { Link } from "react-router-dom";
import { z } from "@/academic/studio/schema";
import { editions, names } from "@/academic/console/editions";
import { freshness, records } from "./evidence";
import { useLocal, csv, download } from "./storage";
import { Metrics, Picker } from "./ui";
const field = z.string().trim().min(1).max(90);
const schema = z.object({
  reference: field,
  owner: field,
  scope: field,
  review: z.iso.date(),
  due: z.iso.date(),
});
const blank = { reference: "", owner: "", scope: "", review: "", due: "" };
const list = z.array(schema.nullable()).length(records.length);
function utc(days = 0) {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
}
export default function Passport() {
  const [id, pick] = useState(0);
  const { value, save, message } = useLocal(
    "passport",
    list,
    records.map(() => null),
  );
  const status = value.map((v) => freshness(v?.review ?? "", v?.due ?? "", utc()));
  const count = status.filter((s) => s === "In date").length;
  const rows = records.flatMap((r, i) =>
    r.links.map(([standard, ref, why]) => {
      const item = value[i] ?? blank;
      return [
        r.title,
        item.reference,
        item.owner,
        item.scope,
        item.review,
        item.due,
        status[i],
        editions[standard].edition,
        ref,
        why,
        r.need,
        r.limit,
      ];
    }),
  );
  return (
    <>
      <Metrics
        items={[
          ["In date", count + " / 4"],
          [
            "Potential links",
            records.reduce((n, r, i) => n + (status[i] === "In date" ? r.links.length : 0), 0),
          ],
          ["Missing or due", records.length - count],
        ]}
      />
      <Picker
        label="Evidence category"
        items={records.map((r, i) => r.title + " · " + status[i])}
        value={id}
        set={pick}
      />
      <Editor
        key={id}
        id={id}
        initial={value[id] ?? blank}
        commit={(item) => save(value.map((v, i) => (i === id ? item : v)))}
      />
      <p role="status">{message}</p>
      <div className="xp-row">
        <button
          onClick={() =>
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
              ],
              ...rows,
            ])
          }
        >
          Evidence inventory CSV
        </button>
        <button
          onClick={() =>
            download(
              "review.txt",
              [
                "X1 • Review as of " + utc(),
                "Potential relevance only. Verify each control independently.",
                ...records.map((r, i) =>
                  [r.title, status[i], value[i]?.owner, value[i]?.due, r.need, r.limit]
                    .filter(Boolean)
                    .join(" · "),
                ),
              ].join("\n\n"),
            )
          }
        >
          Review summary
        </button>
      </div>
    </>
  );
}
function Editor({
  id,
  initial,
  commit,
}: {
  id: number;
  initial: typeof blank;
  commit: (item: typeof blank | null) => boolean;
}) {
  const record = records[id];
  const [item, edit] = useState(initial),
    [target, set] = useState(0);
  const [standard, ref, why] = record.links[target];
  const status = freshness(item.review, item.due, utc());
  return (
    <div className="xp-split">
      <form
        className="xp-panel"
        onSubmit={(e) => {
          e.preventDefault();
          if (status !== "Invalid dates") commit(item);
        }}
      >
        <h2>Review record</h2>
        <p>
          One record per category, stored locally. Use fictional aliases only. No files or confidential data.
          Save before switching.
        </p>
        <button
          type="button"
          onClick={() =>
            edit({
              reference: "Example · SIM-0" + (id + 1),
              owner: "Example service lead",
              scope: "Fictional Region A",
              review: utc(-14),
              due: utc(16),
            })
          }
        >
          Fill fictional example
        </button>
        {(["reference", "owner", "scope", "review", "due"] as const).map((k, i) => (
          <label key={k}>
            {["Reference", "Owner", "Scope", "Reviewed (UTC)", "Next review (UTC)"][i]}
            <input
              required
              maxLength={90}
              type={i > 2 ? "date" : "text"}
              max={k === "review" ? utc() : undefined}
              value={item[k]}
              onChange={(e) => edit({ ...item, [k]: e.target.value })}
            />
          </label>
        ))}
        {status === "Invalid dates" && <p role="alert">Use a past or current review and a later due date.</p>}
        <div className="xp-row">
          <button type="submit">Save record</button>
          <button
            type="button"
            onClick={() => {
              edit(blank);
              commit(null);
            }}
          >
            Clear record
          </button>
        </div>
      </form>
      <section>
        <div className="xp-label">Candidate relationships</div>
        <h2>{record.title}</h2>
        <p>{record.need}</p>
        <div className="xp-tree">
          {record.links.map(([k, code], i) => (
            <button key={k} aria-pressed={i === target} onClick={() => set(i)}>
              {names[k]} · {code}
            </button>
          ))}
        </div>
        <h3>
          {ref} · <a href={editions[standard].sources[0][1]}>{editions[standard].edition} ↗</a>
        </h3>
        <p>
          {why} {record.limit}
        </p>
        <p>
          These X1 interpretations suggest possible evidence. Dates only track review windows. Check
          applicability and operating effectiveness separately. No equivalence or assurance is implied.
        </p>
        <div className="xp-row">
          <Link to={"/x1-academic/assess-simulate?standard=" + standard + "&view=profile"}>Assessment →</Link>
          <Link to={"/x1-academic/implement-plan?standard=" + standard + "&view=planner"}>
            Implementation plan →
          </Link>
        </div>
      </section>
    </div>
  );
}
