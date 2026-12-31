import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { publicCatalogue } from "@/lib/cms";
import { readerPath } from "@/lib/articlePath";
import { useLocal } from "./storage";
import { useFinish } from "./Progress";
import { shows } from "./exhibitions";
import { indexOf, Picker } from "./ui";
export default function Gallery({ debate = false }: { debate?: boolean }) {
  const [params, change] = useSearchParams();
  const id = indexOf(params.get("id"), shows.length);
  const s = shows[id];
  const [related, set] = useState<{ slug: string; title: string }[]>([]);
  useEffect(() => {
    let active = true;
    set([]);
    publicCatalogue()
      .then(({ rows }) => {
        if (active)
          set(
            rows
              .filter((r) => r.status === "published" && r.contentType !== "game" && s.match.test(r.title))
              .slice(0, 3),
          );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [s]);
  function select(i: number) {
    const p = new URLSearchParams(params);
    p.set("id", String(i));
    change(p);
  }
  return (
    <>
      <Picker
        label={debate ? "Question" : "Exhibition"}
        items={shows.map((s) => (debate ? s.debate : s.title))}
        value={id}
        set={select}
      />
      {debate ? <Debate key={id} id={id} /> : <Exhibition key={id} id={id} />}
      <div className="xp-split xp-more">
        <section>
          <h3>Further exploration</h3>
          <a href={"https://doi.org/" + s.doi}>{s.source} ↗</a>
          <br />
          <a href={"https://plato.stanford.edu/entries/" + s.philosophy + "/"}>
            Stanford Encyclopedia of Philosophy · {s.philosophy.replace(/-/g, " ")} ↗
          </a>
          <p>
            <Link to={(debate ? "/idea-museum" : "/counterargument") + "?id=" + id}>
              {debate ? s.title : s.debate} →
            </Link>
          </p>
          <Link
            to={
              [
                "/x1-academic/?desk=labs&item=assurance",
                "/observatory",
                "/observatory",
                "/x1-academic/?desk=labs&item=twins",
                "/x1-academic/?desk=labs&item=assurance",
                "/x1-academic/?desk=labs&item=executive",
              ][id]
            }
          >
            Try the companion exercise →
          </Link>
        </section>
        <aside>
          <h3>From Insights</h3>
          {related.map((row) => (
            <p key={row.slug}>
              <Link to={readerPath(row)}>{row.title}</Link>
            </p>
          ))}
          <Link to="/insights-innovation">Browse the article catalogue →</Link>
        </aside>
      </div>
    </>
  );
}
function Exhibition({ id }: { id: number }) {
  const { finish, notice } = useFinish("Think", id);
  const bookmark = useLocal("chapter:" + id, z.number().int().min(-1).max(2), -1);
  const [chapter, go] = useState(Math.max(0, bookmark.value));
  function turn(i: number) {
    go(i);
    if (bookmark.value >= 0) bookmark.save(i);
  }
  const [complete, mark] = useState(false);
  const s = shows[id],
    [title, body] = s.chapters[chapter];
  return (
    <>
      <div className="xp-split xp-exhibit">
        <img src={"/art/museum/" + id + ".webp"} alt={s.alt} width="506" height="506" />
        <section aria-live="polite">
          <div className="xp-label">
            Gallery 0{id + 1} / Chapter 0{chapter + 1} of 03
          </div>
          <h2>{s.title}</h2>
          <h3>{title}</h3>
          <p>{body}</p>
          {chapter === 2 && <blockquote>{s.question}</blockquote>}
          <div className="xp-row">
            <button disabled={!chapter} onClick={() => turn(chapter - 1)}>
              Previous
            </button>
            {chapter < 2 ? (
              <button onClick={() => turn(chapter + 1)}>Next chapter →</button>
            ) : (
              <button
                disabled={complete}
                onClick={() => {
                  mark(true);
                  if (bookmark.value >= 0) bookmark.save(-1);
                  finish();
                }}
              >
                {complete ? "Exhibition complete" : "Finish exhibition"}
              </button>
            )}
          </div>
          {!complete && (
            <label>
              <input
                type="checkbox"
                checked={bookmark.value >= 0}
                onChange={(e) => bookmark.save(e.target.checked ? chapter : -1)}
              />{" "}
              Remember this chapter on this device
            </label>
          )}
          {bookmark.message.startsWith("Storage") && <p role="status">{bookmark.message}</p>}
          {notice}
        </section>
      </div>
    </>
  );
}
function Debate({ id }: { id: number }) {
  const s = shows[id];
  const note = useLocal("reflection:" + id, z.string().max(3000), "");
  const [draft, set] = useState(note.value);
  return (
    <>
      <h2>{s.debate}</h2>
      <div className="xp-split">
        {s.cases.map(([claim, evidence, assumption], i) => (
          <section className="xp-panel" key={claim}>
            <div className="xp-label">{i ? "Counterargument" : "Opening claim"}</div>
            <h3>{claim}</h3>
            <b>Evidence and reasoning</b>
            <p>{evidence}</p>
            <b>Assumptions and limits</b>
            <p>{assumption}</p>
          </section>
        ))}
      </div>
      <blockquote>{s.limit}</blockquote>
      <label>
        {s.question}{" "}
        <textarea rows={4} maxLength={3000} value={draft} onChange={(e) => set(e.target.value)} />
      </label>
      <small>
        Optional local note · Visible on this device. Avoid personal or confidential details. Unsaved edits
        are lost when you leave this question.
      </small>
      <div className="xp-row">
        <button onClick={() => note.save(draft)}>Save reflection</button>
        <button
          onClick={() => {
            set("");
            note.save("");
          }}
        >
          Erase reflection
        </button>
      </div>
      <p role="status">{draft === note.value ? note.message : "Unsaved changes"}</p>
    </>
  );
}
