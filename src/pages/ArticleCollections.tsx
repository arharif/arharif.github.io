import { Copy, Search } from "lucide-react";
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArticleView } from '@/components/ArticleView';
import { ContentCard } from '@/components/Cards';
import { TopicFilterBar } from '@/components/TopicFilterBar';
import { fieldNotes } from '@/lib/publicCatalogue';
import { publicCatalogue, listPublishedContent } from '@/lib/cms';
import { normalizeUniverse, universeMeta } from '@/lib/universe';
import { ContentRecord, TopicRecord } from '@/content/types';
import { articleDate, relatedContent } from '@/lib/articleMetadata';
import { safeStorage } from "@/lib/storage";
import { readerPath, topicPath, articlePath } from '@/lib/articlePath';

function useReadingMetadata(item: ContentRecord | TopicRecord | null) {
  useEffect(() => {
    if (!item) return;
    const isArticle = 'body' in item;
    const title = (isArticle ? item.metaTitle || item.title : item.title) + ' · X1 Insights';
    const description = (isArticle ? item.metaDescription || item.excerpt : item.description)?.slice(0, 200);
    document.title = title;
    for (const selector of ['og:title', 'twitter:title']) {
      document.querySelector(`meta[property="${selector}"]`)?.setAttribute('content', title);
    }
    if (description) {
      for (const selector of ['meta[name="description"]', 'meta[property="og:description"]', 'meta[property="twitter:description"]']) {
        document.querySelector(selector)?.setAttribute('content', description);
      }
    }
    const image = (isArticle ? item.ogImageUrl || item.coverImageUrl : item.coverImageUrl);
    const cover = publicCover(image);
    const sharingImage = cover || new URL("/art/insights.webp", window.location.origin).href;
    for (const selector of ['og:image', 'twitter:image']) {
      document.querySelector(`meta[property="${selector}"]`)?.setAttribute('content', sharingImage);
    }
    document.querySelector('meta[property="og:image:alt"]')?.setAttribute('content', cover ? item.title : "X1 Insights artwork");
    const url = isArticle
      ? new URL(readerPath(item), window.location.origin).href
      : new URL(topicPath(item.slug), window.location.origin).href;
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', url);
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
    if (!isArticle) return;
    if (item.status !== "published") return;
    const robots=document.querySelector<HTMLMetaElement>('meta[name="robots"]')
    const priorRobots=robots?.content
    const direct=location.pathname.replace(/\/+$/,"")==="/insights-innovation/read" && location.search===new URL(url).search
    if(robots&&direct)robots.content="index,follow,max-image-preview:large"
    const date = articleDate(item);
    const tags = {
      "og:type": "article",
      "article:published_time": date?.value,
    };
    const elements = Object.entries(tags).flatMap(([property, content]) => {
      if (!content) return [];
      const el = document.createElement("meta");
      el.setAttribute("property", property);
      el.content = content;
      document.head.append(el);
      return [el];
    });
    const structured = document.createElement("script");
    structured.type = "application/ld+json";
    structured.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Article",
      headline: item.title,
      description,
      datePublished: date?.value,
      mainEntityOfPage: url,
      author: { "@type": "Person", name: item.authorName || "X1" },
      image: sharingImage,
      ...(item.topic?.category?{articleSection:item.topic.category}:{}),
      ...(item.tags?.length?{keywords:item.tags}:{}),
      publisher: { "@type":"Organization", name:"X1 Universe",url:"https://arharif.github.io/" },
    });
    document.head.append(structured);
    return () => {
      if(robots && priorRobots && direct)robots.content=priorRobots;
      structured.remove();
      elements.forEach(element => element.remove());
    };
  }, [item]);
}

function publicCover(image?: string) {
  try {
    const cover = new URL(image ?? "");
    if (cover.protocol === "https:" && !cover.username && !cover.password &&
        !cover.pathname.includes("/storage/v1/object/x1-editorial/"))
      return cover.href;
  } catch { /* The section artwork remains available for sharing. */ }
}

const inferUniverseFromContentType = (contentType?: string | null) => normalizeUniverse(contentType);

async function loadPublishedGraph(): Promise<{ topics: TopicRecord[]; content: ContentRecord[] }> {
  const {topics, rows:content, limited} = await publicCatalogue();
  // Keep retry available if a missing feed or taxonomy would imply an empty collection.
  if (limited && (content === fieldNotes || !topics.length)) throw new Error("Collection unavailable");
  return { topics, content };
}

export function ProfessionalHome() {
  const [topics, setTopics] = useState<TopicRecord[]>([]);
  const [posts, setPosts] = useState<ContentRecord[]>([]);
  const [activeTopic, setActiveTopic] = useState('all');
  const [query, setQuery] = useState('');
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const nav = useNavigate();

  useEffect(() => {
    let current = true;
    setLoadState('loading');
    loadPublishedGraph().then(({ topics: t, content }) => {
      if (!current) return;
      const professionalTopics = t.filter((x) => normalizeUniverse(x.universe) === 'professional');
      const professionalTopicIds = new Set(professionalTopics.map((x) => x.id));
      const professionalPosts = content.filter((item) => {
        if (professionalTopicIds.size > 0) return professionalTopicIds.has(item.topicId);
        const topicUniverse = normalizeUniverse(item.topic?.universe);
        return topicUniverse === 'professional' || inferUniverseFromContentType(item.contentType) === 'professional';
      });
      setTopics(professionalTopics);
      setPosts(professionalPosts);
      setLoadState('ready');
    }).catch(() => { if (current) setLoadState('error'); });

    return () => { current = false; };
  }, [reload]);

  const filterOptions = [{ id: 'all', label: 'All' }, ...topics.map((t) => ({ id: t.id, label: t.title }))];
  const filteredTopics = useMemo(() => {
    const base = activeTopic === 'all' ? topics : topics.filter((t) => t.id === activeTopic);
    const q = query.trim().toLowerCase();
    if (!q || q.length < 2) return base;
    return base.filter((item) => `${item.title ?? ''} ${item.description ?? ''} ${item.category ?? ''}`.toLowerCase().includes(q));
  }, [activeTopic, query, topics]);
  const filteredPosts = useMemo(() => {
    const base = activeTopic === 'all' ? posts : posts.filter((p) => p.topicId === activeTopic);
    const q = query.trim().toLowerCase();
    if (!q || q.length < 2) return base;
    return base.filter((item) => `${item.title ?? ''} ${item.excerpt ?? ''} ${item.contentType ?? ''} ${(item.tags ?? []).join(' ')}`.toLowerCase().includes(q));
  }, [activeTopic, posts, query]);

  return (
    <section>
      <h1 className="mb-2 text-3xl font-semibold">{universeMeta.professional.label}</h1>
      <p className="mb-5 text-muted">This universe is for everything related to the latest technology including AI, Cybersecurity, IoT, OT/ICS, Blockchain, and modern engineering insights.</p>

      <TopicFilterBar label="Technology & Innovation Topics" options={filterOptions} active={activeTopic} onChange={setActiveTopic} count={filteredPosts.length + filteredTopics.length} />

      <div className="glass mb-4 mt-4 rounded-2xl p-4">
        <input aria-label="Search technology and innovation content" className="w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm" placeholder="Search technology, AI, cybersecurity, cloud, blockchain…" value={query} onChange={(e) => setQuery(e.target.value.slice(0, 120))} />
        <p className="mt-2 text-xs text-muted">Try searching by topic, tag, or keyword.</p>
      </div>

      {loadState === 'loading' ? (
        <div className="glass mb-6 mt-4 rounded-2xl p-4 text-sm text-muted" role="status">Loading technology and innovation content…</div>
      ) : loadState === 'error' ? (
        <div className="glass mb-6 mt-4 rounded-2xl p-4 text-sm" role="alert">We couldn’t load this content. Please try again. <button className="ml-2 underline" onClick={() => setReload((value) => value + 1)}>Retry</button></div>
      ) : filteredTopics.length > 0 ? (
        <div className="mb-6 mt-4 grid gap-4 md:grid-cols-3">
          {filteredTopics.map((t)=><motion.button whileHover={{y:-5}} key={t.id} onClick={()=>nav(topicPath(t.slug))} className="glass rounded-2xl p-5 text-left"><p className="text-xs text-muted">{t.category} · {t.displayStyle}</p><h3 className="mt-2 text-xl font-semibold">{t.title}</h3><p className="mt-2 text-sm text-muted">{t.description}</p></motion.button>)}
        </div>
      ) : filteredPosts.length > 0 ? null : (
        <div className="glass mb-6 mt-4 rounded-2xl p-4 text-sm text-muted">No technology and innovation topics match this filter.</div>
      )}

      {loadState !== 'ready' ? null : filteredPosts.length > 0 ? (
        <>
          <h2 className="mb-3 text-xl font-semibold">Latest Technology & Innovation Posts</h2>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPosts.map((p) => { const topic = topics.find((t) => t.id === p.topicId); return <ContentCard key={p.id} item={p} onOpen={() => nav(articlePath(p,topic))} />; })}
          </div>
        </>
      ) : (
        <div className="glass mb-6 rounded-2xl p-4 text-sm text-muted">{posts.length === 0 ? 'No published content is available in this section yet.' : 'No content matches your current search or filters.'}</div>
      )}

    </section>
  );
}

export function TechnologyBook() {
  const { slug: legacyTopic } = useParams();
  const [params] = useSearchParams();
  const slug = legacyTopic ?? params.get("topic");
  const [topic, setTopic] = useState<TopicRecord | null>(null);
  const [chapters, setChapters] = useState<ContentRecord[]>([]);
  const [progress, setProgress] = useState(0);
  const [attempt, retry] = useState(0);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'not-found' | 'error'>('loading');
  const { hash } = useLocation();
  useEffect(() => {
    let active = true;
    setLoadState('loading');
    loadPublishedGraph().then(({ topics, content }) => {
      if (!active) return;
      const topic = topics.find((item) => item.slug === slug && normalizeUniverse(item.universe) === 'professional');
      setTopic(topic ?? null);
      setChapters(topic ? content.filter((item) => item.topicId === topic.id) : []);
      setLoadState(topic ? 'ready' : 'not-found');
    }).catch(() => { if (active) setLoadState('error'); });
    return () => { active = false; };
  }, [slug, attempt]);
  const selected = chapters.find((chapter) => '#' + encodeURIComponent(chapter.slug) === hash);
  useReadingMetadata(selected ?? topic);
  useEffect(() => {
    const onScroll = () => {
      const scrolled = window.scrollY;
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(h > 0 ? Math.min(100, (scrolled / h) * 100) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (loadState === 'loading') return <div className="glass rounded-2xl p-6" role="status">Loading topic…</div>;
  if (loadState === 'error') return <div className="glass rounded-2xl p-6" role="alert">We couldn’t load this topic. <button className="underline" onClick={() => retry(attempt + 1)}>Retry</button></div>;
  if (!topic) return <div className="glass rounded-2xl p-6">This published topic could not be found. <Link className="underline" to="/insights-innovation">Browse Insights</Link></div>;

  return (
    <section className="grid gap-6 lg:grid-cols-[260px_1fr]">
      <div className="fixed left-0 top-0 z-40 h-1 progress-accent" style={{ width: `${progress}%` }} />
      <aside className="glass h-fit rounded-2xl p-4 lg:sticky lg:top-24"><Link className="text-sm underline" to="/insights-innovation">Back to Insights</Link><p className="text-xs uppercase tracking-[0.2em] text-muted">Table of contents</p><h2 className="mt-2 text-xl font-semibold">{topic.title}</h2><ul className="mt-3 space-y-2 text-sm">{chapters.map((c) => <li key={c.id}><a href={`#${c.slug}`} className="text-muted hover:text-white">{c.title}</a></li>)}</ul></aside>
      <div><div className="glass mb-6 rounded-3xl p-8"><p className="text-xs uppercase tracking-[0.2em] text-muted">Interactive guide · {topic.displayStyle}</p><h1 className="mt-2 text-4xl font-semibold">{topic.title}</h1><p className="mt-3 text-muted">{topic.description}</p></div><div className="space-y-8">{chapters.map((c) => <section key={c.id} id={c.slug} className="glass rounded-2xl p-5"><ArticleView item={c} chapter /></section>)}</div></div>
    </section>
  );
}

export function CuriositiesHub() {
  const safeArray = <T,>(value: T[] | undefined | null): T[] => (Array.isArray(value) ? value : []);
  const [topics, setTopics] = useState<TopicRecord[]>([]);
  const [content, setContent] = useState<ContentRecord[]>([]);
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState('');
  const [activeTopic, setActiveTopic] = useState('all');
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const nav = useNavigate();

  useEffect(() => {
    let current = true;
    setLoadState('loading');
    loadPublishedGraph().then(({ topics: t, content: c }) => {
      if (!current) return;
      const personalTopics = t.filter((x) => normalizeUniverse(x.universe) === 'personal');
      const personalTopicIds = new Set(personalTopics.map((x) => x.id));
      const personalContent = c.filter((item) => {
        if (personalTopicIds.size > 0) return personalTopicIds.has(item.topicId);
        const topicUniverse = normalizeUniverse(item.topic?.universe);
        return topicUniverse === 'personal' || inferUniverseFromContentType(item.contentType) === 'personal';
      });
      setTopics(personalTopics);
      setContent(personalContent);
      setLoadState('ready');
    }).catch(() => { if (current) setLoadState('error'); });
    return () => { current = false; };
  }, [reload]);

  const allTags = [...new Set(safeArray(content).flatMap((c) => safeArray(c.tags)))].slice(0, 16);
  const filterOptions = [{ id: 'all', label: 'All' }, ...topics.map((t) => ({ id: t.id, label: t.title }))];

  const filteredByTopic = activeTopic === 'all' ? safeArray(content) : safeArray(content).filter((item) => item.topicId === activeTopic);
  const searched = useMemo(() => {
    const base = filteredByTopic.filter((c) => (!tag || safeArray(c.tags).includes(tag)));
    const q = query.trim().toLowerCase();
    if (!q || q.length < 2) return base;
    return base.filter((item) =>
      `${item.title ?? ''} ${item.excerpt ?? ''} ${item.contentType ?? ''} ${safeArray(item.tags).join(' ')}`.toLowerCase().includes(q),
    );
  }, [filteredByTopic, query, tag]);

  return (
    <section>
      <h1 className="mb-2 text-3xl font-semibold">{universeMeta.personal.label}</h1>
      <p className="mb-4 text-muted">{universeMeta.personal.description}</p>

      <TopicFilterBar label="Curiosities & Philosophy Topics" options={filterOptions} active={activeTopic} onChange={setActiveTopic} count={searched.length} />

      <div className="mb-6 mt-4 rounded-2xl border border-white/10 bg-transparent p-3">
        <label className="personal-premium-search">
          <Search size={16} className="personal-premium-search__icon" aria-hidden="true" />
          <input
            className="personal-premium-search__input"
            placeholder="Search philosophy, anime, books, science, reflections…"
            aria-label="Search curiosities and philosophy content"
            value={query}
            onChange={(e) => setQuery(e.target.value.slice(0, 140))}
          />
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          {allTags.map((t)=><button key={t} onClick={()=>setTag(t)} className={`rounded-full px-3 py-1 text-xs ${tag===t?'bg-white/30':'bg-white/10'}`}>#{t}</button>)}
          <button className="text-xs" onClick={()=>setTag('')}>clear</button>
        </div>
        <p className="mt-2 text-xs text-muted">Search by title, description, category, tags, or excerpt.</p>
      </div>

      {loadState === 'loading' ? (
        <div className="glass rounded-xl p-4 text-sm text-muted" role="status">Loading curiosities and philosophy content…</div>
      ) : loadState === 'error' ? (
        <div className="glass rounded-xl p-4 text-sm" role="alert">We couldn’t load this content. Please try again. <button className="ml-2 underline" onClick={() => setReload((value) => value + 1)}>Retry</button></div>
      ) : searched.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {searched.map((p) => <ContentCard key={p.id} item={p} onOpen={() => nav(readerPath(p))} />)}
        </div>
      ) : (
        <div className="glass rounded-xl p-4 text-sm text-muted">{content.length === 0 ? 'No published content is available in this section yet.' : 'No content matches your current search or filters.'}</div>
      )}
    </section>
  );
}

export function CuriosityPost() {
  const { slug: legacySlug } = useParams();
  const [search] = useSearchParams();
  const slug = legacySlug ?? search.get("article");
  const [result, setResult] = useState<{ item: ContentRecord; related: ContentRecord[] } | null>(null);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'not-found' | 'error'>('loading');
  const [attempt, retry] = useState(0);
  const [shareStatus, setShareStatus] = useState<"copied" | "manual" | "">("");
  useReadingMetadata(result?.item ?? null);
  useEffect(() => {
    let current = true;
    setResult(null);
    setShareStatus("");
    setLoadState('loading');
    window.scrollTo(0, 0);
    const bundled = fieldNotes.some(note => note.slug === slug);
    (bundled ? Promise.resolve(fieldNotes) : listPublishedContent()).then(content => {
      if (!current) return;
      const item = content.find(entry => entry.slug === slug && entry.contentType !== "game");
      if (item) safeStorage.set("x1:last-reading", item.id);
      setResult(item ? { item, related: relatedContent(item, content) } : null);
      setLoadState(item ? 'ready' : 'not-found');
    }).catch(() => { if (current) setLoadState('error'); });
    return () => { current = false; };
  }, [slug, attempt]);
  useEffect(() => {
    if (loadState === 'not-found') {
      document.querySelector('meta[name="robots"]')?.setAttribute('content', 'noindex,follow');
    } else if (loadState === 'ready') {
      document.querySelector('meta[name="robots"]')?.setAttribute('content', 'index,follow,max-image-preview:large');
    }
  }, [loadState]);
  if (loadState === 'loading') return <div className="glass rounded-2xl p-6" role="status">Loading article…</div>;
  if (loadState === 'error') return <div className="glass rounded-2xl p-6" role="alert">We couldn’t load this article. <button className="underline" onClick={() => retry(attempt + 1)}>Retry</button></div>;
  if (!result) return <div className="glass rounded-2xl p-6"><h1>Article unavailable</h1><Link className="underline" to="/insights-innovation">Browse Insights</Link></div>;

  const { item, related } = result;
  const link = new URL(readerPath(item), window.location.origin).href;
  return <div className="article-page mx-auto max-w-4xl">
    <nav className="article-nav" aria-label="Article navigation">
      <Link to="/insights-innovation">Back to Insights</Link>
      <button type="button" onClick={async () => {
        try { await navigator.clipboard.writeText(link); setShareStatus("copied"); }
        catch { setShareStatus("manual"); }
      }}><Copy size={15} aria-hidden="true" /> Copy article link</button>
    </nav>
    {shareStatus === "manual" && <label className="article-share">Article link<input readOnly value={link} onFocus={event => event.target.select()} /></label>}
    {shareStatus === "copied" && <p role="status" className="article-share">Article link copied.</p>}
    <ArticleView item={item} />
    {related.length > 0 && <aside className="article-related" aria-labelledby="related-articles">
      <h2 id="related-articles">Related articles</h2>
      <ul>{related.map(row => <li key={row.id}><Link to={readerPath(row)}>{row.title}</Link></li>)}</ul>
    </aside>}
  </div>;
}
