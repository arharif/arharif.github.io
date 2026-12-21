import type { ContentRecord } from "@/content/types";

export function topicPath(slug: string) {
  return "/professional/topic/?topic=" + encodeURIComponent(slug);
}

export function articlePath(row: ContentRecord, topic = row.topic) {
  return topic?.universe === "professional"
    ? topicPath(topic.slug) + "#" + encodeURIComponent(row.slug)
    : readerPath(row);
}


export function readerPath(row: Pick<ContentRecord, "slug">) {
  return "/insights-innovation/read/?article=" + encodeURIComponent(row.slug);
}
