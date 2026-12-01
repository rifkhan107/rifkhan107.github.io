// Merges roles, education, certifications, community work and dev.to posts
// into one dated history: the "commits" behind the timeline and the git log.
import { experience, education, certifications, community } from "./site";
import type { Post } from "./posts";

export type Lane = "main" | "certs" | "writing" | "community";
export const LANES: Lane[] = ["main", "certs", "writing", "community"];

export interface Commit {
  id: string;
  lane: Lane;
  kind: "job" | "edu" | "cert" | "post" | "community";
  /** Position in time as a decimal year, used for sorting and the timeline. */
  at: number;
  /** Bars on the timeline (jobs, education, ongoing community work). */
  from?: number;
  to?: number;
  date: string;
  title: string;
  sub: string;
  note?: string;
  points?: string[];
  url?: string;
  urlLabel?: string;
  badge?: string;
  mark?: string;
  short?: string;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function monthYear(label: string): number | null {
  const m = label.match(/^([A-Z][a-z]{2}) (\d{4})$/);
  if (!m) return null;
  return Number(m[2]) + (MONTHS.indexOf(m[1]) + 0.5) / 12;
}

const now = new Date();
export const NOW = now.getFullYear() + (now.getMonth() + 0.5) / 12;

export function buildHistory(posts: Post[]): Commit[] {
  const commits: Commit[] = [];

  const point = (label: string) => monthYear(label) ?? Number(label);
  experience.forEach((job, i) => {
    const from = point(job.start);
    const to = job.end === "Now" ? NOW : point(job.end);
    commits.push({
      id: `job-${i}`,
      lane: "main",
      kind: "job",
      at: from + 0.01,
      from,
      to,
      date: job.end === "Now" ? `${job.start} to now` : `${job.start} to ${job.end}`,
      title: job.title,
      sub: `${job.company}, ${job.location}`,
      points: job.points,
      short: job.company.replace(/,? Inc\.$/, "").replace(" Mobile Solutions", "").replace(" Solutions", ""),
    });
  });

  const eduFrom = monthYear(education.startLabel)!;
  commits.push({
    id: "edu",
    lane: "main",
    kind: "edu",
    at: eduFrom,
    from: eduFrom,
    to: monthYear(education.endLabel)!,
    date: `${education.startLabel} to ${education.endLabel}`,
    title: `init: ${education.degree}`,
    sub: education.school,
    note: education.summary,
    short: "BSc",
  });

  // Year-only certificates are spread across their year so they don't overlap on the timeline.
  const perYear = new Map<number, number>();
  certifications.forEach((c, i) => {
    let at = monthYear(c.issued);
    if (at === null) {
      const year = Number(c.issued);
      const k = perYear.get(year) ?? 0;
      perYear.set(year, k + 1);
      at = year + 0.3 + k * 0.22;
    }
    commits.push({
      id: `cert-${i}`,
      lane: "certs",
      kind: "cert",
      at,
      date: c.issued,
      title: c.title,
      sub: c.issuer,
      url: c.url,
      urlLabel: c.url ? "Verify on Credly" : undefined,
      badge: c.badge,
      mark: c.mark,
    });
  });

  community.forEach((c, i) => {
    const at = monthYear(c.start)!;
    commits.push({
      id: `community-${i}`,
      lane: "community",
      kind: "community",
      at,
      from: at,
      to: NOW,
      date: `${c.start} to now`,
      title: c.role,
      sub: c.org,
      note: c.note,
      url: c.href,
      urlLabel: c.org === "TryHackMe" ? "TryHackMe profile" : "Community Builders directory",
    });
  });

  posts.forEach((p, i) => {
    const d = new Date(p.date);
    commits.push({
      id: `post-${i}`,
      lane: "writing",
      kind: "post",
      at: d.getUTCFullYear() + (d.getUTCMonth() + d.getUTCDate() / 31) / 12,
      date: d.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }),
      title: p.title,
      sub: `dev.to, ${p.readingMinutes} min read`,
      url: p.url,
      urlLabel: "Read on dev.to",
    });
  });

  return commits.sort((a, b) => b.at - a.at);
}

/** Per-row lane state for drawing the git graph, newest first. */
export function graphRows(commits: Commit[]) {
  const last = new Map<Lane, number>();
  commits.forEach((c, i) => last.set(c.lane, i));
  return commits.map((c, i) => ({
    commit: c,
    lanes: LANES.map((lane) => {
      const end = last.get(lane) ?? -1;
      const active = i <= end;
      return {
        lane,
        top: active,
        // The main line runs to the end; side branches fork off main at their oldest commit.
        bottom: active && i < end,
        fork: lane !== "main" && i === end,
        dot: c.lane === lane,
      };
    }),
  }));
}
