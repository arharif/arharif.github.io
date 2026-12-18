function normal(text: string) {
  return text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
export function searchTerms(query: string) {
  return [...new Set(normal(query).split(" ").filter(Boolean))];
}
export function matchesTerms(text: string, terms: string[]) {
  if (!terms.length) return true;
  const index = normal(text);
  return terms.every(term => index.includes(term));
}
