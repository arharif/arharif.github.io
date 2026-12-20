import { catalogue } from "../console/catalogue";
import { useState } from "react";
import { useDesk, Title, Field, Chip, save } from "./shared";
import { stats } from "../console/project";
import { today } from "../studio/model";
import { professional, type Proof } from "./engine";
import { ArrowRight, Plus } from "lucide-react";
function Extract({ e }: { e: Proof }) {
  const i = e.extract.indexOf(e.match);
  return (
    <blockquote>
      {e.extract.slice(0, i)}
      <mark>{e.match}</mark>
      {e.extract.slice(i + e.match.length)}
    </blockquote>
  );
}
export function Evidence() {
  const { p, item, pro, link, edit, status, binding, classic } = useDesk(),
    rows = stats(p).applicable;
  const [id, set] = useState(item),
    [index, I] = useState(-1),
    [draft, D] = useState<Proof>(),
    [error, E] = useState("");
  const r = rows.find((r) => r.id === id) ?? rows[0];
  if (!r)
    return (
      <a className="btn" href={link("scope")}>
        Review empty scope
      </a>
    );
  const versions = pro.proofs.filter((e) => e.control === r.id),
    e = versions[index] ?? versions.at(-1),
    state = status(r.id),
    training = pro.training.filter((t) => t.control === r.id);
  const add = () => {
    D({
      control: r.id,
      source: "",
      author: "",
      claim: r.title,
      extract: "",
      match: "",
      procedure: "",
      observed: "",
      reviewer: "",
      date: today(),
      expiry: "",
      binding: binding(r.id),
      result: "Pending",
    });
    E("");
  };
  const submit = () => {
    if (!draft) return;
    const result = professional.safeParse({
      ...pro,
      proofs: [...pro.proofs, draft],
    });
    if (!result.success || draft.date !== today() || draft.expiry < today())
      return E(
        "Complete all fields. Match an exact passage, set a valid expiry and use a different reviewer for support. Limit 400 records.",
      );
    edit({ proofs: result.data.proofs });
    D(undefined);
    I(-1);
    E("");
  };
  return (
    <>
      <Title
        title="Evidence & assurance"
        sub="Trace a claim from its source through testing and review."
      >
        <a className="btn" href="/evidence-passport/">
          Evidence Passport
        </a>
        <button
          onClick={() =>
            save("workpapers", {
              project: p.name,
              framework: p.framework,
              proofs: pro.proofs,
              training: pro.training,
            })
          }
        >
          Export records
        </button>
        <button className="primary" disabled={!!draft} onClick={add}>
          <Plus /> Add evidence
        </button>
      </Title>
      <label>
        Applicable reference
        <select
          disabled={!!draft}
          value={r.id}
          onChange={(ev) => {
            set(ev.target.value);
            I(-1);
          }}
        >
          {rows.map((a) => (
            <option key={a.id} value={a.id}>
              {a.id} · {a.title}
            </option>
          ))}
        </select>
      </label>
      <div className="grid wide">
        <section className="panel">
          <h2>Evidence chain</h2>
          <div className="chain proof">
            {[r.id, e?.claim, e?.source, e?.procedure, state].map((v, i) => (
              <div key={i}>
                <b>
                  {
                    [
                      "Outcome",
                      "Claim",
                      "Evidence",
                      "Test",
                      "Current decision",
                    ][i]
                  }
                </b>
                {v || "Pending"}
                {i < 4 && <ArrowRight />}
              </div>
            ))}
          </div>
          <h3>Evidence extract</h3>
          {e ? (
            <>
              <Extract e={e} />
              <p>Observed · {e.observed}</p>
              <p>Recorded decision · {e.result}</p>
            </>
          ) : (
            <p>
              {
                catalogue(p.framework).items.find((a) => a.id === r.id)
                  ?.evidence
              }
            </p>
          )}
          <a className="external" href={link("assess", r.id)}>
            Inspect rating and rationale →
          </a>
        </section>
        <aside className="panel">
          <h2>Provenance</h2>
          <Chip value={state} />
          <p>{e ? e.source + " · " + e.author : "No local review captured"}</p>
          {e && (
            <p>
              Reviewed by {e.reviewer} on {e.date} · Valid through {e.expiry}
            </p>
          )}
          <p>
            Original register status · {r.evidence}. Historical labels alone
            confer no support.
          </p>
          <a className="external" href={classic("assurance")}>
            Open Assurance Studio →
          </a>
        </aside>
      </div>
      {draft && (
        <section className="panel">
          <h2>New workpaper · {r.id}</h2>
          <p>
            Use sanitised excerpts only. Text stays in browser storage and is
            included in backups. A new review supersedes the same source and
            claim. Names are self-declared.
          </p>
          <label>
            Attach plain text excerpt · up to 3 KB
            <input
              type="file"
              accept=".txt"
              onChange={async (ev) => {
                const f = ev.target.files?.[0];
                if (!f) return;
                try {
                  if (f.size > 3000 || !f.name.toLowerCase().endsWith(".txt"))
                    throw Error();
                  const extract = new TextDecoder("utf-8", {
                    fatal: true,
                  }).decode(await f.arrayBuffer());
                  if (extract.includes("\0")) throw Error();
                  D((prev) => prev && { ...prev, source: f.name, extract });
                  E("");
                } catch {
                  E("Choose a UTF-8 .txt file under 3 KB.");
                }
              }}
            />
          </label>
          <div className="formgrid">
            {Object.entries({
              claim: "Scoped claim",
              source: "Source / record reference",
              author: "Evidence owner",
              reviewer: "Reviewer",
              extract: "Evidence extract",
              match: "Exact passage to highlight",
              procedure: "Verification procedure",
              observed: "Observation & limitations",
              expiry: "Valid through",
              result: "Decision",
            }).map(([k, name]) => (
              <Field
                key={k}
                name={name}
                value={draft[k as keyof Proof]}
                set={(v) => D({ ...draft, [k]: v })}
                max={3000}
                type={
                  k === "expiry"
                    ? "date"
                    : ["procedure", "observed", "extract", "claim"].includes(k)
                      ? "area"
                      : "text"
                }
                options={
                  k === "result"
                    ? ["Pending", "Supported", "Insufficient", "Contradicted"]
                    : undefined
                }
              />
            ))}
          </div>
          <p role="alert">{error}</p>
          <div className="line">
            <button className="primary" onClick={submit}>
              Save review
            </button>
            <button onClick={() => D(undefined)}>Cancel</button>
          </div>
        </section>
      )}
      <section className="panel">
        <h2>Workpaper history</h2>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Version / source</th>
                <th>Test</th>
                <th>Reviewer</th>
                <th>Decision at review</th>
                <th>Expiry</th>
              </tr>
            </thead>
            <tbody>
              {versions.map((v, i) => (
                <tr key={i} className={e === v ? "selected" : ""}>
                  <td>
                    <button onClick={() => I(i)}>
                      v{i + 1} · {v.source}
                    </button>
                  </td>
                  <td>{v.procedure}</td>
                  <td>{v.reviewer}</td>
                  <td>{v.result}</td>
                  <td>{v.expiry}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {e && (
          <button
            disabled={!!draft}
            onClick={() =>
              D({
                ...e,
                binding: binding(r.id),
                result: "Pending",
                date: today(),
                expiry: "",
                reviewer: "",
                observed: "",
              })
            }
          >
            Retest selected record
          </button>
        )}
        <h3>Training only · {training.length} linked exercises</h3>
        {training.map((t, i) => (
          <p key={i}>
            {t.date} · {t.log}
          </p>
        ))}
        <p>Practice records never count as verified evidence.</p>
      </section>
    </>
  );
}
