import { matchesTerms, searchTerms } from "@/lib/searchTerms";
import { articlePath, readerPath } from "@/lib/articlePath";
import { EditorialImage } from '@/components/EditorialImage';
import { useEffect, useState, useSyncExternalStore } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowUpRight,
  BookOpen,
  Brain,
  Cpu,
  Globe,

  Lightbulb,
  Monitor,
  Search,
  TrendingUp,
  X,
} from "lucide-react";
import { publicCatalogue } from "@/lib/cms";
import type { ContentRecord } from "@/content/types";
import { Bookmark, isBookmarked, subscribeBookmarks } from "@/components/Bookmark";
import "./insights.css";
import { readingStats } from "@/lib/readingTime";
import { articleDate } from "@/lib/articleMetadata";

function Philosopher({size}: {size: number}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M6 8c0-4 3-6 7-5 3 0 5 3 4 6l2 3-2 1c0 3-1 5-4 5h-1l1 2 4 1H5l4-3v-3c-2-1-3-4-3-7Z"/><path d="m7 9 3-2 1-2 4 1m-3 6 2 2 3-1m-5 2 2 2m-1-7h2"/>
  </svg>;
}
const topics = [
  ["Technology", Monitor, /technology|professional|security|cyber|computing/i],
  ["Ideas", Lightbulb, /ideas?|reflection|creative|thinking/i],
  ["Philosophy", Philosopher, /philosoph|existential/i],
  ["Human Behaviour", Brain, /behavio[u]?r|psycholog|human factor/i],
  ["Emerging Trends", TrendingUp, /emerging|trends?|quantum/i],
  ["AI", Cpu, /\bai\b|artificial intelligence|machine learning/i],
  ["Books", BookOpen, /books?|literar/i],
  ["Anime", Globe, /anime|manga/i],
] as const;
function taxonomy(item: ContentRecord) {
  return [
    item.topic?.title,
    item.topic?.universe,
    item.topic?.category,
    item.topic?.subcategory,
    item.contentType,
    ...(item.tags || []),
    item.authorName,
    item.title,
    item.excerpt,
  ].join(" ");
}
function cover(item: ContentRecord, index: number) {
  if (item.coverImageUrl?.startsWith("https://")) return item.coverImageUrl;
  return (
    "/art/editorial-" +
    (item.topic?.category.includes("Anime")
      ? 2
      : item.topic?.category === "Books"
        ? 3
        : index % 2) +
    ".webp"
  );
}
function EditorialCard({ row, index, lead = false }: { row: ContentRecord; index: number; lead?: boolean }) {
  const date = articleDate(row);
  const Heading = lead ? "h2" : "h3";
  return <article className={`editorial-card${lead ? " editorial-lead" : ""}`}>
    <Bookmark id={row.id} title={row.title} />
    <Link to={row.topic?.universe === "professional" ? articlePath(row) : readerPath(row)}>
      <EditorialImage
        src={cover(row, index)}
        fallbackSrc={`/art/editorial-${index % 4}.webp`}
        alt=""
        width={760}
        height={420}
        loading={lead ? "eager" : "lazy"}
        decoding="async"
        onError={event => {
          if (!event.currentTarget.src.includes("/art/editorial-"))
            event.currentTarget.src = `/art/editorial-${index % 4}.webp`;
        }}
      />
      <div className="editorial-copy">
        <p className="editorial-category">{row.topic?.category || row.contentType.replace(/_/g, " ")}</p>
        <Heading>{row.title}</Heading>
        {row.excerpt && <p className="editorial-excerpt">{row.excerpt}</p>}
        <div className="editorial-facts">
          {date && <time dateTime={date.value}>{date.label}</time>}
          {row.authorName && <span>{row.authorName}</span>}
          <span>{readingStats(row.body ?? "", row.readingMinutes).minutes} min read</span>
        </div>
      </div>
    </Link>
  </article>;
}

export default function Insights() {
  const [items, setItems] = useState<ContentRecord[]>([]);
  const [params, setParams] = useSearchParams();
  const query = (params.get("q") ?? "").slice(0, 160);
  const category = params.get("category") ?? "";
  const savedOnly = params.get("view") === "bookmarks";
  function setFilter(name: string, value: string) {
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  }
  const savedIds = useSyncExternalStore(
    subscribeBookmarks,
    () => items.filter(item => isBookmarked(item.id)).map(item => item.id).join(","),
  );
  const saved = new Set(savedIds ? savedIds.split(",") : []);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [limited, setLimited] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let live = true;
    setStatus("loading");
    publicCatalogue()
      .then(({rows, topics: taxonomies, limited}) => {
        if (!live) return;
        setLimited(limited);
        const byId = new Map(taxonomies.map((topic) => [topic.id, topic]));
        setItems(
          rows
            .filter(
              (row) => row.status === "published" && row.contentType !== "game",
            )
            .map((row) => ({
              ...row,
              topic: row.topic || byId.get(row.topicId),
            }))
            .sort((left, right) => (articleDate(right)?.value ?? "").localeCompare(articleDate(left)?.value ?? "")),
        );
        setStatus("ready");
      })
      .catch(() => {
        if (live) setStatus("error");
      });
    return () => {
      live = false;
    };
  }, [attempt]);
  const filter = topics.find(([name]) => name === category);
  const words = searchTerms(query);
  const filtered = items.filter(
    (row) =>
      (!savedOnly || saved.has(row.id)) &&
      (!filter || filter[2].test(taxonomy(row))) &&
      matchesTerms(taxonomy(row) + " " + row.body, words),
  );
  const unfiltered = !query.trim() && !category && !savedOnly;
  const lead = unfiltered ? filtered.find(item => item.featured) ?? filtered[0] : undefined;
  const remaining = lead ? filtered.filter(item => item.id !== lead.id) : filtered;
  return (
    <section className="insights">
      <header className="insights-hero">
        <picture className="insights-panorama" aria-hidden="true">
          <source media="(max-width: 620px)" srcSet="/art/insights-observatory-mobile.webp" />
          <img src="/art/insights-observatory.webp" alt="" width="1536" height="513" fetchPriority="high" decoding="async" />
        </picture>
        <div className="insights-hero-copy">
        <h1>X1 Insights &amp; Innovation<span>.</span></h1>
        <p className="insights-intro">
          Articles on technology, philosophy, human behaviour and emerging trends.
        </p>
        <div className="insights-hero-actions">
          <a href="#published-insights">Explore Insights <ArrowUpRight size={16} aria-hidden="true" /></a>
        </div>
        </div>
      </header>
      <nav className="x1-actions" aria-label="Explore ideas">
            <Link to="/idea-museum">Idea Museum →</Link>
            <Link to="/observatory">Research Observatory →</Link>
            <Link to="/counterargument">Counterargument →</Link>
            <Link to="/field-missions">Field Missions →</Link>
      </nav>
      <div className="insights-discovery" id="published-insights">
        <div className="insights-search">
          <Search size={19} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search insights"
            placeholder="Search articles and topics"
            value={query}
            maxLength={160}
            onChange={(e) => setFilter("q", e.target.value)}
          />
          {query && (
            <button aria-label="Clear search" onClick={() => setFilter("q", "")}>
              <X size={16} />
            </button>
          )}
        </div>
        <div className="cosmic-filters" role="group" aria-label="Article categories">
          {topics.map(([name, Icon]) => (
            <button
              key={name}
              aria-pressed={category === name}
              onClick={() => setFilter("category", category === name ? "" : name)}
            >
              <Icon size={16} />
              {name}
            </button>
          ))}
        </div>
      </div>
      {status === "ready" && <>
        {limited && <p role="status" className="py-3">Showing a limited edition while the live catalogue is unavailable. <button className="underline" onClick={() => retry(attempt + 1)}>Retry</button></p>}
        <div className="editorial-toolbar">
          <p>{unfiltered ? "The latest from X1" : `${filtered.length} ${filtered.length === 1 ? "article" : "articles"}`}</p>
          <button type="button" aria-pressed={savedOnly} onClick={() => setFilter("view", savedOnly ? "" : "bookmarks")}>
            Bookmarks{saved.size ? ` (${saved.size})` : ""}
          </button>
        </div>
        {lead && <div className="editorial-featured"><EditorialCard row={lead} index={items.indexOf(lead)} lead /></div>}
        {remaining.length > 0 && <section className="editorial-recent" aria-labelledby="recent-articles">
          <h2 id="recent-articles">{unfiltered ? "Recent articles" : savedOnly ? "Bookmarked articles" : "Matching articles"}</h2>
          <div className="editorial-grid">
            {remaining.map(row => <EditorialCard key={row.id} row={row} index={items.indexOf(row)} />)}
          </div>
        </section>}
      </>}
      <div className="insights-status" data-loading={status === "loading"} role="status">
        {status === "loading" ? (
          "Loading published articles…"
        ) : status === "error" ? (
          <>
            Articles could not be loaded.{" "}
            <button onClick={() => retry(attempt + 1)}>Retry</button>
          </>
        ) : !filtered.length ? (
          <>
            No published articles match this selection.{" "}
            <button
              onClick={() => setParams({}, { replace: true })}
            >
              Clear filters
            </button>
          </>
        ) : null}
      </div>
      <nav
        className="collection-links"
        aria-label="Browse existing collections"
      >
        <Link to="/professional">Technology &amp; Innovation →</Link>
        <Link to="/personal">Curiosities &amp; Philosophy →</Link>
      </nav>
    </section>
  );
}
