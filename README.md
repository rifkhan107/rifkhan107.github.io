# rifkhan107.github.io

Personal portfolio of Mohamed Rifkhan, DevOps engineer. Live at https://rifkhan.space/.

Built with [Astro](https://astro.build) as a static site. Black and white only. The career
history is drawn as a git graph: roles on `main`, with certifications, articles and community
work on their own branches, plus a clickable timeline on desktop.

## Develop

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # outputs to dist/
npm run preview   # serve the built site
```

## Editing content

All text lives in [`src/data/site.ts`](src/data/site.ts): profile, bio, roles, education,
skills, certifications and community. [`src/data/history.ts`](src/data/history.ts) merges them,
with dev.to articles fetched at build time, into the dated history the page draws.

| What | Where |
| --- | --- |
| Page structure | `src/pages/index.astro` |
| Styles and design tokens | `src/styles/global.css` |
| Client-side behaviour | `src/scripts/main.ts` |
| Portrait | `src/assets/portrait.jpg` (optimised to AVIF/WebP at build) |
| Certification badges | `src/assets/art/`, 1-bit images made by `node scripts/make-art.mjs <badge-dir>` |
| Name and heading font | `--display` in `src/styles/global.css` |
| Favicon, social image | `public/`, regenerate with `node scripts/make-icons.mjs` |

## Deploy

Pushing to `main` builds and deploys to GitHub Pages via `.github/workflows/deploy.yml`.
The workflow also runs every Monday so new dev.to posts appear automatically.
