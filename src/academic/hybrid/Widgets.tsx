import { useState, useEffect } from "react";
export function Trend({
  values,
  labels,
  unit,
  amber = false,
}: {
  values: number[];
  labels: string[];
  unit: string;
  amber?: boolean;
}) {
  const max = Math.max(...values, 1);
  const points = values.map((v, i) => [26 + (i * 308) / Math.max(values.length - 1, 1), 96 - (80 * v) / max]);
  const line = points.map((p) => p.join(",")).join(" ");
  return (
    <figure className="hx-trend" style={{ color: amber ? "var(--warn)" : "var(--mint)" }}>
      <svg
        viewBox="0 0 360 126"
        role="img"
        aria-label={labels.map((label, i) => label + " " + values[i] + " " + unit).join(", ")}
      >
        {[16, 36, 56, 76, 96].map((y) => (
          <path key={y} d={"M8 " + y + "H352"} stroke="var(--line)" />
        ))}
        <polygon
          points={"26,96 " + line + " " + points[points.length - 1][0] + ",96"}
          fill="currentColor"
          opacity=".14"
        />
        <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2.7" strokeLinejoin="round" />
        {points.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="4" fill="currentColor" />
            <text x={x} y={y - 7} fontSize="12" textAnchor="middle" fill="currentColor">
              {values[i].toLocaleString("en-US")}
            </text>
            <text x={x} y="117" fontSize="12" textAnchor="middle" fill="var(--soft)">
              {labels[i]}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}
export function Lever({
  label,
  value,
  min = 0,
  max,
  step = 1,
  unit,
  set,
}: {
  label: string;
  value: number;
  min?: number;
  max: number;
  step?: number;
  unit: string;
  set: (v: number) => void;
}) {
  const [raw, type] = useState(String(value));
  useEffect(() => type(String(value)), [value]);
  const valid = raw !== "" && +raw >= min && +raw <= max && (+raw - min) % step === 0;
  return (
    <div className="hx-lever">
      <span>{label}</span>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={value + " " + unit}
        onChange={(e) => {
          type(e.target.value);
          set(e.target.valueAsNumber);
        }}
      />
      <input
        type="number"
        aria-label={label + " in " + unit}
        min={min}
        max={max}
        step={step}
        value={raw}
        aria-invalid={!valid}
        onBlur={() => type(String(value))}
        onChange={(e) => {
          const n = e.target.valueAsNumber;
          type(e.target.value);
          if (n >= min && n <= max && (n - min) % step === 0) set(n);
        }}
      />
      <span>{unit}</span>
      {!valid && (
        <span role="alert">
          Use {min}–{max} in steps of {step}. Current value stays at {value}.
        </span>
      )}
    </div>
  );
}
