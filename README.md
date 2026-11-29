# rifkhan107.github.io

Personal portfolio of Mohamed Rifkhan, DevOps engineer. Live at https://rifkhan107.github.io/.

Built with [Astro](https://astro.build) as a static site: plain HTML and CSS, about 7 KB of
JavaScript (smooth scrolling, theme switch, contact form). Black and white only.

## Develop

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # outputs to dist/
npm run preview   # serve the built site
```

## Editing content

All text lives in [`src/data/site.ts`](src/data/site.ts): profile, experience, skills,
certifications, education and community. Articles are pulled from dev.to at build time
([`src/data/posts.ts`](src/data/posts.ts)).

| What | Where |
| --- | --- |
| Page structure | `src/pages/index.astro` |
| Styles and design tokens | `src/styles/global.css` |
| Client-side behaviour | `src/scripts/main.ts` |
| Portrait | `src/assets/avatar.jpg` (optimised to AVIF/WebP at build) |
| Favicon, social image | `public/`, regenerate with `node scripts/make-icons.mjs` |

## Deploy

Pushing to `main` builds and deploys to GitHub Pages via `.github/workflows/deploy.yml`.
The workflow also runs every Monday so new dev.to posts appear automatically.
