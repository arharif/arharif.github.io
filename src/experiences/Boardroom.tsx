import {CasePin} from "@/academic/campus/CasePin"
import { useState } from "react";
import { Link,useSearchParams } from "react-router-dom";
import { TrendingDown, SlidersHorizontal, MapPinned } from "lucide-react";
import { z } from "@/academic/studio/schema";
import { Lever, Trend } from "@/academic/hybrid/Widgets";
import { forecast, profiles, domains } from "./budget";
import { Metrics, Picker } from "./ui";
import { csv, download, useLocal } from "./storage";
const strategy = z
  .object({
    budget: z.number().int().min(70).max(1400).multipleOf(10),
    effect: z.number().int().min(20).max(90),
    money: z.array(z.number().int().min(0).max(1400)).length(7),
  })
  .refine((s) => s.money.some(Boolean) && s.money.reduce((a, b) => a + b, 0) <= s.budget);
const checks = [
  "Confirm decision rights",
  "Inventory privileged roles",
  "Agree a classification scheme",
  "Verify system ownership",
  "Confirm alert sources",
  "Agree recovery objectives",
  "Document service boundaries",
];
export default function Boardroom() {
  const [params]=useSearchParams()
  const [id,pick]=useState(()=>/^[012]$/.test(params.get("profile")??"")?Number(params.get("profile")):0);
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
    [money, spend] = useState(domains.map(() => 50)),
    [show, build] = useState(false);
  const { value: pins, save, message } = useLocal("strategies-" + id, z.array(strategy).max(2), []);
  const plan = forecast(id, budget, money, effect);
  const schedule = plan.rows.filter((r) => r.spend > 0).sort((a, b) => b.benefit - a.benefit);
  const ready = plan.left >= 0 && schedule.length > 0;
  const sequence = schedule.map((r, i) => [
    i + 1,
    r.domain,
    r.action,
    r.spend,
    r.benefit.toFixed(2),
    "Assign owner",
    checks[domains.indexOf(r.domain)],
    i ? "After review of step " + i : "Budget approval",
  ]);
  function spread(risk: boolean) {
    const amounts = domains.map((_, i) =>
      Math.floor(budget * (risk ? profiles[id].weights[i] / 100 : 1 / 7)),
    );
    amounts[0] += budget - amounts.reduce((a, b) => a + b, 0);
    spend(amounts);
  }
  const method =
    "Fictional model in USD thousands. Starting weights divide 100 exposure points across domains. Each reduction equals weight × effectiveness × spend / (50 + spend). The capability index averages 4 × spend / (100 + spend) across domains. The curve assumes proportional rollout. These educational indices do not measure risk reduction or certification.";
  const compared = pins.map((s) => ({
    s,
    own: forecast(id, s.budget, s.money, s.effect),
    matched: forecast(id, s.budget, s.money, effect),
  }));
  const memo = [
    "X1 · Decision memorandum",
    profiles[id].name,
    "Priority · domain · action · USD thousands · reduction · owner · prerequisite · sequence",
    "Budget " + budget + " / unallocated " + plan.left,
    "Effectiveness " + effect + "% / remaining exposure " + plan.score.toFixed(2),
    "Capability " + plan.level.toFixed(2) + " of 4",
    ...compared.map(
      ({ s, own, matched }) =>
        "Pinned budget " +
        s.budget +
        "k / exposure " +
        own.score.toFixed(2) +
        " at " +
        s.effect +
        "% / at same effectiveness " +
        matched.score.toFixed(2),
    ),
    ...sequence.map((r) => r.join(" · ")),
    method,
  ].join("\n");
  return (
    <>
      <CasePin step={7} body={ready?[profiles[id].name,method,"Budget "+budget+" · Effect "+effect+"% · Model residual "+plan.score.toFixed(2),...sequence.map(r=>r.join(" · "))].join("\n"):""}/>
      <div className="xp-split hx-plan">
        <section className="hx-paper hx-pad">
          <h2>
            <SlidersHorizontal />
            Investment allocation
          </h2>
          <Lever
            label="Available budget"
            min={70}
            max={1400}
            step={10}
            value={budget}
            set={set}
            unit="k USD"
          />
          <div className="hx-actions">
            <button onClick={() => spread(false)}>Equal shares</button>
            <button onClick={() => spread(true)}>Weight by risk</button>
          </div>
          {domains.map((d, i) => (
            <Lever
              key={d}
              label={d}
              value={money[i]}
              unit="k"
              max={Math.max(money[i], budget)}
              set={(v) => spend(money.map((n, j) => (i === j ? v : n)))}
            />
          ))}
          <p>
            Allocate in thousands of US dollars. Changing the budget leaves allocations intact until you
            redistribute them.
          </p>
        </section>
        <aside className="hx-box hx-pad">
          <h2>
            <TrendingDown />
            Portfolio outlook
          </h2>
          <p>Residual exposure · modelled points by share of investment deployed</p>
          <Trend
            values={[0, 0.25, 0.5, 0.75, 1].map(
              (f) =>
                +forecast(
                  id,
                  budget,
                  money.map((n) => n * f),
                  effect,
                ).score.toFixed(1),
            )}
            labels={["Current", "25%", "50%", "75%", "Target"]}
            unit="points"
          />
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
          <Lever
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
            {forecast(id, budget, money, effect + 10).score.toFixed(1)} points.
          </p>
          <div className="hx-actions">
            <button
              disabled={!ready}
              onClick={() => {
                if (pins.length < 2 || confirm("Replace the oldest pinned strategy?"))
                  save([{ budget, effect, money }, ...pins.slice(0, 1)]);
              }}
            >
              Pin strategy
            </button>
            <button
              className="hx-btn primary"
              disabled={!ready}
              onClick={() => {
                build(true);
                requestAnimationFrame(() => document.getElementById("roadmap")?.focus());
              }}
            >
              Build roadmap
            </button>
          </div>
          <small role="status">{message}</small>
        </aside>
      </div>
      {pins.length > 0 && (
        <section className="hx-box hx-pad">
          <h2>Compare saved strategies</h2>
          {compared.map(({ s, own, matched }, i) => (
            <div key={i} className="hx-actions">
              <p>
                Pinned budget {s.budget}k · exposure {own.score.toFixed(1)} at {s.effect}% · change{" "}
                {(plan.score - matched.score).toFixed(1)} at the same effectiveness · capability{" "}
                {own.level.toFixed(2)}/4
              </p>
              <button
                onClick={() => {
                  set(s.budget);
                  spend(s.money);
                  adjust(s.effect);
                }}
              >
                Load {i + 1}
              </button>
              <button
                onClick={() => {
                  if (confirm("Remove this strategy?")) save(pins.filter((_, j) => i !== j));
                }}
              >
                Remove {i + 1}
              </button>
            </div>
          ))}
        </section>
      )}
      <section className="hx-box hx-pad">
        <h2>
          <MapPinned />
          Decision summary
        </h2>
        {ready && (
          <p>
            Prioritise {schedule[0].domain.toLowerCase()} for the largest modelled reduction of{" "}
            {schedule[0].benefit.toFixed(2)} points. {plan.left}k remains available.
          </p>
        )}
        <div className="hx-actions">
          <button disabled={!ready} onClick={() => download("decision.txt", memo)}>
            Decision memorandum
          </button>
          <button
            disabled={!ready}
            onClick={() =>
              csv("roadmap", [
                [
                  "Priority",
                  "Domain",
                  "Action",
                  "USD thousands",
                  "Reduction",
                  "Owner",
                  "Prerequisite",
                  "Sequence",
                ],
                ...sequence,
              ])
            }
          >
            Roadmap CSV
          </button>
          <button disabled={!ready} onClick={() => window.print()}>
            Print decision memo
          </button>
          <Link to="/x1-academic/implement-plan?view=planner">Implementation planner →</Link>
        </div>
      </section>
      <section className="hx-box hx-pad" id="roadmap" tabIndex={-1}>
        <h2>Implementation sequence</h2>
        <p>Funded actions ranked by simulated benefit. Confirm prerequisites before committing.</p>
        {ready &&
          sequence.map((row, i) => (
            <p key={i}>
              <strong>{row.slice(0, 3).join(" · ")}</strong> · USD {row[3]}k · {row[4]} points
              {show && " · " + row.slice(5).join(" · ")}
            </p>
          ))}
        <details>
          <summary>Exposure before → after</summary>
          {plan.rows.map((r) => (
            <label key={r.domain}>
              {r.domain} · {r.weight} → {r.residual.toFixed(1)}
              <progress max={30} value={r.residual} />
            </label>
          ))}
        </details>
        <p>{method}</p>
      </section>
    </>
  );
}
