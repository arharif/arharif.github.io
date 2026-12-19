export type Searchable = {
  id: string;
  title: string;
  group: string;
  summary?: string;
  keywords?: string[];
};
export type Assessed = {
  applicable?: boolean;
  current?: number | null;
  target?: number | null;
  evidenceReviewed?: boolean;
};
export function searchItems<T extends Searchable>(
  items: readonly T[],
  query: string,
  group?: string,
): T[];
export function chooseSelection<T extends { id: string }>(
  items: readonly T[],
  selectedId: string | null,
): string | null;
export function coverageSummary(items: readonly Assessed[]): {
  total: number;
  applicable: number;
  excluded: number;
  rated: number;
  unrated: number;
  atTarget: number;
  belowTarget: number;
  noTarget: number;
  evidenceReviewed: number;
};
