import {routes} from "../experiences/registry";
import { matchesTerms, searchTerms } from "./searchTerms";
import { editions } from '@/academic/console/editions';
import { catalog } from '@/components/arcade/playverse';
import { useEffect, useMemo, useState } from "react";
import { publicCatalogue } from "@/lib/cms";
import { searchIndex } from "@/data/searchIndex";
import { articlePath, readerPath, topicPath } from "@/lib/articlePath";
import type { TopicRecord } from "@/content/types";

export type Result = { reader?: string; id: string; title: string; path: string; description?: string; keywords?: string[] };

const tools: Result[] = [
  ...routes.filter(r=>r.area==="insights"||r.area==="games").map(({id,title,path,description,terms}) => ({id,title:"X1 "+title,path,description,keywords:terms})),
  ...[
    ["network","Networking","Configure the office network and validate packet delivery."],
    ["basics","Control Fundamentals","Restrict a payroll export and test recovery."],
    ["twins","Industry Twins","Test alternate carriers and replay queued events."],
    ["crisis","Crisis Room","Coordinate incident response and release decisions."],
    ["atlas","Knowledge Atlas","Connect vendor access, control evidence and findings."],
    ["field","Field Missions","Reconstruct a dispatch timeline."],
    ["assurance","Evidence & Assurance","Test coverage of a quarterly exit review."],
    ["decision","Decision Lab","Allocate working hours across competing risks."],
    ["executive","Executive Boardroom","Fund continuity work under a spending limit."],
    ["threat-model","AI & Agentic AI Threat Modelling","Test a fictional approval boundary."],
    ["oversight","AGI Security, Safety & Oversight","Set monitoring and intervention rules for a hypothetical system."]
  ].map(([id,title,description])=>({id:"lab-"+id,title,description,path:"/x1-academic/?desk=labs&item="+id,keywords:["cyber lab","simulation"]})),
  ...[
    ["scope","Scope","Document boundaries, decisions and assets."],
    ["assess","Assessment","Check applicability and record findings."],
    ["plan","Implementation plan","Assign tickets, resources and dependencies."],
    ["evidence","Evidence register","Review control testing and supporting records."],
    ["risks","Risk register","Compare inherent and residual risk in the matrix."],
    ["roadmap","Roadmap","Manage funding and remediation projects."],
    ["board","Boardroom","Review CEO, CFO and CISO decisions and export reports."],
    ["workspaces","Workspaces","Create a project or recover local work."]
  ].map(([id,title,description])=>({id,title,description,path:"/x1-academic/?desk="+id})),
  ...Object.entries(editions).map(([id, edition]) => ({
    id, title: id === "dora" ? "DORA" : id === "gdpr" ? "GDPR" : id === "eu-ai-act" ? "EU AI Act" : edition.edition,
    description: edition.description, path: "/x1-academic/course/" + id + "/",
    keywords: [edition.name, edition.category, "standard", "framework", "assessment"],
  })),
  ...searchIndex.filter((item) => !["admin", "landing", "games", "personal", "tech", "submitting"].includes(item.id)),
];

const games: Result[] = catalog.map((game) => ({
  id: game.key, title: game.title, path: "/games?game=" + game.key, description: game.game?.objective || game.category, keywords: ["game", "play"],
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
            ? topicPath(topic.slug)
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
      { title: "Tools", items: find("Tools", tools) },
      { title: "Articles", items: find("Articles", published.articles) },
      { title: "Topics", items: find("Topics", published.topics) },
      { title: "Games", items: find("Games", games) },
    ];
  }, [query, published, limit, saved]);

  return { groups, articles: published.articles, status, retry: () => { setStatus("loading"); setAttempt((value) => value + 1); } };
}
