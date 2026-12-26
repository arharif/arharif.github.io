// Teaching assumptions in fictional units. Never alter live risk or framework scores.
export function allocation(
  recovery: number,
  verification: number,
  urgent: boolean,
) {
  if (
    [recovery, verification].some(
      (n) => !Number.isInteger(n) || n < 0 || n > 100,
    )
  )
    throw Error("Allocation outside the exercise range");
  const minimum = urgent ? 60 : 40;
  const remaining = 100 - recovery - verification;
  const coverage = Math.min(recovery, minimum);
  const assurance = Math.min(verification, 100 - minimum);
  const score = remaining < 0 ? 0 : coverage + assurance;
  const outcome =
    remaining < 0
      ? "Funding refused. The proposal exceeds authority by " +
        -remaining +
        " units. Rebalance before approval."
      : coverage < minimum
        ? "The recovery rehearsal is underfunded by " +
          (minimum - coverage) +
          " units. Keep the alternate service on standby."
        : assurance < 100 - minimum
          ? "Evidence testing falls short by " +
            (100 - minimum - assurance) +
            " units. Restrict the assurance statement until retest."
          : "The rehearsal and independent retest can proceed. Report outcomes before revising any risk rating.";
  return {
    minimum,
    remaining,
    score,
    outcome,
    label: recovery + " continuity and " + verification + " assurance",
  };
}
