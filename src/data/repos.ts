// Fetches repository details from GitHub once, at build time. The deploy
// workflow passes GITHUB_TOKEN for a higher rate limit; without it the
// public API still works for occasional local builds.
import { repos, type RepoEntry } from "./site";
import type { Post } from "./posts";

export interface Repo extends RepoEntry {
  url: string;
  stars: number | null;
  pushed: string | null; // ISO date
  articleUrl?: string;
  articleTitle?: string;
}

interface GitHubRepo {
  name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  pushed_at: string;
}

export async function getRepos(posts: Post[]): Promise<Repo[]> {
  let live = new Map<string, GitHubRepo>();
  try {
    const headers: Record<string, string> = { Accept: "application/vnd.github+json" };
    const token = process.env.GITHUB_TOKEN;
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch("https://api.github.com/users/rifkhan107/repos?per_page=100&sort=pushed", {
      headers,
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`GitHub responded ${res.status}`);
    const data = (await res.json()) as GitHubRepo[];
    live = new Map(data.map((r) => [r.name, r]));
  } catch (err) {
    console.warn(`[repos] Using fallback repo data: ${(err as Error).message}`);
  }

  return repos.map((entry) => {
    const gh = live.get(entry.name);
    const post = entry.article ? posts.find((p) => p.title.startsWith(entry.article!)) : undefined;
    return {
      ...entry,
      description: entry.description || gh?.description?.trim() || "",
      language: gh?.language || entry.language,
      url: gh?.html_url ?? `https://github.com/rifkhan107/${entry.name}`,
      stars: gh ? gh.stargazers_count : null,
      pushed: gh?.pushed_at ?? null,
      articleUrl: post?.url,
      articleTitle: post?.title,
    };
  });
}
