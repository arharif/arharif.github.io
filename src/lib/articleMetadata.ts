import type { ContentRecord } from "@/content/types";

const formatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});

export function articleDate(item: Pick<ContentRecord, "publishedAt" | "createdAt">) {
  const source = item.publishedAt ?? item.createdAt;
  const date = new Date(source);
  return Number.isFinite(date.valueOf()) ? { value: date.toISOString(), label: formatter.format(date) } : null;
}

export function relatedContent(item: ContentRecord, candidates: ContentRecord[]) {
  const tags = new Set(item.tags?.map(tag => tag.toLowerCase()));
  return candidates
    .filter(row => row.id !== item.id && row.status === "published" && row.contentType !== "game")
    .map(row => ({
      row,
      score: (item.topicId && item.topicId === row.topicId ? 4 : 0)
        + (item.topic?.category && item.topic.category === row.topic?.category ? 2 : 0)
        + (row.tags?.filter(tag => tags.has(tag.toLowerCase())).length ?? 0),
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ row }) => row);
}
