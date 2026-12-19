import { useState } from "react";
import { experiment, interval } from "./experiment";
import { Slider, Metrics } from "./ui";
import { csv } from "./storage";
const ratio = (a: number, b: number) => (b ? ((100 * a) / b).toFixed(1) + "%" : "Undefined");
export default function Observatory() {
  const [rate, prior] = useState(5),
    [noise, flip] = useState(0),
    [shift, move] = useState(35),
    [cut, set] = useState(0),
    [seed, roll] = useState(41),
    [row, choose] = useState(1);
  const { fit, test, drift, means } = experiment(rate, noise, shift, cut, seed);
  const { tp, fp, tn, fn, rows } = drift;
  const r = rows[row - 1];
  const cases = [fit, test, drift];
  return (
    <>
      <div className="xp-split">
        <section>
          <div className="xp-label">Experiment 01 · Detection reliability</div>
          <h2>What changed in the queue?</h2>
          <p>
            Fit a two-feature classifier on fictional events. Lower the event rate, corrupt the training
            labels or shift the positive class. Which change consumes the most review time?
          </p>
          <Slider label="Test event prevalence" min={1} max={50} value={rate} unit="%" set={prior} />
          <Slider label="Training label flip chance" value={noise} max={45} unit="%" set={flip} />
          <Slider label="Positive burst shift (hundredths subtracted)" value={shift} max={100} set={move} />
          <Slider label="Decision threshold (hundredths)" min={-80} max={80} value={cut} set={set} />
          <Slider label="Repeatable seed" min={1} max={100} value={seed} set={roll} />
        </section>
        <section className="xp-panel" aria-live="polite">
          <h2>Shifted holdout</h2>
          <p>2,000 synthetic events · {tp + fp} alerts</p>
          <Metrics
            items={[
              ["Precision", ratio(tp, tp + fp)],
              ["Recall", ratio(tp, tp + fn)],
              ["False alarm rate", ratio(fp, fp + tn)],
            ]}
          />
          <table>
            <caption>Decisions against clean labels</caption>
            <thead>
              <tr>
                <th>Actual</th>
                <th>Alert</th>
                <th>Quiet</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>Event</th>
                <td>{tp} true</td>
                <td>{fn} missed</td>
              </tr>
              <tr>
                <th>Ordinary</th>
                <td>{fp} false</td>
                <td>{tn} true</td>
              </tr>
            </tbody>
          </table>
          <p>
            Recall · approximate 95% Wilson interval {interval(tp, tp + fn)}. This describes sampling
            uncertainty with the fitted rule held fixed.
          </p>
          <button
            onClick={() =>
              csv("experiment", [
                [
                  "Seed",
                  "Prevalence %",
                  "Flip %",
                  "Shift",
                  "Cut",
                  "Burst",
                  "Delay",
                  "Burst term",
                  "Delay term",
                  "Actual",
                  "Alert",
                ],
                ...rows.map((o) => [
                  seed,
                  rate,
                  noise,
                  shift / 100,
                  cut / 100,
                  o.burst,
                  o.delay,
                  o.a,
                  o.b,
                  o.label,
                  o.decision,
                ]),
              ])
            }
          >
            Download test rows CSV
          </button>
        </section>
      </div>
      <h2>Generalisation</h2>
      {cases.map((c, i) => (
        <label key={i}>
          {["Training (clean truth)", "Independent holdout", "Same holdout after shift"][i]} · recall{" "}
          {ratio(c.tp, c.tp + c.fn)} · precision {ratio(c.tp, c.tp + c.fp)}
          <progress max={c.tp + c.fn || 1} value={c.tp} />
        </label>
      ))}
      <h3>Explain one decision</h3>
      <Slider label="Shifted row" min={1} max={2000} value={row} set={choose} />
      <p>
        Actual {r.label ? "event" : "ordinary"} · burst {r.burst.toFixed(3)} contributes {r.a.toFixed(3)},
        delay {r.delay.toFixed(3)} contributes {r.b.toFixed(3)}. The score {(r.a + r.b).toFixed(4)}{" "}
        {r.decision ? "meets" : "falls below"} the threshold {cut / 100}. Decisions use full precision.
      </p>
      <details>
        <summary>Method, provenance and limitations</summary>
        <p>
          All data are generated here. Each feature adds two independent uniform draws minus one. Positive
          offsets are 0.65 and 0.45. The 800 training rows have 50% event probability. Only fitting labels can
          flip. Estimated centres for ordinary and event rows are{" "}
          {means.map((m) => "(" + m.map((v) => v.toFixed(3)).join(", ") + ")").join(" and ")}.
        </p>
        <p>
          Each term multiplies distance from the midpoint by the difference between centres. At zero threshold
          this picks the nearest centre. The score is uncalibrated. The test set is separate, but repeatedly
          tuning on it can bias an evaluation. A shift subtracts only from positive test bursts.
        </p>
        <p>
          Precision counts events among alerts. Recall counts alerts among events. The false alarm rate counts
          alerts among ordinary rows. A zero denominator is undefined. These assumptions cannot validate real
          detectors. Consider whether the operational cost and privacy impact of collecting a timing signal
          are justified.
        </p>
      </details>
    </>
  );
}
