import { useState } from "react";
import { useDesk, Title, Field, Chip, num, save, type Row } from "./shared";
import {
  stats,
  riskControls,
  resources,
  plan,
  makePlan,
  syncPlan,
  type Project,
} from "../console/project";
import { today, newTask, type Task, taskSchema } from "../studio/model";
import { addDays } from "../studio/engines";
import { scenario, gate, type RecordOfWork, type Pro } from "./engine";
const day = (date: string) => Date.parse(date) / 86400000;
function compute(p: Project, s: Pro["settings"]) {
  try {
    return scenario(p.tasks, p.start, resources, s, p.planIssue);
  } catch {
    return null;
  }
}
function Editor({ task, close }: { task: Task; close: () => void }) {
  const { p, update } = useDesk(),
    [t, T] = useState(task),
    [error, E] = useState("");
  const patch = (v: Partial<Task>) => T({ ...t, ...v });
  function apply() {
    const tasks = p.tasks.some((a) => a.id === t.id)
      ? p.tasks.map((a) => (a.id === t.id ? t : a))
      : [...p.tasks, t];
    try {
      if (
        !taskSchema.safeParse(t).success ||
        !t.title.trim() ||
        !t.sourceIds.some((s) => s.trim())
      )
        throw Error("Check name, references, dates, effort and duration.");
      plan(tasks, p.start);
      update({ tasks });
      close();
    } catch (e) {
      E((e as Error).message);
    }
  }
  return (
    <section className="panel editor">
      <h2>Edit work package</h2>
      <div className="formgrid">
        <Field
          name="Task name"
          value={t.title}
          set={(title) => patch({ title })}
        />
        <Field name="Owner" value={t.owner} set={(owner) => patch({ owner })} />
        <label>
          Team
          <select
            value={t.resourceId}
            onChange={(e) => patch({ resourceId: e.target.value })}
          >
            {resources.map((r) => (
              <option value={r.id} key={r.id}>
                {r.name} · {r.rate}/h
              </option>
            ))}
          </select>
        </label>
        <Field
          name="Priority"
          options={["High", "Medium", "Low"]}
          value={t.priority || "Medium"}
          set={(v) => patch({ priority: v as Task["priority"] })}
        />
        <Field
          name="Deadline"
          type="date"
          value={t.deadline}
          set={(deadline) => patch({ deadline })}
        />
        <Field
          name="Earliest start"
          type="date"
          value={t.requestedStart}
          set={(requestedStart) => patch({ requestedStart })}
        />
        {!t.milestone && (
          <>
            <Field
              name="Effort (h)"
              type="number"
              value={String(t.effort)}
              set={(v) => patch({ effort: +v })}
            />
            <Field
              name="Minimum workdays"
              type="number"
              value={String(t.duration)}
              set={(v) => patch({ duration: +v })}
            />
          </>
        )}
      </div>
      <label>
        <input
          type="checkbox"
          checked={t.milestone}
          onChange={(e) =>
            patch({
              milestone: e.target.checked,
              duration: e.target.checked ? 0 : 1,
              effort: e.target.checked ? 0 : 8,
            })
          }
        />{" "}
        Milestone
      </label>
      <Field
        name="Control IDs or objectives (comma separated)"
        value={t.sourceIds.join(",")}
        set={(v) => patch({ sourceIds: v.split(",") })}
        max={3000}
      />
      <details>
        <summary>Dependencies · {t.dependencies.length}</summary>
        {p.tasks
          .filter((a) => a.id !== t.id)
          .map((a) => (
            <label key={a.id}>
              <input
                type="checkbox"
                checked={t.dependencies.includes(a.id)}
                onChange={(e) =>
                  patch({
                    dependencies: e.target.checked
                      ? [...t.dependencies, a.id]
                      : t.dependencies.filter((id) => id !== a.id),
                  })
                }
              />{" "}
              {a.title}
            </label>
          ))}
      </details>
      <p role="alert">{error}</p>
      <div className="line">
        <button onClick={apply} className="primary">
          Recalculate schedule
        </button>
        <button onClick={close}>Cancel</button>
      </div>
    </section>
  );
}
export function Planner() {
  const { p, update, pro, edit, link, classic, desk, status, binding } =
      useDesk(),
    s = pro.settings,
    base = pro.baseline,
    model = compute(p, s),
    [view, V] = useState("Gantt"),
    [draft, D] = useState<Task>(),
    [by, B] = useState(""),
    [review, R] = useState(false);
  const analysis = stats(p),
    rows = model?.rows ?? [],
    span = Math.max(1, day(model?.finish || p.start) - day(p.start) + 1);
  const signature =
    model?.signature +
    JSON.stringify([
      p.framework,
      p.name,
      p.scope,
      p.trustCategories,
      pro.service,
      pro.assets,
      pro.dependencies,
      analysis.gaps.map((a) => [a.id, a.current, a.target]),
      p.risks.map((r) => [
        r.id,
        r.residualImpact,
        r.residualLikelihood,
        r.status,
      ]),
    ]);
  const approved =
    !!model && !model.blocks.length && base?.signature === signature;
  const eligible = (t: Task) =>
    analysis.applicable.filter(
      (a) =>
        t.sourceIds.includes(a.id) ||
        t.sourceIds.includes(a.group) ||
        t.sourceIds.some((s) => s.startsWith("objective:")),
    );
  const stages = new Map<string, string>();
  for (const { task: t } of rows) {
    const r = pro.records[t.id],
      id = r?.proof;
    const ready =
      !!id &&
      eligible(t).some((a) => a.id === id) &&
      status(id) === "Supported" &&
      r.snapshot === snapshot(pro, t, id, binding(id));
    stages.set(
      t.id,
      !approved
        ? "Proposed"
        : t.dependencies.some((id) => stages.get(id) !== "Accepted")
          ? "Waiting"
          : r
            ? gate(r, t.owner, ready, today())
            : "Prepare",
    );
  }
  const settings = (v: Partial<typeof s>) => edit({ settings: { ...s, ...v } });
  function generate() {
    const tasks = p.tasks.length
      ? [...p.tasks]
      : makePlan(p.framework, p.demo, p.start);
    for (const a of analysis.applicable.filter(
      (a) =>
        a.finding.trim() &&
        ["Contradicted", "Conflict", "Insufficient"].includes(status(a.id)) &&
        !analysis.gaps.includes(a),
    )) {
      if (tasks.length < 500 && !tasks.some((t) => t.sourceIds.includes(a.id)))
        tasks.push({
          ...newTask(a.id, a.title.slice(0, 230)),
          owner: a.owner || "Unassigned",
          priority: "High",
        });
    }
    update(syncPlan({ ...p, tasks }, p));
  }
  if (desk === "implement")
    return <Bench stages={stages} eligible={eligible} />;
  const alternatives = [
    ["Reduced capacity", Math.max(1, s.hours - 2), s.priority],
    ["Extended capacity", Math.min(16, s.hours + 2), s.priority],
    ["Switch order", s.hours, !s.priority],
  ] as const;
  const pkg = (t: Task) => (
    <button className="flat" onClick={() => D(t)}>
      {t.title}
    </button>
  );
  return (
    <>
      <Title
        nested={desk==="plan"} title="Implementation schedule"
        sub={
          analysis.gaps.length +
          " below target · " +
          (approved ? "Approved baseline" : "Proposed schedule")
        }
      >
        <button onClick={generate}>Generate plan</button>
        <button onClick={() => D(newTask())}>Add task</button>
        <button
          disabled={!model || !rows.length}
          onClick={() =>
            save("POAM", {
              project: p.name,
              settings: s,
              model,
              baseline: base,
              approved,
              stages: Object.fromEntries(stages),
              records: pro.records,
              gaps: analysis.gaps,
            })
          }
        >
          Export POA&amp;M
        </button>
      </Title>
      <div className="panel filters">
        <label>
          Project start
          <input
            type="date"
            value={p.start}
            onChange={(e) => {
              if (e.target.value) update({ start: e.target.value });
            }}
          />
        </label>
        <Field
          name="Hours per team / day"
          options={Array.from({ length: 16 }, (_, i) => String(i + 1))}
          value={String(s.hours)}
          set={(v) => settings({ hours: +v })}
        />
        <Field
          name="Budget (USD)"
          type="number"
          value={String(s.budget)}
          set={(v) => settings({ budget: Math.min(1e10, Math.max(0, +v)) })}
        />
        <Field
          name="Delivery deadline"
          type="date"
          value={s.deadline}
          set={(deadline) => settings({ deadline })}
        />
        <Field
          name="Scheduling order"
          options={["Risk first", "Register order"]}
          value={s.priority ? "Risk first" : "Register order"}
          set={(v) => settings({ priority: v === "Risk first" })}
        />
      </div>
      {draft && (
        <Editor key={draft.id} task={draft} close={() => D(undefined)} />
      )}
      <div className="grid wide">
        <section className="panel">
          <div className="line spread">
            <h2>Work packages</h2>
            <div className="line">
              {["Gantt", "Table", "Kanban"].map((v) => (
                <button key={v} aria-pressed={view === v} onClick={() => V(v)}>
                  {v}
                </button>
              ))}
            </div>
          </div>
          {!rows.length && (
            <p>
              {model
                ? "Generate a plan to review work packages."
                : "Capacity or scheduling horizon exceeded. Increase capacity or revise tasks."}
            </p>
          )}
          {view === "Gantt" ? (
            <>
              <div className="gantt">
                <b>Task / edit</b>
                <div className="line spread">
                  <small>{p.start}</small>
                  <small>{model?.finish}</small>
                </div>
              </div>
              {rows.map(
                ({ task: t, start, end, critical, slack, resourceDelay }) => {
                  const b = base?.rows.find((x) => x.id === t.id);
                  return (
                    <div className="gantt" key={t.id}>
                      <div>
                        {pkg(t)}
                        <small>
                          {critical ? "Critical" : slack + "d slack"} ·{" "}
                          {t.owner}
                        </small>
                      </div>
                      <a
                        href={link("implement", t.id)}
                        aria-label={t.title + " " + start + " to " + end}
                        title={
                          start +
                          " → " +
                          end +
                          " · " +
                          resourceDelay +
                          "d resource wait"
                        }
                        className="track"
                      >
                        {b && (
                          <i
                            style={{
                              left:
                                ((day(b.start) - day(p.start)) / span) * 100 +
                                "%",
                              width:
                                ((day(b.end) - day(b.start) + 1) / span) * 100 +
                                "%",
                            }}
                          />
                        )}
                        <b
                          className={
                            t.milestone ? "diamond" : critical ? "critical" : ""
                          }
                          style={{
                            left:
                              ((day(start) - day(p.start)) / span) * 100 + "%",
                            width:
                              ((day(end) - day(start) + 1) / span) * 100 + "%",
                          }}
                        />
                      </a>
                    </div>
                  );
                },
              )}
              <small>
                Dark teal · dependency critical　◆ milestone　Grey · approved
                baseline. Select a title to edit or a bar to implement.
              </small>
            </>
          ) : view === "Table" ? (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      "Task",
                      "Start",
                      "Finish",
                      "Hours",
                      "Cost",
                      "Slack",
                      "Team delay",
                      "Depends on",
                    ].map((n) => (
                      <th key={n}>{n}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.task.id}>
                      <td>{pkg(r.task)}</td>
                      <td>{r.start}</td>
                      <td>{r.end}</td>
                      <td>{r.task.effort}</td>
                      <td>{r.cost}</td>
                      <td>{r.slack}</td>
                      <td>{r.resourceDelay}</td>
                      <td>
                        {r.task.dependencies
                          .map((id) => p.tasks.find((t) => t.id === id)?.title)
                          .join(", ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid three">
              {["Backlog", "Active", "Accepted"].map((n, i) => (
                <div key={n}>
                  <h3>{n}</h3>
                  {rows
                    .filter((r) =>
                      [
                        ["Waiting", "Proposed", "Prepare"],
                        ["Implement", "Test", "Approve"],
                        ["Accepted"],
                      ][i].includes(stages.get(r.task.id)!),
                    )
                    .map(({ task: t }) => (
                      <a
                        className="entry"
                        key={t.id}
                        href={link("implement", t.id)}
                      >
                        {t.title}
                      </a>
                    ))}
                </div>
              ))}
            </div>
          )}
          <details>
            <summary>Assumptions & capacity</summary>
            <p>{model?.method}</p>
            <p>
              Automatic group estimates use six hours per aggregate gap point,
              capped at 730 nominal days. Replace estimates after scoping. All
              options retain the same tasks.
            </p>
            {resources.map((r) => (
              <p key={r.id}>
                {r.name} ·{" "}
                {rows
                  .filter((a) => a.task.resourceId === r.id)
                  .reduce((a, x) => a + x.task.effort, 0)}{" "}
                hours · USD {r.rate}/h
              </p>
            ))}
          </details>
          <a className="external" href={classic("planner")}>
            Detailed task register →
          </a>
        </section>
        <aside>
          <section className="panel">
            <h2>Plan review</h2>
            <p>
              Finish · {model?.finish ?? "Unscheduled"}
              <br />
              Cost · {model ? "$" + num(model.cost) : "Unknown"}
            </p>
            {base && (
              <p>
                Baseline · {base.finish} · USD {num(base.cost)} · {base.by} ·{" "}
                {approved ? "Current" : "Review changes"}
              </p>
            )}
            {model?.blocks.map((v, i) => (
              <p key={i} className="warning">
                {v}
              </p>
            ))}
            {rows
              .filter(
                (r) =>
                  r.late ||
                  !r.task.owner.trim() ||
                  r.task.owner === "Unassigned",
              )
              .map((r) => (
                <button
                  className="entry"
                  key={r.task.id}
                  onClick={() => D(r.task)}
                >
                  Edit · {r.task.title}
                </button>
              ))}
            <button
              className="primary"
              disabled={
                !model ||
                !!model.blocks.length ||
                approved ||
                signature.length > 1000000
              }
              onClick={() => R(!review)}
            >
              Review baseline
            </button>
            {review && model && !model.blocks.length && (
              <>
                <Field name="Approver" value={by} set={B} />
                <button
                  disabled={!by.trim() || signature.length > 1000000}
                  onClick={() => {
                    edit({
                      baseline: {
                        by: by.trim(),
                        date: today(),
                        signature,
                        cost: model.cost,
                        finish: model.finish,
                        rows: rows.map((r) => ({
                          id: r.task.id,
                          start: r.start,
                          end: r.end,
                        })),
                      },
                    });
                    R(false);
                  }}
                >
                  Approve baseline
                </button>
              </>
            )}
          </section>
          <section className="panel">
            <h2>What-if scenarios</h2>
            {alternatives.map(([n, hours, priority]) => {
              const x = compute(p, { ...s, hours, priority });
              return (
                <button
                  className="entry"
                  disabled={hours === s.hours && priority === s.priority}
                  key={n}
                  onClick={() => settings({ hours, priority })}
                >
                  <b>
                    {n} · {hours}h
                  </b>
                  {x
                    ? x.finish +
                      " · $" +
                      num(x.cost) +
                      " · " +
                      (x.blocks.length ? "Blocked" : "Feasible")
                    : "Outside horizon"}
                </button>
              );
            })}
            <p>Select an option to change the proposal.</p>
          </section>
        </aside>
      </div>
    </>
  );
}
function Bench({
  stages,
  eligible,
}: {
  stages: Map<string, string>;
  eligible: (t: Task) => Row[];
}) {
  const { p, pro, edit, item, link, binding, status } = useDesk(),
    t = p.tasks.find((t) => t.id === item) ?? p.tasks[0];
  const [name, N] = useState("");
  if (!t)
    return (
      <a className="btn" href={link("plan")}>
        Generate a roadmap first
      </a>
    );
  const r = pro.records[t.id] ?? {
    criteria: "",
    change: "",
    pass: false,
    observed: "",
    proof: "",
    exception: "",
    review: "",
    approver: "",
    snapshot: "",
  };
  const stage = stages.get(t.id) ?? "Proposed",
    ids = eligible(t),
    locked = ["Waiting", "Proposed"].includes(stage);
  const patch = (v: Partial<RecordOfWork>) =>
    edit({ records: { ...pro.records, [t.id]: { ...r, approver: "", ...v } } });
  const ready =
    !!r.proof &&
    ids.some((a) => a.id === r.proof) &&
    status(r.proof) === "Supported" &&
    r.snapshot === snapshot(pro, t, r.proof, binding(r.proof));
  const risks = p.risks.filter((a) =>
    ids.some((b) => riskControls(a.controls).includes(b.id)),
  );
  return (
    <>
      <Title title="Implementation workbench" sub={t.title + " · " + t.owner}>
        <a className="btn" href={link("plan")}>
          Review schedule
        </a>
      </Title>
      <div className="segments">
        {["Prepare", "Implement", "Test", "Approve", "Accepted"].map((n) => (
          <span key={n} className={n === stage ? "active" : ""}>
            {n}
          </span>
        ))}
      </div>
      <div className="grid guided">
        <section className="panel">
          <h2>Task queue</h2>
          {p.tasks.map((a) => (
            <a
              key={a.id}
              className={"entry " + (a === t ? "selected" : "")}
              href={link("implement", a.id)}
            >
              <b>{a.title}</b>
              {stages.get(a.id) || "Proposed"}
            </a>
          ))}
        </section>
        <section className="panel">
          <h2>{t.title}</h2>
          <Chip value={stage} />
          <p>{t.sourceIds.join(" · ")}</p>
          {locked && (
            <p className="warning">
              Approve a feasible baseline and accept predecessor tasks to unlock
              execution.
            </p>
          )}
          <p>{t.evidence}</p>
          <p>Linked risks · {risks.map((a) => a.id).join(", ") || "None"}</p>
          <fieldset disabled={locked}>
            <Field
              type="area"
              max={3000}
              name="Acceptance criteria / expected result"
              value={r.criteria}
              set={(criteria) => patch({ criteria, pass: false })}
            />
            <Field
              type="area"
              max={3000}
              name="Change or milestone record"
              value={r.change}
              set={(change) => patch({ change, pass: false })}
            />
            <Field
              type="area"
              max={3000}
              name="Observed test result"
              value={r.observed}
              set={(observed) => patch({ observed, pass: false })}
            />
            <Field
              name="Open exception (blocks acceptance)"
              value={r.exception}
              set={(exception) => patch({ exception, pass: false })}
            />
            <label>
              Validation evidence
              <select
                value={ready ? r.proof : ""}
                onChange={(e) =>
                  patch({
                    proof: e.target.value,
                    snapshot: snapshot(
                      pro,
                      t,
                      e.target.value,
                      binding(e.target.value),
                    ),
                    pass: false,
                  })
                }
              >
                <option value="">Choose a supported reference</option>
                {ids.map((a) => (
                  <option
                    key={a.id}
                    value={a.id}
                    disabled={status(a.id) !== "Supported"}
                  >
                    {a.id} · {status(a.id)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={ready && r.pass}
                disabled={
                  !ready ||
                  !r.criteria.trim() ||
                  !r.change.trim() ||
                  !r.observed.trim() ||
                  !!r.exception.trim()
                }
                onChange={(e) => patch({ pass: e.target.checked })}
              />{" "}
              Reviewer confirms test passed
            </label>
            <Field
              name="Next retest"
              type="date"
              value={r.review}
              set={(review) => patch({ review })}
            />
            <div className="line">
              <button onClick={() => patch({ review: addDays(today(), 90) })}>
                Set quarterly review
              </button>
              <button
                onClick={() => patch({ pass: false, observed: "", review: "" })}
              >
                Reopen for retest
              </button>
            </div>
            {stage === "Approve" && (
              <>
                <Field name="Independent approver" value={name} set={N} />
                <button
                  className="primary"
                  disabled={
                    gate({ ...r, approver: name }, t.owner, ready, today()) !==
                    "Accepted"
                  }
                  onClick={() => patch({ approver: name })}
                >
                  Approve task
                </button>
              </>
            )}
          </fieldset>
          {stage === "Accepted" && (
            <p>
              Approved by {r.approver}. Reassess ratings and risk independently.
            </p>
          )}
          <div className="line">
            <a
              href={link("evidence", r.proof || ids[0]?.id)}
              className="external"
            >
              Review evidence →
            </a>
            <a
              className="external"
              href={link("assess", r.proof || ids[0]?.id)}
            >
              Reassess control →
            </a>
          </div>
        </section>
      </div>
    </>
  );
}

function snapshot(pro: Pro, task: Task, id: string, binding: string) {
  return JSON.stringify([
    binding,
    pro.proofs.filter((record) => record.control === id).length,
    task.id,
    task.owner,
    task.title,
    task.sourceIds,
    task.dependencies,
  ]);
}
