// Fetches articles from dev.to once, at build time. Visitors never call the API.
// The deploy workflow rebuilds the site on a schedule so new posts show up.

export interface Post {
  title: string;
  url: string;
  date: string; // ISO
  readingMinutes: number;
  reactions: number;
  tags: string[];
}

interface DevToArticle {
  title: string;
  url: string;
  published_at: string;
  reading_time_minutes: number;
  positive_reactions_count: number;
  tag_list: string[];
}

// Every build fetches once and caches, so pages asking for posts share one request.
let cache: Promise<Post[]> | undefined;

export async function getPosts(limit = 6): Promise<Post[]> {
  cache ??= fetchAll();
  return (await cache).slice(0, limit);
}

async function fetchAll(): Promise<Post[]> {
  try {
    const res = await fetch(
      "https://dev.to/api/articles?username=rifkhan107&per_page=100",
      { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(10_000) },
    );
    if (!res.ok) throw new Error(`dev.to responded ${res.status}`);
    const data = (await res.json()) as DevToArticle[];
    return data.map((a) => ({
      title: a.title,
      url: a.url,
      date: a.published_at,
      readingMinutes: a.reading_time_minutes,
      reactions: a.positive_reactions_count,
      tags: a.tag_list,
    }));
  } catch (err) {
    console.warn(`[posts] Could not load dev.to articles: ${(err as Error).message}`);
    return [];
  }
}
