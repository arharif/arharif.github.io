export const indexOf = (s: string | null, length: number) => {
  const n = Number(s);
  return Number.isInteger(n) && n >= 0 && n < length ? n : 0;
};
export function Picker({
  label,
  items,
  value,
  set,
}: {
  label: string;
  items: string[];
  value: number;
  set: (n: number) => void;
}) {
  return (
    <label className="xp-picker">
      {label}
      <select value={value} onChange={(e) => set(Number(e.target.value))}>
        {items.map((s, i) => (
          <option key={s} value={i}>
            {s}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Metrics({ items }: { items: [string, string | number][] }) {
  return (
    <dl className="xp-metrics">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Slider({
  label,
  value,
  min = 0,
  max,
  step = 1,
  set,
  unit = "",
}: {
  label: string;
  value: number;
  min?: number;
  max: number;
  step?: number;
  set: (n: number) => void;
  unit?: string;
}) {
  return (
    <label className="xp-slider">
      {label}
      <b>
        {value}
        {unit}
      </b>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => set(Number(e.target.value))}
      />
    </label>
  );
}
