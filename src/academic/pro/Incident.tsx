import type { RoomId } from "./labIndex";
import type { Drill } from "./simulators";
type Props = {
  id: RoomId;
  state: Drill;
  count: number;
  update: (event: string, patch: Partial<Drill>) => void;
};
export function Incident({ id, state: s, count: n, update }: Props) {
  function action(
    label: string,
    key: "first" | "second" | "third",
    enabled: boolean,
    event: string,
    reason = "",
  ) {
    return (
      <button
        type="button"
        disabled={s[key]}
        onClick={() =>
          enabled
            ? update(event, { [key]: true })
            : update("Blocked · " + reason, {})
        }
      >
        {s[key] ? "✓ " : ""}
        {label}
      </button>
    );
  }
  const traffic = (
    <label>
      Canary traffic · {s.traffic}%
      <input
        type="range"
        min="0"
        max="100"
        step="5"
        value={s.traffic}
        onChange={(e) =>
          update("Canary traffic " + e.target.value + "%", {
            traffic: +e.target.value,
            ...(id === "pipeline" ? { second: false } : {}),
            third: false,
          })
        }
      />
    </label>
  );
  return (
    <fieldset className="drill">
      <legend>Incident response</legend>
      {id === "agent" && (
        <>
          <p>
            Queue · {s.first ? "held" : "live"} · {n} pending
            <br />
            Grant · {s.second ? "revoked" : "active"}
            <br />
            Peer retries denied · {s.third ? n : 0} / {n}
          </p>
          {action(
            "Pause the queue",
            "first",
            true,
            "Stopped dispatch of queued requests.",
          )}
          {action(
            "Revoke delegated grant",
            "second",
            true,
            "Peer grant invalidated. Existing queue is separate.",
          )}
          {action(
            "Replay queued requests",
            "third",
            s.first && s.second,
            n + " revoked calls denied. Stored decision IDs without payloads.",
            "Both queued work and peer access need containment.",
          )}
        </>
      )}
      {id === "model" && (
        <>
          <p>
            Frozen holdout · {100 * n} cases per sample. Both must remain at or
            below 5% errors.
          </p>
          <table>
            <caption>Failures by model</caption>
            <thead>
              <tr>
                <th>Version</th>
                <th>General</th>
                <th>Priority cohort</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>Canary</th>
                <td>{3 * n}</td>
                <td>{s.first ? 12 * n : "Untested"}</td>
              </tr>
              <tr>
                <th>Prior</th>
                <td>{s.second ? 2 * n : "Untested"}</td>
                <td>{s.second ? 4 * n : "Untested"}</td>
              </tr>
            </tbody>
          </table>
          {action(
            "Evaluate canary by cohort",
            "first",
            true,
            "12% exceeds the 5% gate despite a 3% general sample.",
          )}
          {action(
            "Verify prior model",
            "second",
            true,
            "Prior model passed both checks on the frozen holdout.",
          )}
          {traffic}
          {action(
            "Restore prior model",
            "third",
            s.first && s.second && s.traffic === 0,
            "Baseline serving all cases. Holdout kept for investigation.",
            "Compare both models and drain canary traffic first.",
          )}
        </>
      )}
      {id === "network" && (
        <>
          <p>
            Guest → portal · {s.first ? n + " denied" : "untested"}
            <br />
            Staff → portal · {s.second ? n + " delivered" : "untested"}
            <br />
            Guest lease · {s.third ? "restricted" : "quarantined"}
          </p>
          {action(
            "Send guest probe",
            "first",
            true,
            "Guest probe denied at the configured boundary.",
          )}
          {action(
            "Send staff request",
            "second",
            true,
            "Staff resolution and internal service delivery confirmed.",
          )}
          {action(
            "Renew restricted lease",
            "third",
            s.first && s.second,
            "Guest VLAN restored with no staff route.",
            "Verify both permitted and denied paths first.",
          )}
        </>
      )}
      {id === "pipeline" && (
        <>
          <p>
            Release 42 · 8% errors. {s.traffic * n} of {100 * n} requests routed
            to canary. Release 41 is retained.
          </p>
          {traffic}
          {action(
            "Verify release 41 provenance",
            "first",
            true,
            "Test record matches the stored artifact.",
          )}
          {action(
            "Restore release 41",
            "second",
            s.first && s.traffic === 0,
            "Restored the verified predecessor without rebuilding.",
            "Stop canary traffic and match the stored test evidence.",
          )}
          {action(
            "Run service checks",
            "third",
            s.second,
            100 * n +
              " requests served by release 41. No error threshold breaches.",
            "Service still references the failed release.",
          )}
        </>
      )}
    </fieldset>
  );
}
