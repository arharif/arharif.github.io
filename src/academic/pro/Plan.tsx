import {referenceDay} from "./referenceDay.ts";
import { implementation } from "./implementation";
import { useState } from "react";
import { useDesk, Title, Field, num } from "./shared";
import { editions } from "../console/editions";
import {
  day,
  shift,
  template,
  engagement,
  scheduleError,
  workload,
  csv,
  type Package,
  type Engagement,
} from "./engagement";

export function downloadTable(name: string, rows: (string | number)[][]) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff" + csv(rows)], { type: "text/csv;charset=utf-8" }),
  );
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export default function Plan() {
  const { p, f, update, link } = useDesk(),
    now = referenceDay(p),
    model = p.engagement;
  const [week, W] = useState(model?.tasks[0]?.start || now),
    [zoom, Z] = useState("Week"),
    [error, E] = useState(""),
    [draft, D] = useState<Package>(),
    [previous, U] = useState<Engagement>();
  const [drag, G] = useState<{
    id: string;
    x: number;
    resize: boolean;
    scale: number;
  }>();
  const [query, search] = useState(""),
    [phase, filter] = useState(""),
    [flag, show] = useState("");
  const commit = (m: Engagement) => {
    if (model) {
      const changes: NonNullable<Engagement["changes"]> = [
        ...(model.changes || []),
      ];
      const at = new Date().toISOString();
      model.tasks.forEach((prior, i) => {
        const t = m.tasks.find((t) => t.id === prior.id);
        if (
          !t ||
          JSON.stringify(prior) !== JSON.stringify(t) ||
          m.tasks[i]?.id !== prior.id
        )
          changes.push({
            at,
            prior,
            kind: !t
              ? "Archive"
              : m.tasks[i]?.id !== prior.id
                ? "Move"
                : "Edit",
          });
      });
      for (const t of m.tasks)
        if (!model.tasks.some((x) => x.id === t.id))
          changes.push({
            at,
            prior: t,
            kind: model.archived?.some((x) => x.id === t.id)
              ? "Restore"
              : "Create",
          });
      m = { ...m, changes };
    }
    if (p.caseDate) {
      E("Open Try demo before editing this schedule.");
      return false;
    }
    const issue = scheduleError(m.tasks);
    if (
      issue ||
      !engagement.safeParse(m).success ||
      m.tasks.some((t) => t.finished > now)
    ) {
      E(issue || "Check capacity, completion dates and task limits.");
      return false;
    }
    E("");
    if (phase && !m.tasks.some((t) => t.id === phase && !t.packageId))
      filter("");
    U(model);
    update({ engagement: m });
    return true;
  };
  const rows = model?.tasks || [],
    total = (key: "estimate" | "actual") =>
      rows.reduce((n, t) => n + t[key], 0);
  const work = model ? workload(model, week) : [],
    sum = (key: "hours" | "planned") => work.reduce((n, r) => n + r[key], 0);
  const from = Math.min(
    ...[...rows, ...(model?.baseline || [])].map((t) => day(t.start)),
    day(rows[0]?.start || now),
  );
  const span = Math.max(
    1,
    Math.max(
      ...[...rows, ...(model?.baseline || [])].map((t) => day(t.end)),
      from,
    ) -
      from +
      1,
  );
  const unit = zoom === "Day" ? 1 : zoom === "Week" ? 7 : 30;
  const pos = (t: Package) => ({
    left: (100 * (day(t.start) - from)) / span + "%",
    width: (100 * (day(t.end) - day(t.start) + 1)) / span + "%",
  });
  const parents = rows.filter((t) => !t.packageId);
  const due = rows.filter(t=>t.milestone && t.end<=now);
  const forecast = (list:Package[])=>list.map(t=>t.finished||t.end).sort().at(-1);
  const baselineFinish=forecast(model?.baseline??[]), currentFinish=forecast(rows);
  const delta=currentFinish&&baselineFinish?day(currentFinish)-day(baselineFinish):null;
  const earned=rows.reduce((n,t)=>n+t.estimate*t.percent/100,0);
  const pending = (t:Package)=>Boolean(t.after && !rows.find(x=>x.id===t.after)?.finished);
  const overdue = (t: Package) => t.end < now && !t.finished;
  const selectFlag = (s: string) => {
    filter("");
    search("");
    show(s);
    document.getElementById("engagement-tickets")?.focus();
  };
  const displayed = rows.filter(
    (t) =>
      (!phase || (t.packageId || t.id) === phase) &&
      (!flag || (flag === "Blocked" ? t.blocked : flag === "Waiting" ? pending(t) :
        flag === "Backlog" ? !t.percent && !t.blocked : flag === "Delivered" ? !!t.finished :
        flag === "Milestones" ? due.includes(t) : overdue(t))) &&
      [t.title, t.id, t.owner, t.reference, t.priority, t.deliverable]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const [moving,move]=useState("")
  const lanes=["Backlog","In progress","Blocked","Delivered"]
  const stage=(t:Package)=> t.blocked?2:t.finished?3:t.percent?1:0
  function relocate(id:string,j:number){
    const task=rows.find(t=>t.id===id)
    if(!model||!task||stage(task)===j||p.caseDate)return
    if(j===3){
      // Delivery needs an explicit date and effort, not a guessed finish.
      D({...task,blocked:false,percent:100,finished:""})
      return
    }
    if(j===1 && (task.milestone||task.start>now||pending(task))){
      E("Check the scheduled start, milestone and predecessor before starting work.")
      return
    }
    if(task.finished && !confirm("Reopen this delivered ticket? The finish date will be removed and its history retained."))return
    const next={...task,finished:"",blocked:j===2,percent:j===0?0:j===1?(task.percent&&task.percent<100?task.percent:1):task.finished?0:task.percent}
    if(commit({...model,tasks:rows.map(t=>t===task?next:t)}))move("")
  }
  const rate = p.programmeFinance?.rate;
  const labour = (hours: number) => rate === undefined ? "Unavailable" :
    p.programmeFinance!.currency + " " + num(hours * rate);
  const assignments = [...new Set(rows.map(t => t.owner))].map(owner => {
    const tickets = rows.filter(t => t.owner === owner);
    const hours = (field: "estimate" | "actual") => tickets.reduce((n,t) => n + t[field], 0);
    return {owner, planned: hours("estimate"), actual: hours("actual")};
  });
  function exportPlan() {
    const fields = [
      "id",
      "title",
      "owner",
      "consult",
      "start",
      "end",
      "estimate",
      "actual",
      "percent",
      "after",
      "deliverable",
      "notes",
      "finished",
      "priority",
      "reference",
      "packageId",
      "acceptance",
      "category",
    ] as const;
    downloadTable(f + "-engagement", [
      [
        p.demo ? "Fictional" : "Internal",
        p.name,
        editions[f].edition,
        now,
        "Hours · seven calendar days from " + week,
      ],
      [...fields, "Blocked", "Milestone", "Baseline start", "Baseline end"],
      ...rows.map((t) => {
        const b = model?.baseline.find((x) => x.id === t.id);
        return [
          ...fields.map((k) => t[k] ?? ""),
          String(t.blocked),
          String(t.milestone),
          b?.start || "",
          b?.end || "",
        ];
      }),
      ["Role", "Planned hours", "Actual hours", "Capacity hours"],
      ...work.map((w) => [w.owner, w.planned, w.actual, w.known ? w.hours : "Unknown"]),
      ["Whole schedule", "Estimated hours", "Recorded hours", "Planned labour", "Modelled labour"],
      ...assignments.map(w => [w.owner || "Unassigned", w.planned, w.actual, labour(w.planned), labour(w.actual)]),
      ["Planning rate", rate === undefined ? "Unavailable" : labour(1), "Excluded from booked spend"],
    ]);
  }
  return (
    <>
      <Title title="Implementation plan" sub={p.name + " · " + editions[f].edition}>
        <a className="btn" href={link("scope")}>
          Define scope →
        </a>
        {model && (
          <button onClick={exportPlan}>Export schedule & resources</button>
        )}
      </Title>
      {error && (
        <p className="note" role="alert">
          {error}
        </p>
      )}
      {!model ? (
        <section className="panel">
          <h2>Plan implementation</h2>
          <p>
            Start with {implementation[f].length} work packages. Adjust estimates, ownership and dates to your team. Remediation is managed in Roadmap.
          </p>
          <button className="primary" onClick={() => commit(template(f, now))}>
            Use engagement template
          </button>
        </section>
      ) : (
        <>
          <section className="panel plan-quick"><div className="metrics">
            <button onClick={() => selectFlag("")}>
              {parents.length} Work packages · {rows.length} tickets
            </button>
            <a className="external" href="#plan-workload">
              {num(total("actual"))} / {num(total("estimate"))} Actual / planned
              hours
            </a>
            <button onClick={() => selectFlag("Overdue")}>
              {rows.filter(overdue).length} Overdue
            </button>
            <button onClick={() => selectFlag("Blocked")}>
              {rows.filter((t) => t.blocked).length} Blocked
            </button>
          </div>

            <div className="v7-summary">
              <a href="#engagement-tickets">{parents.filter(t=>t.finished&&rows.filter(x=>x.packageId===t.id).every(x=>x.finished)).length} / {parents.length} packages complete</a>
              <a href="#plan-workload">{num(sum("planned"))} h allocated · {sum("hours")} h declared for week of {week}{work.some(w=>!w.known)?" · incomplete capacity":""}</a>
              <a href="#plan-timeline">{delta===null?"No baseline":delta===0?"On baseline":Math.abs(delta)+" days "+(delta>0?"late":"early")} · finish variance</a>
              <a href="#plan-timeline">{total("estimate")?Math.round(earned*100/total("estimate"))+"%":"Unknown"} · effort-weighted progress</a>
            </div>
            <details><summary>Delivery indicators · {now}</summary>
            <p>{p.demo ? "Scenario" : "As of"} · {now}. Active tickets only. Each ticket carries its own effort. A milestone uses zero hours.</p>
            <nav className="line" aria-label="Delivery indicators">
              <button onClick={()=>selectFlag("Delivered")}>{rows.filter(t=>t.finished).length} / {rows.length} delivered</button>
              <button onClick={()=>selectFlag("Milestones")}>{due.length ? due.filter(t=>t.finished && t.finished<=t.end).length+" / "+due.length : "None due"} · milestones on time</button>
              <button onClick={()=>selectFlag("Waiting")}>{rows.filter(pending).length} waiting on predecessors</button>
              <button onClick={()=>selectFlag("Backlog")}>Backlog</button>
              <a className="external" href="#plan-timeline">Timeline</a>
              <a className="external" href="#plan-workload">Workload</a>
            </nav>
            <p>Baseline finish · {forecast(model.baseline)||"Unknown"} · Latest actual or scheduled finish · {forecast(rows)||"Unknown"}</p></details>
          </section>
          <nav className="line plan-sections" aria-label="Plan sections">
            <a href="#plan-timeline">Timeline</a><a href="#engagement-tickets">Kanban</a><a href="#plan-workload">Resources</a>
            <a href="#plan-costs">Costs</a>
          </nav>
          <section className="panel" id="plan-schedule">
            <div className="line spread">
              <h2 id="plan-timeline">Delivery timeline</h2>
              <Field
                name="Time scale"
                options={["Day", "Week", "Month"]}
                value={zoom}
                set={Z}
              />
              <button
                disabled={!!p.caseDate}
                onClick={() =>
                  D({
                    id: crypto.randomUUID(),
                    title: "New work package",
                    start: now,
                    end: now,
                    owner: "",
                    after: "",
                    notes: "",
                    deliverable: "",
                    estimate: 0,
                    actual: 0,
                    percent: 0,
                    consult: "",
                    finished: "",
                    milestone: false,
                    blocked: false,
                  })
                }
              >
                Add work package
              </button>
              {previous && (
                <button onClick={() => previous && commit(previous)}>
                  Undo schedule edit
                </button>
              )}
            </div>
            <p>
              As of {now} · Baseline {model.revision} in grey · Drag the bar to
              move, the right edge to resize, or select the task to edit dates.
              One month displays 30 days.
            </p>
            <div
              className="register-scroll"
              tabIndex={0}
              role="region"
              aria-label="Engagement timeline"
            >
              <div
                style={{
                  minWidth: Math.max(
                    600,
                    Math.min(9000, (span * 82) / unit + 205),
                  ),
                }}
              >
                <div className="timeline">
                  <b>Work package</b>
                  <div className="period">
                    {Array.from(
                      { length: Math.min(105, Math.ceil(span / unit)) },
                      (_, i) => (
                        <small key={i}>
                          {shift(
                            new Date(from * 86400000)
                              .toISOString()
                              .slice(0, 10),
                            Math.floor(
                              i * unit * Math.max(1, span / (unit * 105)),
                            ),
                          ).slice(5)}
                        </small>
                      ),
                    )}
                  </div>
                </div>
                {rows.map((t, i) => {
                  const b = model.baseline.find((r) => r.id === t.id);
                  return (
                    <div className="timeline" key={t.id} data-phase={parents.findIndex(x=>x.id===(t.packageId || t.id)) % 4}>
                      <button onClick={() => D(t)}>
                        {i + 1}. {t.title}
                      </button>
                      <div className="time-track">
                        {t.after && (
                          <span
                            className="dependency-label"
                            title={"Predecessor " + t.after}
                          >
                            {t.after.slice(0, 8)} →
                          </span>
                        )}
                        {b && <i style={pos(b)} />}
                        {day(now) >= from && day(now) < from + span && (
                          <span
                            className="marker"
                            style={{
                              left: ((day(now) - from) / span) * 100 + "%",
                            }}
                          />
                        )}
                        <button
                          className={t.milestone ? "diamond" : ""}
                          style={pos(t)}
                          aria-label={
                            (t.milestone ? "Milestone" : t.percent + "%") +
                            (p.caseDate ? " · Inspect " : " · Edit ") +
                            t.title
                          }
                          title={
                            t.start + " – " + t.end + " · " + t.percent + "%"
                          }
                          onPointerDown={(e) => {
                            e.currentTarget.setPointerCapture(e.pointerId);
                            G({
                              x: e.clientX,
                              id: t.id,
                              scale:
                                span /
                                e.currentTarget.parentElement!.clientWidth,
                              resize:
                                !t.milestone &&
                                e.currentTarget.getBoundingClientRect().right -
                                  e.clientX <
                                  12,
                            });
                          }}
                          onPointerCancel={() => G(undefined)}
                          onPointerUp={(e) => {
                            if (drag?.id !== t.id) return;
                            const delta = Math.round(
                              (e.clientX - drag.x) * drag.scale,
                            );
                            G(undefined);
                            if (delta)
                              commit({
                                ...model,
                                tasks: rows.map((x) =>
                                  x === t
                                    ? {
                                        ...t,
                                        start: drag.resize
                                          ? t.start
                                          : shift(t.start, delta),
                                        end: shift(t.end, delta),
                                      }
                                    : x,
                                ),
                              });
                            else D(t);
                          }}
                          onClick={(e) => {
                            if (!e.detail) D(t);
                          }}
                        >
                          {t.milestone ? "◆" : t.percent + "%"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="packages">
              {rows.map((t, i) => (
                <article key={t.id}>
                  <button onClick={() => D(t)}>{t.title}</button>
                  <small>
                    {t.owner || "Assign owner"} · {t.actual}/{t.estimate} h ·{" "}
                    {t.percent}% {t.blocked ? " · Blocked" : ""}
                    {!t.finished && t.end < now ? " · Overdue" : ""}
                  </small>
                  <span>
                    {t.start} → {t.end}{" "}
                    {t.finished && " · Delivered " + t.finished}
                  </span>
                  <small>
                    {t.after &&
                      "After " + rows.find((x) => x.id === t.after)?.title}{" "}
                    · {t.deliverable}
                    {t.packageId &&
                      " · Part of " +
                        rows.find((x) => x.id === t.packageId)?.title}
                    {t.reference && p.findings?.entries[t.reference] && (
                      <a
                        className="external"
                        href={link("assess", t.reference)}
                      >
                        Review {t.reference}
                      </a>
                    )}
                  </small>
                  <div className="line">
                    {[-1, 1].map((n) => (
                      <button
                        key={n}
                        disabled={!!p.caseDate || !rows[i + n]}
                        title={
                          !rows[i + n]
                            ? "Already at the end of the list in this direction"
                            : "Change display order"
                        }
                        aria-label={
                          (n < 0 ? "Move up " : "Move down ") + t.title
                        }
                        onClick={() => {
                          const tasks = rows.slice();
                          tasks.splice(i, 1);
                          tasks.splice(i + n, 0, t);
                          commit({ ...model, tasks });
                        }}
                      >
                        {n < 0 ? "↑" : "↓"}
                      </button>
                    ))}
                    <button
                      disabled={!!p.caseDate}
                      onClick={() =>
                        window.confirm(
                          "Archive this ticket? Dependent tickets must be reassigned first.",
                        ) &&
                        commit({
                          ...model,
                          archived: [...(model.archived || []), t],
                          tasks: rows.filter((x) => x !== t),
                        })
                      }
                    >
                      Archive
                    </button>
                  </div>
                </article>
              ))}
            </div>
            <button
              disabled={!!p.caseDate}
              onClick={() =>
                window.confirm(
                  "Replace the comparison baseline with this schedule?",
                ) &&
                commit({
                  ...model,
                  baseline: rows,
                  revision: model.revision + 1,
                })
              }
            >
              Capture baseline
            </button>
          </section>
          <details className="panel" open={!model.objective}>
            <summary>
              Project charter ·{" "}
              {model.objective || "Define objectives and constraints"}
            </summary>
            <div className="formgrid">
              {(["objective", "lead", "sponsor", "constraints"] as const).map(
                (k) => (
                  <Field
                    key={k}
                    name={
                      k === "constraints"
                        ? "Constraints and budget assumptions"
                        : k
                    }
                    value={model[k]}
                    set={(x) => commit({ ...model, [k]: x })}
                  />
                ),
              )}
            </div>
          </details>
          <section className="panel">
            <div className="line spread">
              <h2 id="engagement-tickets" tabIndex={-1}>
                Engagement tickets
              </h2>
              <label>
                Search tickets
                <input
                  type="search"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <button
                onClick={() => {
                  selectFlag("");
                }}
              >
                All tickets
              </button>
            </div>
            <nav className="phase-strip" aria-label="Work packages">
              {parents.map((t) => (
                <button
                  key={t.id}
                  aria-pressed={phase === t.id}
                  onClick={() => filter(phase === t.id ? "" : t.id)}
                >
                  {t.title} · {t.percent}%<br />
                  <small>
                    {t.owner || "Unassigned"} · {t.start} → {t.end} ·{" "}
                    {rows.filter((c) => c.packageId === t.id).length} linked
                  </small>
                </button>
              ))}
            </nav>
            <p role="status">
              {displayed.length} of {rows.length} tickets {flag && " · " + flag}{" "}
              {phase && " · " + phase}. The timeline and workload include all
              active tickets.
            </p>
            {phase && <div className="note">
              <strong>{parents.find(t=>t.id===phase)?.deliverable || "Output pending"}</strong>
              <p>{parents.find(t=>t.id===phase)?.acceptance || "Define acceptance criteria in this package."}</p>
            </div>}
            <p>Drag tickets between columns or use the move selector. Starting a new ticket records 1% progress. Delivery requires a finish date in the editor.</p>
            {error && <p className="note">{error}</p>}
            <div className="ticket-board">
              {lanes.map(
                (label, j) => (
                  <div key={label} data-lane={label} data-moving={moving!==""} onDragOver={e=>{if(moving)e.preventDefault()}}
                    onDrop={e=>{e.preventDefault();if(moving)relocate(moving,j);move("")}}>
                    <h3>{label}</h3>
                    {displayed
                      .filter(
                        (t) =>
                          (t.blocked
                            ? 2
                            : t.finished
                              ? 3
                              : t.percent
                                ? 1
                                : 0) === j,
                      )
                      .map((t) => (
                        <div className="delivery-ticket" key={t.id} data-ticket={t.id}>
                        <button draggable={!p.caseDate} onDragStart={e=>{e.dataTransfer.setData("text/plain",t.id);e.dataTransfer.effectAllowed="move";move(t.id)}} onDragEnd={()=>move("")} onClick={() => D(t)}>
                          <small>
                            {t.id} · {t.priority || "Priority unset"}
                          </small>
                          <b>{t.title}</b>
                          {t.owner || "Unassigned"} · {t.estimate} h
                          {!t.finished && t.end < now ? " · Overdue" : ""}
                        </button>
                        {!p.caseDate&&<select aria-label={"Move "+t.id+" · "+t.title} value={j} onChange={e=>relocate(t.id,+e.target.value)}>
                         {lanes.map((l,k)=><option key={l} value={k}>{l}</option>)}
                        </select>}
                        </div>
                      ))}
                  </div>
                ),
              )}
            </div>
            <details>
              <summary>
                Ticket history · {model.changes?.length || 0} changes ·{" "}
                {model.archived?.length || 0} archived
              </summary>
              {model.archived?.map((t) => (
                <button
                  key={t.id}
                  onClick={() =>
                    commit({
                      ...model,
                      tasks: [...rows, t],
                      archived: model.archived?.filter((a) => a.id !== t.id),
                    })
                  }
                >
                  Restore {t.title}
                </button>
              ))}
              {model.changes
                ?.slice()
                .reverse()
                .map(({ at, kind, prior }, i) => (
                  <p key={i}>
                    {at.slice(0, 16)} · {kind} · {prior.id} · {prior.title} ·{" "}
                    {prior.owner} · {prior.start} → {prior.end} ·{" "}
                    {prior.percent}% · {prior.notes}
                  </p>
                ))}
            </details>
          </section>
          {draft && (
            <dialog
              className="finding-drawer"
              aria-label="Edit engagement package"
              ref={(e) => {
                if (e && !e.open) e.showModal();
              }}
              onCancel={() => D(undefined)}
            >
              <h2>{p.caseDate ? "Work package" : "Edit work package"}</h2>
              <p>Ticket · {draft.id}</p>
              <p>Owner is the assigned resource. Record progress as a percentage. Set 100% and an actual finish to deliver, or mark a blocker. Notes are retained in ticket history.</p>
              <fieldset disabled={!!p.caseDate} className="formgrid">
                <label>
                  Parent work package
                  <select
                    value={draft.packageId || ""}
                    onChange={(e) =>
                      D({ ...draft, packageId: e.target.value || undefined })
                    }
                  >
                    <option value="">Top-level work package</option>
                    {parents
                      .filter((t) => t.id !== draft.id)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  Priority
                  <select
                    value={draft.priority || ""}
                    onChange={(e) =>
                      D({
                        ...draft,
                        priority: e.target.value as Package["priority"],
                      })
                    }
                  >
                    <option value="" disabled>
                      Select priority
                    </option>
                    {["Routine", "High", "Critical"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Type
                  <select
                    value={draft.category || ""}
                    onChange={(e) =>
                      D({
                        ...draft,
                        category: e.target.value as Package["category"],
                      })
                    }
                  >
                    <option disabled value="">
                      Choose type
                    </option>
                    {["Task", "Test", "Review", "Decision"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                <Field
                  name="Framework reference"
                  value={draft.reference || ""}
                  set={(x) => D({ ...draft, reference: x })}
                />
                <Field
                  name="Acceptance criteria"
                  value={draft.acceptance || ""}
                  set={(x) => D({ ...draft, acceptance: x })}
                />
                {(
                  [
                    "title",
                    "owner",
                    "consult",
                    "start",
                    "end",
                    "estimate",
                    "actual",
                    "percent",
                    "finished",
                    "deliverable",
                    "notes",
                  ] as const
                ).map((k) => (
                  <Field
                    key={k}
                    name={k === "finished" ? "Actual finish" : k}
                    type={
                      ["start", "end", "finished"].includes(k)
                        ? "date"
                        : typeof draft[k] === "number"
                          ? "number"
                          : "text"
                    }
                    value={String(draft[k])}
                    set={(x) =>
                      D({
                        ...draft,
                        [k]: typeof draft[k] === "number" ? Number(x) : x,
                      })
                    }
                  />
                ))}
                <label>
                  Finish-to-start
                  <select
                    value={draft.after}
                    onChange={(e) => D({ ...draft, after: e.target.value })}
                  >
                    <option value="">None</option>
                    {rows
                      .filter((x) => x.id !== draft.id)
                      .map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.title}
                        </option>
                      ))}
                  </select>
                </label>
                {(["milestone", "blocked"] as const).map((k) => (
                  <label key={k}>
                    <input
                      type="checkbox"
                      checked={draft[k]}
                      onChange={(e) => D({ ...draft, [k]: e.target.checked })}
                    />
                    {k}
                  </label>
                ))}
              </fieldset>
              {error && <p role="alert">{error}</p>}
              <div className="line">
                <button
                  disabled={!!p.caseDate}
                  className="primary"
                  onClick={() => {
                    if (
                      commit({
                        ...model,
                        tasks: rows.some((x) => x.id === draft.id)
                          ? rows.map((x) => (x.id === draft.id ? draft : x))
                          : [...rows, draft],
                      })
                    )
                      D(undefined);
                  }}
                >
                  Save package
                </button>
                <button onClick={() => D(undefined)}>
                  {p.caseDate ? "Close" : "Cancel"}
                </button>
              </div>
            </dialog>
          )}
          <section className="panel" id="plan-workload">
            <div className="line spread">
              <h2>
                Weekly workload · {num(sum("planned"))} / {sum("hours")} h
              </h2>
              <Field
                name="Week starting"
                type="date"
                value={week}
                set={(x) => x && W(x)}
              />
            </div>
            <p>
              Hours are spread evenly across calendar days. Each role has a
              weekly capacity. The total includes declared capacity only.
            </p>
            {work.map((w) => (
              <div className="line" key={w.owner}>
                <b>{w.owner || "Unassigned"}</b>
                <progress
                  aria-label={
                    "Planned hours for " + (w.owner || "unassigned tickets")
                  }
                  value={w.planned}
                  max={Math.max(w.hours, w.planned, 1)}
                />
                {num(w.planned)} h planned · {num(w.actual)} h actual{" "}
                {!w.known ? " · Capacity unknown" : w.planned > w.hours ? " · Over capacity" : ""}
                <Field
                  name="Available hours"
                  type="number"
                  value={w.known ? String(w.hours) : ""}
                  set={(x) =>
                    commit({
                      ...model,
                      capacity: [
                        ...model.capacity.filter((c) => c.owner !== w.owner),
                        { owner: w.owner, hours: Number(x) },
                      ],
                    })
                  }
                />
              </div>
            ))}
          </section>
          <section className="panel" aria-labelledby="plan-costs">
            <div className="line spread"><h2 id="plan-costs">Implementation costs</h2>
              <a className="external" href={link("roadmap")}>Review programme budget</a>
            </div>
            <p>{now} · All active tickets. {rate === undefined ? "Set a planning rate in Roadmap to estimate labour." :
              "Hours × " + labour(1) + " per hour. Labour estimates are excluded from booked expenditure."}</p>
            {rows.length ? <div className="register-scroll" role="region" aria-label="Labour by owner" tabIndex={0}>
              <table><thead><tr><th>Owner</th><th>Estimated hours</th><th>Recorded hours</th><th>Planned labour</th><th>Modelled labour</th></tr></thead>
                <tbody>{assignments.map(w=><tr key={w.owner}><th scope="row">{w.owner || "Unassigned"}</th>
                  <td>{num(w.planned)}</td><td>{num(w.actual)}</td><td>{labour(w.planned)}</td><td>{labour(w.actual)}</td></tr>)}</tbody>
                <tfoot><tr><th scope="row">Total</th><td>{num(total("estimate"))}</td><td>{num(total("actual"))}</td>
                  <td>{labour(total("estimate"))}</td><td>{labour(total("actual"))}</td></tr></tfoot>
              </table>
            </div> : <p>No active tickets.</p>}
          </section>
        </>
      )}
    </>
  );
}
