import { useState } from "react";
import { Layers, ShieldCheck, Route, Radio, ArrowRight } from "lucide-react";
import { useDesk, Title, Field, Chip, save, url } from "./shared";
import { Steps, useValidation } from "./Practice";
import { Topology } from "./Topology";
import { evaluate } from "./engine";
import { stats } from "../console/project";
import { today } from "../studio/model";
import { safeStorage } from "@/lib/storage";
const levels = ["Foundation", "Practitioner", "Advanced", "Expert"];
export const labs = [
  [
    "Control fundamentals",
    "basics",
    0,
    "Analyst",
    "Connect people, policy and service decisions.",
    "All sectors",
    15,
  ],
  [
    "Network access validation",
    "network",
    1,
    "Engineer",
    "Enforce access at the gateway and verify both paths.",
    "All sectors",
    35,
  ],
  [
    "Industry Twins",
    "twins",
    2,
    "Service owner",
    "Interrupt a service and compare alternate routes.",
    "Infrastructure",
    45,
  ],
  [
    "Crisis Room",
    "crisis",
    3,
    "Incident commander",
    "Navigate three decisions under a service deadline.",
    "Multi-sector",
    45,
  ],
  [
    "Knowledge Atlas",
    "/knowledge-atlas/",
    0,
    "Analyst",
    "Trace control relationships to primary sources.",
    "All sectors",
    20,
  ],
  [
    "Field Missions",
    "/field-missions/",
    1,
    "Investigator",
    "Investigate a scenario and record decisions.",
    "Multi-sector",
    25,
  ],
  [
    "Evidence & Assurance",
    "/evidence-passport/",
    2,
    "Auditor",
    "Review provenance and challenge control mappings.",
    "All sectors",
    40,
  ],
  [
    "Decision Lab",
    "/decision-lab/",
    2,
    "Recovery lead",
    "Compare service recovery and queue clearance.",
    "Infrastructure",
    30,
  ],
  [
    "Executive Boardroom",
    "/boardroom/",
    3,
    "CISO",
    "Compare investment portfolios and residual exposure.",
    "Multi-sector",
    45,
  ],
  ["AI & Agentic AI Threat Modelling Studio","threat-model",2,"Architect","Validate trust boundaries, identity and delegated actions.","All sectors",60],
  ["AGI Security, Safety & Oversight Studio","oversight",3,"AI assurance","Investigate a hypothetical sandbox, evidence gaps and deployment gates.","All sectors",75],
].map(([name, path, i, role, skills, industry, time]) => ({
  name: String(name),
  path: String(path),
  href: String(path).startsWith("/") ? String(path) : url(String(path)),
  level: levels[+i],
  role: String(role),
  skills: String(skills),
  industry: String(industry),
  time: +time,
}));
export function Labs() {
  const { link } = useDesk(),
    [q, Q] = useState(""),
    [level, L] = useState(""),
    [sector, S] = useState(""),
    [time, T] = useState(""),
    [type, Y] = useState("");
  const recent = labs.find((l) => l.path === safeStorage.get("x1:last-lab"));
  const list = labs.filter(
    (l) =>
      (!sector || l.industry === sector || l.industry === "All sectors") &&
      (!level || level === l.level) &&
      (!time || l.time <= +time) &&
      (!type || type === l.role) &&
      (l.name + l.skills + l.role).toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      <Title
        title="Cyber Labs"
        sub="Choose a role, test a decision and inspect the consequences. Practice uses fictional data."
      />
      <div className="lab-intro">
        <section>
          <img src="/art/practice/lab-0.webp" width="360" height="360" alt="" />
          <div>
            <small>Start here · 15 minutes</small>
            <h2>Control fundamentals</h2>
            <p>Learn how an access rule protects a service.</p>
            <a className="btn primary" href={link("basics")}>
              Start lab <ArrowRight />
            </a>
          </div>
        </section>
        <section>
          <div>
            <h2>Resume a lab</h2>
            {recent ? (
              <>
                <p>{recent.skills}</p>
                <a
                  className="external"
                  href={
                    recent.path.startsWith("/")
                      ? recent.path
                      : link(recent.path)
                  }
                >
                  {recent.name} <ArrowRight />
                </a>
              </>
            ) : (
              <p>
                Your last activity will appear here. Practice on this device
                with fictional data only.
              </p>
            )}
          </div>
        </section>
      </div>
      <div className="filters">
        <Field name="Search labs" value={q} set={Q} type="search" />
        <Field
          name="Industry"
          value={sector}
          set={S}
          options={["", "Infrastructure", "Multi-sector"]}
        />
        <Field
          name="Role"
          value={type}
          set={Y}
          options={["", ...new Set(labs.map((l) => l.role))]}
        />
        <Field
          name="Up to (minutes)"
          value={time}
          set={T}
          options={["", "20", "30", "45","60","75"]}
        />
      </div>
      <div className="segments path">
        {levels.map((n, i) => {
          const Icon = [Layers, ShieldCheck, Route, Radio][i];
          return (
            <button
              key={n}
              aria-pressed={level === n}
              onClick={() => L(level === n ? "" : n)}
            >
              <Icon />
              {n}
            </button>
          );
        })}
      </div>
      <div className="line spread">
        <b role="status">{list.length} labs</b>
        <button
          onClick={() => {
            Q("");
            L("");
            S("");
            T("");
            Y("");
          }}
        >
          Clear filters
        </button>
      </div>
      <div className="lab-grid">
        {list.map((l) => (
          <article className="practice-card" key={l.name}>
            <img
              src={"/art/practice/lab-" + (labs.indexOf(l)%9) + ".webp"}
              width="360"
              height="360"
              loading="lazy"
              alt=""
            />
            <div>
              <h2>{l.name}</h2>
              <small>
                {l.level} · {l.time} min
              </small>
              <p>{l.skills}</p>
              <a
                className="btn primary"
                aria-label={
                  (safeStorage.get("x1:pro:pass:" + l.path)
                    ? "Practise again · "
                    : "Open lab · ") + l.name
                }
                href={l.path.startsWith("/") ? l.path : link(l.path)}
                onClick={() => safeStorage.set("x1:last-lab", l.path)}
              >
                {safeStorage.get("x1:pro:pass:" + l.path)
                  ? "Practise again"
                  : "Open lab"}{" "}
                <ArrowRight />
              </a>
            </div>
          </article>
        ))}
      </div>
      {!list.length && (
        <p>No matches. Select the active level again to clear it.</p>
      )}
    </>
  );
}
export function Training({ log, suggest }: { log: string; suggest: string }) {
  const { p, pro, edit, link } = useDesk(),
    rows = stats(p).applicable,
    [id, I] = useState(
      rows.find((a) => a.id === suggest)?.id || rows[0]?.id || "",
    );
  const saved = pro.training.some((t) => t.log === log && t.control === id);
  return (
    <details>
      <summary>
        Link training record to {p.name} {p.demo ? "· Demo" : ""}
      </summary>
      <p>Training only. This record cannot support an assurance decision.</p>
      <label>
        Reference
        <select value={id} onChange={(e) => I(e.target.value)}>
          {rows.map((r) => (
            <option key={r.id} value={r.id}>
              {r.id} · {r.title}
            </option>
          ))}
        </select>
      </label>
      {saved ? (
        <a href={link("evidence", id)} className="external">
          View linked record
        </a>
      ) : (
        <button
          disabled={!id || pro.training.length >= 300}
          onClick={() =>
            edit({
              training: [
                ...pro.training,
                { date: today(), control: id, log: log.slice(0, 3000) },
              ],
            })
          }
        >
          Link training record
        </button>
      )}
    </details>
  );
}
export function Sandbox() {
  const { desk, link } = useDesk(),
    basic = desk === "basics",
    { runs, append, warning } = useValidation(desk),
    previous = runs.at(-1)?.rules,
    [employee, A] = useState(previous?.[0] ?? false),
    [guest, B] = useState(previous?.[1] ?? true),
    [online, O] = useState(previous?.[2] ?? true),
    [guided, G] = useState(true),
    [fresh, F] = useState(!!previous);
  const last = fresh ? runs.at(-1) : undefined,
    passed = last?.result.every((r) => r.pass);
  const clients = basic
    ? ["Assigned role", "Unassigned role"]
    : ["Employee", "Guest"];
  function run() {
    const result = evaluate(employee, guest, online);
    append({
      time: new Date().toISOString(),
      rules: [employee, guest, online],
    });
    F(true);
    if (result.every((r) => r.pass))
      safeStorage.set("x1:pro:pass:" + desk, today());
  }
  return (
    <>
      <Title
        title={basic ? "Control fundamentals" : "Network access validation"}
        sub="Isolated fictional sandbox · No real network traffic"
      >
        <button
          onClick={() => {
            A(false);
            B(true);
            O(true);
            F(false);
          }}
        >
          Reset lab
        </button>
        <button className="primary" onClick={run}>
          Run validation
        </button>
        <a className="btn" href={link("labs")}>
          Exit
        </a>
      </Title>
      <Steps
        step={last ? 3 : employee || !guest || !online || runs.length ? 1 : 0}
      />
      {warning && <p role="alert">{warning}</p>}
      <div className="grid wide">
        <Topology
          network
          nodes={[
            ...clients,
            basic ? "Access policy" : "Access gateway",
            "Internal app",
          ].map((label, i) => ({
            label,
            status:
              i === 2
                ? online
                  ? "Online"
                  : "Offline"
                : i === 3
                  ? "Protected"
                  : i < 2 && last
                    ? last.result[i].actual
                    : "Client",
            role: [
              "Authorised business user",
              "Untrusted visitor",
              "Enforces both rules before forwarding",
              "Receives permitted requests only",
            ][i],
          }))}
          edges={[
            [0, 2],
            [1, 2],
            [2, 3],
          ]}
        />
        <section className="panel">
          <h2>Briefing & policy</h2>
          <p>
            Allow the {clients[0].toLowerCase()} and deny the{" "}
            {clients[1].toLowerCase()} before the application. Keep the gateway
            available.
          </p>
          <label>
            <input
              type="checkbox"
              checked={guided}
              onChange={(e) => G(e.target.checked)}
            />{" "}
            Guided practice
          </label>
          {clients.map((name, i) => (
            <Field
              name={name + " → Internal app"}
              key={i}
              value={(i ? guest : employee) ? "Allow" : "Deny"}
              options={["Allow", "Deny"]}
              set={(v) => {
                (i ? B : A)(v === "Allow");
                F(false);
              }}
            />
          ))}
          <label>
            <input
              type="checkbox"
              checked={online}
              onChange={(e) => {
                O(e.target.checked);
                F(false);
              }}
            />{" "}
            Gateway online
          </label>
          {guided && (
            <details>
              <summary>Hint</summary>Match each rule to the expected result.
              Losing the gateway blocks everyone and cannot prove policy
              enforcement.
            </details>
          )}
        </section>
      </div>
      <div className="grid wide">
        <section className="panel">
          <h2>Validation results</h2>
          <div className="scroll">
            <table aria-live="polite">
              <thead>
                <tr>
                  <th>Source</th>
                  <th>Expected</th>
                  <th>Observed</th>
                  <th>Reached app</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((name, i) => {
                  const r = last?.result[i];
                  return (
                    <tr key={name}>
                      <td>{name}</td>
                      <td>{i ? "Deny" : "Allow"}</td>
                      <td>
                        {r?.actual ?? "Not run"}{" "}
                        {r && <Chip value={r.pass ? "Pass" : "Fail"} />}
                      </td>
                      <td>{r ? (r.reached ? "Yes" : "No") : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {last && (
            <>
              <h3>Debrief · {passed ? "Passed" : "Review required"}</h3>
              <p>
                {passed
                  ? "Both paths matched policy. Denial occurred at the gateway. Repeat with an unavailable gateway to distinguish failure from enforcement."
                  : !online
                    ? "An outage is not a validated denial. Restore the gateway."
                    : "Compare each observed action with its expected rule, then validate again."}
              </p>
              <Training
                log={desk + " · " + JSON.stringify(last)}
                suggest="PR.AA-05"
              />
            </>
          )}
        </section>
        <section className="panel">
          <h2>Activity log</h2>
          <small>
            Latest 50 validations on this device. Restore settings and run again
            to retest.
          </small>
          {runs.length === 0 && <p>Awaiting first validation.</p>}
          {runs.map((v, i) => (
            <button
              key={i}
              className="entry"
              onClick={() => {
                A(v.rules[0]);
                B(v.rules[1]);
                O(v.rules[2]);
                F(false);
              }}
            >
              Restore run {i + 1} · {v.time.slice(11, 19)} ·{" "}
              {v.result.filter((r) => r.pass).length}/2 passed
            </button>
          ))}
          <button
            disabled={!runs.length}
            onClick={() => save("practice", { desk, clients, runs })}
          >
            Export activity
          </button>
        </section>
      </div>
    </>
  );
}
