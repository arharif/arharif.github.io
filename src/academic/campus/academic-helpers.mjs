/** Pure presentation helpers. The existing assessment engine remains authoritative. */
const clean = v => typeof v === 'string' ? v.trim().toLocaleLowerCase('en') : '';
export function searchItems(items, query, group = 'all') {
  const tokens = clean(query).split(/\s+/).filter(Boolean);
  return items.filter(item => {
    if (group !== 'all' && item.group !== group) return false;
    const hay = [item.id,item.title,item.group,item.summary,...(item.keywords ?? [])].map(clean).join(' ');
    return tokens.every(term => hay.includes(term));
  });
}
export function chooseSelection(items, selectedId) {
  return items.some(item => item.id === selectedId) ? selectedId : items[0]?.id ?? null;
}
/** Summarises provided state only. No score recomputation or compliance assertion. */
export function coverageSummary(items) {
  const output = {total:items.length, applicable:0, excluded:0, rated:0, unrated:0, atTarget:0, belowTarget:0, noTarget:0, evidenceReviewed:0};
  for (const item of items) {
    if (item.applicable === false) { output.excluded++; continue; }
    output.applicable++;
    if (item.evidenceReviewed === true) output.evidenceReviewed++;
    if (typeof item.current !== 'number' || !Number.isFinite(item.current)) { output.unrated++; continue; }
    output.rated++;
    if (typeof item.target !== 'number' || !Number.isFinite(item.target)) output.noTarget++;
    else if (item.current >= item.target) output.atTarget++;
    else output.belowTarget++;
  }
  return output;
}
