import { useState } from "react";
import { forecast, profiles, domains } from "./budget";
import { Metrics, Picker, Slider } from "./ui";
import { csv, download } from "./storage";
export default function Boardroom() {
  const [id, pick] = useState(0);
  return (
    <>
      <Picker label="Fictional organisation" items={profiles.map((p) => p.name)} value={id} set={pick} />
      <Budget key={id} id={id} />
    </>
  );
}
function Budget({ id }: { id: number }) {
  const [budget, set] = useState(350),
    [effect, adjust] = useState(70),
    [money, spend] = useState(domains.map(() => 50));
  const [pin, save] = useState<{ money: number[]; budget: number }>();
  const plan = forecast(id, budget, money, effect);
  const previous = pin && forecast(id, pin.budget, pin.money, effect);
  const schedule = plan.rows.filter((r) => r.spend > 0).sort((a, b) => b.benefit - a.benefit);
  const ready = plan.left >= 0 && schedule.length > 0;
  function spread(risk: boolean) {
    const split = domains.map((_, i) => Math.floor(budget * (risk ? profiles[id].weights[i] / 100 : 1 / 7)));
    split[0] += budget - split.reduce((a, b) => a + b, 0);
    spend(split);
  }
  const method =
    "Fictional model, USD thousands. Each starting weight is an assumed share of 100 exposure points. Reduction = weight × effectiveness × spend / (50 + spend). A capability proxy per domain is 4 × spend / (100 + spend), averaged without weights. The constants model diminishing returns. Values are educational indices, independent of actual risk, assessment scores or certification.";
  const memo = [
    "X1 • Decision memorandum",
    profiles[id].name,
    "Budget " + budget + " / unallocated " + plan.left,
    "Effectiveness " + effect + "% / remaining exposure " + plan.score.toFixed(2),
    "Capability " + plan.level.toFixed(2) + " of 4",
    previous ? "Pinned exposure at same effectiveness " + previous.score.toFixed(2) : "",
    ...schedule.map(
      (r, i) => i + 1 + ". " + r.action + " · " + r.spend + "k / reduction " + r.benefit.toFixed(2),
    ),
    method,
  ].join("\n");
  return (
    <>
      <div className="xp-split">
        <section>
          <Slider
            label="Available budget"
            value={budget}
            min={70}
            max={1400}
            step={10}
            unit="k USD"
            set={set}
          />
          <div className="xp-row">
            <button onClick={() => spread(false)}>Equal shares</button>
            <button onClick={() => spread(true)}>Weight by risk</button>
          </div>
          {domains.map((d, i) => (
            <Slider
              key={d}
              label={d}
              value={money[i]}
              unit="k"
              max={Math.max(money[i], budget)}
              set={(v) => spend(money.map((n, j) => (i === j ? v : n)))}
            />
          ))}
        </section>
        <aside className="xp-panel">
          <h2>Portfolio outlook</h2>
          <Metrics
            items={[
              ["Unallocated", plan.left + "k"],
              ["Exposure", plan.score.toFixed(1)],
              ["Capability", plan.level.toFixed(2) + "/4"],
            ]}
          />
          {!ready && (
            <p role="alert">
              {plan.left < 0
                ? "Reduce allocations by " + -plan.left + "k before approval."
                : "Allocate funding to at least one domain."}
            </p>
          )}
          <Slider
            label="Assumed maximum effectiveness"
            value={effect}
            min={20}
            max={90}
            unit="%"
            set={adjust}
          />
          <p>
            At {effect - 10}% and {effect + 10}%, residual exposure ranges from{" "}
            {forecast(id, budget, money, effect - 10).score.toFixed(1)} to{" "}
            {forecast(id, budget, money, effect + 10).score.toFixed(1)}.
          </p>
          <button disabled={!ready} onClick={() => save({ budget, money })}>
            Pin strategy
          </button>
          {previous && (
            <p role="status">
              Pinned budget {pin?.budget}k · exposure {previous.score.toFixed(1)} · change{" "}
              {(plan.score - previous.score).toFixed(1)} at the same effectiveness.
            </p>
          )}
          <h3>Exposure before → after</h3>
          {plan.rows.map((r) => (
            <label key={r.domain}>
              {r.domain} · {r.weight} → {r.residual.toFixed(1)}
              <progress max={30} value={r.residual} />
            </label>
          ))}
        </aside>
      </div>
      <h2>Implementation sequence</h2>
      <p>Funded initiatives ranked by modelled reduction. Validate actual dependencies before committing.</p>
      {schedule.map((r, i) => (
        <p key={r.domain}>
          {i + 1}. {r.action} · USD {r.spend}k · {r.benefit.toFixed(2)} points
        </p>
      ))}
      <div className="xp-row">
        <button disabled={!ready} onClick={() => download("decision.txt", memo)}>
          Decision memorandum
        </button>
        <button
          disabled={!ready}
          onClick={() =>
            csv("roadmap", [
              ["Priority", "Domain", "Action", "USD thousands", "Reduction"],
              ...schedule.map((r, i) => [i + 1, r.domain, r.action, r.spend, r.benefit.toFixed(2)]),
            ])
          }
        >
          Roadmap CSV
        </button>
      </div>
      <p>{method}</p>
    </>
  );
}
