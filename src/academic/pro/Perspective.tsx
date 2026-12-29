import type { Report } from "./intelligence";
import { useDesk } from "./shared";

export function Perspective({
  data,
  select,
  domain,
}: {
  data: Report;
  select: (s: string) => void;
  domain: string;
}) {
  const { p, link } = useDesk();
  const { f, l, rows, groups } = data;
  const list = rows.filter((r) => !domain || r.group === domain);
  const series = (id: string) => rows.filter((r) => r.group === id);
  const byGroup = (label: string) => (
    <nav className="phase-strip" aria-label={label}>
      {groups
        .filter((g) => series(g.id).length)
        .map((g) => (
          <button
            key={g.id}
            onClick={() => select(domain === g.id ? "" : g.id)}
            aria-pressed={domain === g.id}
          >
            {g.id} · {g.title}
            <br />
            {series(g.id).filter((r) => r.tested).length} /{" "}
            {series(g.id).length} tested
          </button>
        ))}
    </nav>
  );
  const table = (title: string, cols: string[][]) => (
    <details open={list.length <= 15}>
      <summary>
        {title} · {list.length} records
      </summary>
      <div
        className="register-scroll"
        tabIndex={0}
        role="region"
        aria-label={title}
      >
        <table>
          <thead>
            <tr>
              <th>Reference</th>
              {cols.map(([k, label]) => (
                <th key={k}>{label}</th>
              ))}
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.id}>
                <th>
                  <a className="external" href={link("assess", r.id)}>
                    {r.id}
                  </a>
                </th>
                {cols.map(([k]) => (
                  <td key={k}>{r.v[k] || "Unknown"}</td>
                ))}
                <td>{r.state}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
  const chain = (labels: string[]) => (
    <div className="dep-chain">
      {labels.map((s, i) => (
        <span key={i}>{s || "Unresolved"}</span>
      ))}
    </div>
  );
  const unique = (k: string) => [
    ...new Set(list.map((r) => r.v[k]).filter(Boolean)),
  ];
  function view() {
    switch (f) {
      case "nist-csf-2":
        return (
          <>
            <h2>Current and Target Profiles</h2>
            <p>
              Choose a function to compare outcomes. The six functions work
              together.
            </p>
            {byGroup("Profile functions")}
          </>
        );
      case "iso-27001":
        return (
          <>
            <h2>ISMS review cycle</h2>
            {chain([
              "Scope & risks",
              "Treatment and SoA",
              "Audit and correction",
            ])}
            <div className="line">
              {[
                ["Clauses", false],
                ["Statement of Applicability", true],
              ].map(([label, annex]) => (
                <details key={String(label)}>
                  <summary>
                    {label} ·{" "}
                    {rows.filter((r) => r.id.startsWith("A.") === annex).length}
                  </summary>
                  {groups
                    .filter((g) =>
                      series(g.id).some((r) => r.id.startsWith("A.") === annex),
                    )
                    .map((g) => (
                      <button
                        key={g.id}
                        aria-pressed={domain === g.id}
                        onClick={() => select(domain === g.id ? "" : g.id)}
                      >
                        {g.title}
                      </button>
                    ))}
                </details>
              ))}
            </div>
            {table("Audit and treatment", [
              ["treatment", "Treatment"],
              ["implementation", "Control implementation"],
              ["rationale", "Justification"],
            ])}
          </>
        );
      case "pci-dss":
        return (
          <>
            <h2>Payment flow and requirement tests</h2>
            {p.flow.length ? (
              chain(p.flow.map((r) => r.name))
            ) : (
              <p>Record the card data flow in Scope.</p>
            )}
            <p>
              {l.scope.path || "Reporting path unresolved"} ·{" "}
              {l.scope.eligibility || "Confirm eligibility"}
            </p>
            {byGroup("Payment requirements")}
          </>
        );
      case "nist-800-53":
        return (
          <>
            <h2>
              Baseline ·{" "}
              {p.scope.baseline === "NONE"
                ? "Tailored selection"
                : p.scope.baseline}
            </h2>
            <p>
              {p.scope.decision ||
                "Record the tailoring authority and rationale."}
            </p>
            <details>
              <summary>Control families</summary>
              {byGroup("Control families")}
            </details>
            {table("Assessment objectives", [
              ["objective", "Determination"],
              ["objects", "Objects"],
              ["method", "Method"],
            ])}
          </>
        );
      case "dora":
        return (
          <>
            <h2>Critical functions and ICT providers</h2>
            {unique("supplier").map((s) => {
              const refs = list.filter((r) => r.v.supplier === s);
              return (
                <details key={s}>
                  <summary>
                    {s} · {refs.length} of {list.length} selected references
                  </summary>
                  {refs.map((r) => (
                    <a
                      className="external"
                      key={r.id}
                      href={link("assess", r.id)}
                    >
                      {r.id} · {r.v.service} → {s} · {r.v.contract}
                    </a>
                  ))}
                </details>
              );
            })}
            {table("Resilience exercises", [
              ["service", "Function"],
              ["exercise", "Exercise"],
              ["rto", "Target min"],
              ["restore", "Actual min"],
              ["incident", "Incident"],
            ])}
          </>
        );
      case "gdpr":
        return (
          <>
            <h2>Processing lifecycle</h2>
            {chain([l.scope.boundary, l.scope.transfer, l.scope.retention])}
            {table("Accountability and impact", [
              ["basis", "Basis"],
              ["dpia", "DPIA"],
              ["rights", "Rights"],
              ["incident", "Breach"],
            ])}
          </>
        );
      case "eu-ai-act":
        return (
          <>
            <h2>AI inventory and classification</h2>
            <p>
              {l.scope.boundary ||
                "Define the system and its intended purpose first."}
            </p>
            {unique("role").map((role) => (
              <details key={role}>
                <summary>{role} · inspect classification branches</summary>
                {unique("class").map((c) => (
                  <div key={c}>
                    <b>{c}</b>{" "}
                    {list
                      .filter((r) => r.v.role === role && r.v.class === c)
                      .map((r) => (
                        <a
                          className="external"
                          key={r.id}
                          href={link("assess", r.id)}
                        >
                          {r.id} · {r.v.oversight || "Review oversight"}
                        </a>
                      ))}
                  </div>
                ))}
              </details>
            ))}
            {table("Obligations to review", [
              ["role", "Role"],
              ["class", "Classification"],
              ["basis", "Basis"],
              ["deadline", "Timeline"],
            ])}
          </>
        );
      case "nist-ai-rmf":
        return (
          <>
            <h2>Evaluation studio</h2>
            {byGroup("AI RMF functions")}
            {table("Measurement and monitoring", [
              ["metric", "Metric"],
              ["direction", "Criterion"],
              ["limit", "Threshold"],
              ["observed", "Observed"],
              ["uncertainty", "Uncertainty"],
            ])}
          </>
        );
      case "iso-22301":
        return (
          <>
            <h2>Business impact and recovery</h2>
            {unique("bia").map((b) => (
              <p key={b}>{b}</p>
            ))}
            {table("Timed exercises in minutes", [
              ["service", "Activity"],
              ["rto", "RTO"],
              ["restore", "Restored"],
              ["rpo", "RPO"],
              ["loss", "Data loss"],
            ])}
          </>
        );
      case "itgc":
        return (
          <>
            <h2>Financial reporting dependencies</h2>
            {chain([
              l.scope.boundary,
              "Design and implementation",
              "Operating sample",
            ])}
            {table("Design versus operation", [
              ["assertion", "Assertion"],
              ["design", "Design"],
              ["operation", "Operation"],
              ["sample", "Sample"],
              ["exceptions", "Exceptions"],
            ])}
          </>
        );
      case "soc-2":
        return (
          <>
            <h2>Readiness · {l.scope.type || "Choose examination type"}</h2>
            {chain([
              l.scope.start,
              l.scope.type === "Type 2" ? l.scope.end : "Point in time",
              "Readiness review",
            ])}
            {table("Criteria evidence", [
              ["mapping", "Mapped control"],
              ["from", "Evidence from"],
              ...(l.scope.type === "Type 2"
                ? [
                    ["through", "Through"],
                    ["operation", "Operation"],
                  ]
                : []),
            ])}
          </>
        );
    }
  }
  return (
    <section className="panel perspective">
      {view()}
      <small>
        Current workspace · Draft observations require review. Select a
        reference to inspect its test.
      </small>
    </section>
  );
}
