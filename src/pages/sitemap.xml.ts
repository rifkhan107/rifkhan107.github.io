// sitemap.xml: every public page, plus the portrait as an image of the
// home page so Google can show it for searches of the name.
import type { APIRoute } from "astro";
import { profile, resume } from "../data/site";
import { portrait } from "../data/seo";

const pages = [
  { path: "/", priority: "1.0", image: true },
  { path: "/resume/", priority: "0.8" },
  { path: `/${resume.file}`, priority: "0.6" },
  { path: "/scenes/", priority: "0.5" },
];

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const GET: APIRoute = ({ site }) => {
  const at = (path: string) => escape(new URL(path, site).toString());
  const lastmod = new Date().toISOString().slice(0, 10);
  const urls = pages
    .map(
      (p) => `  <url>
    <loc>${at(p.path)}</loc>
    <lastmod>${lastmod}</lastmod>
    <priority>${p.priority}</priority>${
      p.image
        ? `
    <image:image>
      <image:loc>${at(portrait.path)}</image:loc>
      <image:title>${escape(profile.name)}</image:title>
    </image:image>`
        : ""
    }
  </url>`,
    )
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls}
</urlset>
`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
