import { EditorialImage } from '@/components/EditorialImage';
import { readingStats } from '@/lib/readingTime';
import { Bookmark } from './Bookmark';
import { articleDate } from '@/lib/articleMetadata';
import { ContentRecord } from '@/content/types';
import { renderMarkdown } from '@/lib/markdown';

function safeMediaUrl(value?: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch { /* Render articles even when a stored URL is invalid. */ }
}

export function ArticleView({ item, preview = false, chapter = false }: { item: ContentRecord; preview?: boolean; chapter?: boolean }) {
  const video = safeMediaUrl(item.videoUrl);
  const externalVideo = video && new URL(video).origin !== window.location.origin ? video : undefined;
  const Heading = chapter ? 'h2' : 'h1';
  const date = articleDate(item);
  return (
    <article className="article-reader mx-auto max-w-4xl">
      <header className="article-reader-header">
        {item.topic?.category && <p className="article-section">{item.topic.category}</p>}
        <Heading>{item.title}</Heading>
        <div className="article-byline">
          <span>{item.authorName || "X1"}</span>
          {date && <time dateTime={date.value}>{date.label}</time>}
          <span>{readingStats(item.body || "", item.readingMinutes).minutes} min read</span>
          {!preview && <Bookmark key={item.id} id={item.id} title={item.title} />}
        </div>
      </header>
      {safeMediaUrl(item.coverImageUrl) && <div className="article-cover">
        <EditorialImage src={safeMediaUrl(item.coverImageUrl)} fallbackSrc="/art/editorial-0.webp" alt=""
          width={960} height={470} loading={chapter ? "lazy" : "eager"} decoding="async" />
      </div>}
      {externalVideo && <div className="mt-5 aspect-video overflow-hidden rounded-2xl"><iframe src={externalVideo} title="Video" className="h-full w-full" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation" /></div>}
      <div className="article-prose">{renderMarkdown(item.body || '')}</div>
    </article>
  );
}
