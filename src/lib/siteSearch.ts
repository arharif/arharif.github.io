import { useLocation } from "react-router-dom";
import { resolveAssistantSection } from "@/components/site-assistant/assistantContext";
import { matchesTerms, searchTerms } from "./searchTerms";
import { editions } from '@/academic/console/editions';
import { activeGames } from '@/components/arcade/entertainment/catalogue';
import { useEffect, useMemo, useState } from "react";
import { publicCatalogue } from "@/lib/cms";
import { searchIndex } from "@/data/searchIndex";
import { articlePath, readerPath } from "@/lib/articlePath";
import type { TopicRecord } from "@/content/types";

export type Result = { reader?: string; id: string; title: string; path: string; description?: string; keywords?: string[] };

const tools: Result[] = [
  {id:"atlas",title:"X1 Knowledge Atlas",path:"/knowledge-atlas",description:"Map framework evidence for recovery, access, incidents and AI oversight.",keywords:["framework mapping","crosswalk"]},
  {id:"lab",title:"X1 Decision Lab",path:"/decision-lab",description:"Simulate payment recovery, compare capacity and print a decision brief.",keywords:["backlog","operational resilience"]},
  {id:"research-shelf",title:"Research by Anass Rharif",path:"/insights-innovation#research",description:"AI for IoT and IIoT security, intrusion detection research, preprint and conference programme."},
  { id: "assurance", title: "Assurance Studio", path: "/x1-academic/assess-simulate?view=assurance", description: "Validate evidence, track decisions and export executive reports." },
  { id: "risk", title: "Cyber risk simulator", path: "/x1-academic/assess-simulate?view=risk", description: "Estimate loss exposure and compare risk treatments.", keywords: ["demo", "risk", "security"] },
  { id: "profile", title: "Framework profile", path: "/x1-academic/explore?view=profile", description: "Assess controls and requirements across X1 Academic." },
  { id: "ai", title: "AI experiment", path: "/x1-academic/assess-simulate?view=experiment", description: "Compare AI governance and risk scenarios." },
  { id: "planner", title: "Project dashboard", path: "/x1-academic/implement-plan?view=planner", description: "Plan and track control implementation." },
  { id: "graph", title: "Knowledge graph", path: "/x1-academic/explore?view=graph", description: "Explore relationships between cybersecurity controls." },
  { id: "matrix", title: "Risk matrix", path: "/x1-academic/assess-simulate?view=matrix", description: "Compare security risks by likelihood and impact." },
  { id: "flow", title: "Data flow map", path: "/x1-academic/assess-simulate?view=flow", description: "Explore data flows and their security controls." },
  { id: "executive", title: "Executive summary", path: "/x1-academic/assess-simulate?view=executive", description: "Review risk and control outcomes for leadership." },
  { id: "governance", title: "Governance radar", path: "/x1-academic/explore?view=governance", description: "Review governance coverage across the framework." },
  ...Object.entries(editions).map(([id, edition]) => ({
    id, title: id === "dora" ? "DORA" : id === "gdpr" ? "GDPR" : id === "eu-ai-act" ? "EU AI Act" : edition.edition,
    description: edition.description, path: "/x1-academic?standard=" + id,
    keywords: [edition.name, edition.category, "standard", "framework", "assessment"],
  })),
  ...searchIndex.filter((item) => !["admin", "landing", "games", "personal", "tech", "submitting"].includes(item.id)),
];

const games: Result[] = activeGames.map((game) => ({
  id: game.key, title: game.title, path: "/games?game=" + game.key, description: game.objective, keywords: ["game", "play"],
}));

type Published = { limited?: boolean; topics: Result[]; articles: Result[] };
const empty: Published = { topics: [], articles: [] };
let inFlight: Promise<Published> | undefined;

function publications() {
  if (inFlight) return inFlight;
  inFlight = publicCatalogue()
    .then(({topics, rows, limited}) => {
      const byId = new Map(topics.map((topic) => [topic.id, topic]));
      return {
        limited, topics: topics.map((topic: TopicRecord) => ({
          id: topic.id, title: topic.title, description: topic.description, keywords: [topic.category],
          path: topic.universe === "professional"
            ? "/professional/topic/" + encodeURIComponent(topic.slug)
            : "/insights-innovation?q=" + encodeURIComponent(topic.title),
        })),
        articles: rows.filter((row) => row.status === "published" && row.contentType !== "game").map((row) => {
          const topic = row.topic ?? byId.get(row.topicId);
          return { id: row.id, title: row.title, description: row.excerpt, path: articlePath(row, topic), reader: readerPath(row), keywords: [...(row.tags ?? []), topic?.title ?? "", topic?.category ?? "", row.authorName ?? "", row.body] };
        }),
      };
    })
    .finally(() => { inFlight = undefined; });
  return inFlight;
}

export function useSiteSearch(query: string, limit = 16, saved?: (group: string, item: Result) => boolean) {
  const academic = resolveAssistantSection(useLocation().pathname) === "academic";
  const [published, setPublished] = useState(empty);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    publications().then((result) => {
      if (current) {
        setPublished(result);
        setStatus(result.limited ? "error" : "ready");
      }
    }).catch(() => { if (current) setStatus("error"); });
    return () => { current = false; };
  }, [attempt]);

  const groups = useMemo(() => {
    const terms = searchTerms(query);
    const find = (group: string, items: Result[]) => items.filter(item => (!saved || saved(group, item)) && matchesTerms(
      [item.title, item.description, ...(item.keywords ?? [])].join(" "), terms
    )).slice(0, limit);
    return [
      { title: "Tools", items: find("Tools", academic ? tools.filter(item => item.id !== "research-shelf") : tools) },
      { title: "Articles", items: find("Articles", published.articles) },
      { title: "Topics", items: find("Topics", published.topics) },
      { title: "Games", items: find("Games", games) },
    ];
  }, [query, published, limit, saved, academic]);

  return { groups, articles: published.articles, status, retry: () => { setStatus("loading"); setAttempt((value) => value + 1); } };
}
