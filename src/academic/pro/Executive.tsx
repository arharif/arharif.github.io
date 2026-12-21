import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Expand, Minimize } from "lucide-react";
import { catalogue, cases } from "../console/catalogue";
import { names, editions, frameworkMetadata } from "../console/editions";
import { Diagram } from "./Library";
import { useDesk, External } from "./shared";

import { questions } from "./Preview";
const slides = [
  "Purpose & scope",
  "Structure",
  "Business implications",
  "Example assessment",
  "Implementation priorities",
  "Maintenance",
];
export function Executive() {
  const { f, link } = useDesk(),
    e = editions[f],
    m = frameworkMetadata[f];
  const { groups, items } = catalogue(f);
  const [index, go] = useState(0),
    [group, set] = useState(groups[0].id),
    [wide, present] = useState(false);
  const ref = useRef<HTMLDivElement>(null),
    touch = useRef<number | null>(null);
  const current = groups.find((g) => g.id === group)!;
  const control = items.find((r) => r.group === group && !r.withdrawn);
  const next = (n: number) =>
    go((i) => Math.max(0, Math.min(slides.length - 1, i + n)));
  function exit() {
    if (document.fullscreenElement === ref.current)
      void document.exitFullscreen().catch(() => {});
    present(false);
  }
  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (event.key === "Escape") exit();
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        (event.target as Element)?.closest("select,input,textarea")
      )
        return;
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        next(event.key === "ArrowRight" ? 1 : -1);
      }
    };
    const sync = () => present(document.fullscreenElement === ref.current);
    document.addEventListener("fullscreenchange", sync);
    window.addEventListener("keydown", keys);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      window.removeEventListener("keydown", keys);
    };
  }, []);
  const message = [
    e.description,
    current.description,
    e.scenario,
    control?.explanation ??
      "No active exercise is indexed in this domain. Check its scope in the publisher text.",
    "Agree the service boundary and accountable owner. Compare assessed gaps with open risks before committing resources.",
    "Reopen the decision when the service, threat, control owner or evidence changes. Record a review date and test the result.",
  ][index];
  const note = [
    e.application,
    "The diagram is a teaching view. Use the domain selector to inspect all groups. Position does not imply a sequence.",
    "Ask the service owner to name a dependency that could invalidate the response.",
    control?.evidence ?? m.reuse,
    "Compare available hours, predecessor work and deadlines. Review any blocked actions before approval.",
    "Agree who will collect fresh evidence and what will trigger an earlier review.",
  ][index];
  return (
    <div className={"deck" + (wide ? " presenting" : "")} ref={ref}>
      <div className="line spread">
        <a className="external" href={link("learn")}>
          <ArrowLeft /> Back to framework
        </a>
        <button
          className="primary"
          onClick={() => {
            if (wide) exit();
            else {
              present(true);
              void ref.current?.requestFullscreen?.().catch(() => {});
            }
          }}
        >
          {wide ? (
            <>
              <Minimize /> Exit presentation
            </>
          ) : (
            <>
              <Expand /> Present
            </>
          )}
        </button>
      </div>
      <div className="brief-layout">
        <nav aria-label="Slide deck">
          {slides.map((s, i) => (
            <button
              key={s}
              aria-current={index === i ? "step" : undefined}
              onClick={() => go(i)}
            >
              {i + 1}　{s}
            </button>
          ))}
        </nav>
        <div>
          <section
            className="panel slide"
            onTouchStart={(ev) => {
              touch.current =
                ev.touches.length === 1 ? ev.touches[0].clientX : null;
            }}
            onTouchEnd={(ev) => {
              if (touch.current !== null) {
                const delta = touch.current - ev.changedTouches[0].clientX;
                if (Math.abs(delta) > 80) next(Math.sign(delta));
              }
              touch.current = null;
            }}
          >
            <small>{e.edition} · Executive overview</small>
            <h1 aria-live="polite">{index === 0 ? names[f] : slides[index]}</h1>
            <p>{message}</p>
            {index < 2 && (
              <div className="illustration large">
                <Diagram
                  f={f}
                  active={group}
                  select={(id) => {
                    set(id);
                    go(1);
                  }}
                />
              </div>
            )}
            {index >= 1 && index <= 3 && (
              <label>
                Domain
                <select value={group} onChange={(ev) => set(ev.target.value)}>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.id} · {g.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {index === 0 && <p>{e.application}</p>}
            {index === 2 && (
              <div className="note">
                <b>Fictional case · {cases[f].name}</b>
                <p>{control?.example ?? current.description}</p>
              </div>
            )}
            {index === 3 && control && (
              <>
                <h2>
                  {control.id} · {control.title}
                </h2>
                <p>{control.example}</p>
                <h3>Evidence to request</h3>
                <p>{control.evidence}</p>
              </>
            )}
            {index === 4 &&
              m.plan.map((step, i) => (
                <p key={step} className="note">
                  {i + 1}　{step}
                </p>
              ))}
            {index === 5 && (
              <>
                <h3>Check the applicable edition</h3>
                <p>{m.reuse}</p>
                {e.sources.map(([title, h]) => (
                  <External key={h} href={h}>
                    {title}
                  </External>
                ))}
              </>
            )}
          </section>
          <div className="line spread">
            <button disabled={!index} onClick={() => next(-1)}>
              <ArrowLeft /> Previous
            </button>
            <span>
              {index + 1} of {slides.length}
            </span>
            <button
              className="primary"
              disabled={index === slides.length - 1}
              onClick={() => next(1)}
            >
              Next <ArrowRight />
            </button>
          </div>
          <details key={index}>
            <summary>Speaker notes</summary>
            <p>{note}</p>
          </details>
        </div>
        <aside className="panel">
          <h2>Executive questions</h2>
          <p>{questions[f]}</p>
          <p>Who owns the decision for {current.title}?</p>
          <p>What would demonstrate that the change worked?</p>
          <a href={link("scope")} className="btn">
            Define scope
          </a>
          <a className="btn primary" href={link("assess", control?.id)}>
            Assess {control?.id ?? "scope"}
          </a>
          <External href={e.sources[0][1]}>{e.sources[0][0]}</External>
        </aside>
      </div>
    </div>
  );
}
