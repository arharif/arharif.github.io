import {isOpenRisk} from "../workspace/risk.ts";
import {intelligence} from "./intelligence"
import { useState } from "react";
import { blank, parseProject, type Project } from "../console/project";
import { frameworkIds, names, type Framework } from "../console/editions";
import { consoleProjectKey } from "../console/savedProjects";
import { downloadProject } from "../console/context";
import { Field, url } from "./shared";
import { defaults } from "./engine";
export function Engagements() {
  const [f, choose] = useState<Framework>(frameworkIds[0]),
    [name, N] = useState(""),
    [owner, O] = useState(""),
    [sector, S] = useState(""),
    [search, Q] = useState(""),
    [error, E] = useState(""),
    [archive, A] = useState(false),
    [order, B] = useState("Last active"),
    [, refresh] = useState(0);
  const rows: {
    key: string;
    id: string;
    raw: string;
    p: Project;
    time: string;
  }[] = [];
  let failed = 0;
  try {
    for (const key of Object.keys(localStorage)) {
      const m =
        /^x1-academic-console-v1-(.+):engagement:([0-9a-f-]{36})-work$/.exec(
          key,
        );
      if (!m || Boolean(localStorage.getItem(key + ":archive")) !== archive)
        continue;
      try {
        const raw = localStorage.getItem(key)!,
          p = parseProject(raw);
        if (p.framework !== m[1] || p.demo) throw Error();
        rows.push({
          id: m[2],
          key,
          p,
          raw,
          time: localStorage.getItem(key.slice(0, -5) + "-saved") || "",
        });
      } catch {
        failed++;
      }
    }
  } catch {
    failed++;
  }
  function open(p: Project) {
    try {
      const id = crypto.randomUUID(),
        base = consoleProjectKey(p.framework) + ":engagement:" + id,
        raw = JSON.stringify(p);
      if (parseProject(raw).demo) throw Error();
      localStorage.setItem(base + "-work", raw);
      if (localStorage.getItem(base + "-work") !== raw) throw Error();
      location.assign(url("scope", p.framework) + "&engagement=" + id);
    } catch {
      E(
        "Unable to create the engagement. Check browser storage and backup format. Fictional cases stay in the demo workspace.",
      );
    }
  }
  return (
    <section className="panel">
      <h2>Engagement manager</h2>
      <p>
        Local, unencrypted storage until deleted or cleared. Use references
        only. Export before changing devices.
      </p>
      <div className="formgrid">
        <label>
          Framework
          <select
            value={f}
            onChange={(e) => choose(e.target.value as Framework)}
          >
            {frameworkIds.map((id) => (
              <option value={id} key={id}>
                {names[id]}
              </option>
            ))}
          </select>
        </label>
        <Field name="Engagement name" value={name} set={N} />
        <Field name="Lead" value={owner} set={O} />
        <Field name="Industry" value={sector} set={S} />
      </div>
      <div className="line">
        <button
          className="btn primary"
          disabled={!name.trim() || !owner.trim()}
          onClick={() =>
            open({
              ...blank(f),
              name: name.trim(),
              professional: { ...defaults, owner },
              governance: {
                industry: sector,
                objective: "",
                rubric: "",
                decisions: [],
                snapshots: [],
              },
            })
          }
        >
          New engagement
        </button>
        <label className="btn import-backup">
          Restore backup as new
          <input
            className="sr-only"
            type="file"
            accept=".json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                if (file.size > 12000000) throw Error();
                open(parseProject(await file.text()));
              } catch {
                E("Invalid or oversized backup. No projects changed.");
              }
            }}
          />
        </label>
      </div>
      {failed > 0 && (
        <p role="alert">
          Some records are unavailable. No unreadable records were changed.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="line">
        <Field name="Find engagement" value={search} set={Q} />
        <Field
          name="Sort"
          value={order}
          set={B}
          options={["Last active", "Name"]}
        />
        <button className="btn" onClick={() => A(!archive)}>
          {archive ? "View active" : "View archive"}
        </button>
      </div>
      {rows
        .filter(({ p }) =>
          [
            p.name,
            names[p.framework],
            p.professional?.owner,
            p.governance?.industry,
          ]
            .join(" ")
            .toLowerCase()
            .includes(search.toLowerCase()),
        )
        .sort((a, b) =>
          order === "Name"
            ? a.p.name.localeCompare(b.p.name)
            : b.time.localeCompare(a.time),
        )
        .map(({ key, id, p, raw, time }) => {
          const s = intelligence(p).metrics,
            next = p.tasks
              .filter((t) => t.status !== "Validated")
              .sort((a, b) => a.deadline.localeCompare(b.deadline))[0];
          return (
            <article key={id} className="note">
              <h3>
                {p.name} · {names[p.framework]}
              </h3>
              <p>
                {p.professional?.owner} · {p.governance?.industry} ·{" "}
                {s.assessed}/{s.applicable} assessed ·{" "}
                {s.applicable-s.reviewed} awaiting evidence ·{" "}
                {p.risks.filter((r) => isOpenRisk(r)).length} open risks
                · {time.slice(0, 10)}
              </p>
              <p>
                {next
                  ? next.title + " · " + (next.deadline || "Deadline required")
                  : "Review scope and evidence"}
              </p>
              <div className="line">
                {!archive && (
                  <a
                    className="btn"
                    href={url("board", p.framework) + "&engagement=" + id}
                  >
                    Open engagement
                  </a>
                )}
                <button onClick={() => downloadProject(p)}>Backup</button>
                <button
                  onClick={() =>
                    open({ ...p, name: p.name.slice(0, 230) + " copy" })
                  }
                >
                  Duplicate
                </button>
                {["Restore", "Archive", "Delete"]
                  .filter((v) => (archive ? v !== "Archive" : v === "Archive"))
                  .map((action) => (
                    <button
                      key={action}
                      onClick={() => {
                        try {
                          if (localStorage.getItem(key) !== raw) throw Error();
                          if (action === "Delete") {
                            downloadProject(p);
                            if (
                              !confirm(
                                "Delete this archive permanently after checking your backup?",
                              )
                            )
                              return;
                            localStorage.removeItem(key);
                            localStorage.removeItem(key.slice(0, -5));
                            localStorage.removeItem(
                              key.slice(0, -5) + "-saved",
                            );
                          }
                          if (action === "Archive")
                            localStorage.setItem(key + ":archive", "1");
                          else localStorage.removeItem(key + ":archive");
                          refresh((i) => i + 1);
                        } catch {
                          E(
                            "Storage changed or unavailable. Reload before continuing.",
                          );
                        }
                      }}
                    >
                      {action}
                    </button>
                  ))}
              </div>
            </article>
          );
        })}
    </section>
  );
}
