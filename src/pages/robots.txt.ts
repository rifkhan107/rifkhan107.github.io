// robots.txt: everything is public except the scene fragment the home page
// loads behind the scenes; it points crawlers at the sitemap.
import type { APIRoute } from "astro";

export const GET: APIRoute = ({ site }) =>
  new Response(
    `User-agent: *
Allow: /
Disallow: /scenes-fragment/

Sitemap: ${new URL("/sitemap.xml", site)}
`,
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
