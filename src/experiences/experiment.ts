export function interval(success: number, total: number) {
  if (!total) return "undefined";
  const z = 1.96,
    p = success / total,
    mid = p + (z * z) / (2 * total),
    width = z * Math.sqrt((p * (1 - p) + (z * z) / (4 * total)) / total);
  return [mid - width, mid + width]
    .map((v) => ((100 * v) / (1 + (z * z) / total)).toFixed(1) + "%")
    .join(" – ");
}
export function experiment(
  prevalence: number,
  noise: number,
  shift: number,
  threshold: number,
  seed: number,
) {
  let x = seed;
  function uniform() {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0;
    return x / 4294967296;
  }
  function sample(size: number, prior: number) {
    return Array.from({ length: size }, () => {
      const label = Number(uniform() < prior / 100);
      const burst = uniform() + uniform() - 1 + label * 0.65;
      const delay = uniform() + uniform() - 1 + label * 0.45;
      return { label, burst, delay, flip: uniform() };
    });
  }
  const training = sample(800, 50),
    test = sample(2000, prevalence);
  const classes = [0, 1].map((y) =>
    training.filter((r) => (r.flip < noise / 100 ? 1 - r.label : r.label) === y),
  );
  const means = classes.map((c) => [
    c.reduce((a, r) => a + r.burst, 0) / c.length,
    c.reduce((a, r) => a + r.delay, 0) / c.length,
  ]);
  const part = (v: number, i: number) => (v - (means[1][i] + means[0][i]) / 2) * (means[1][i] - means[0][i]);
  function evaluate(data: typeof test, move: number) {
    let tp = 0,
      fp = 0,
      fn = 0,
      tn = 0;
    const rows = data.map((r) => {
      const burst = r.burst - (move / 100) * r.label;
      const a = part(burst, 0),
        b = part(r.delay, 1);
      const positive = a + b >= threshold / 100;
      if (positive) {
        if (r.label) tp++;
        else fp++;
      } else if (r.label) fn++;
      else tn++;
      return { burst, delay: r.delay, a, b, label: r.label, decision: Number(positive) };
    });
    return { tp, fp, fn, tn, rows };
  }
  return { fit: evaluate(training, 0), test: evaluate(test, 0), drift: evaluate(test, shift), means };
}
