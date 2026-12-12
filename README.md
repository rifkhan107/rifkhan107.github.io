# rifkhan107.github.io

Personal portfolio of Mohamed Rifkhan, DevOps engineer. Live at https://rifkhan.com/.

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
| Portrait | `src/assets/mohamed-rifkhan.jpg` (optimised to AVIF/WebP at build) |
| Certification badges | `src/assets/art/`, 1-bit images made by `node scripts/make-art.mjs <badge-dir>` |
| Name and heading font | `--display` in `src/styles/global.css` |
| Favicon | `public/`, regenerate with `node scripts/make-icons.mjs` |
| Social preview, square portrait | `public/og-image.jpg`, `public/mohamed-rifkhan.jpg`, regenerate with `node scripts/make-og.mjs` |
| Structured data for search | `src/data/seo.ts` |
| Sitemap, robots.txt | `src/pages/sitemap.xml.ts`, `src/pages/robots.txt.ts` |
| Writing section | every dev.to article, fetched at build by `src/data/posts.ts`; the AWS Community Builder card reads `community` in `src/data/site.ts` |
| Scene markup and styles | `src/components/Scenes.astro` |
| Scene behaviour | `src/scripts/scenes.ts` |
| Scene titles and topics | `src/data/scenes.ts` |
| All-scenes page | `src/pages/scenes.astro` |
| Résumé page and PDF | `src/pages/resume.astro`, printed by `scripts/make-resume-pdf.mjs` |

## Search engines

- **Structured data:** every page carries schema.org JSON-LD from `src/data/seo.ts`. It
  describes a `Person`: name and alternate names, photo, job, certifications, university,
  skills and profiles. The home page is also marked as the `ProfilePage` about that person.
  Check it with Google's [Rich Results Test](https://search.google.com/test/rich-results).
- **Images:** `/mohamed-rifkhan.jpg` is the portrait at a stable URL for the structured data
  and the image sitemap. `/og-image.jpg` is the preview shown when a link is shared. Both come
  from `node scripts/make-og.mjs`; re-run it if the portrait, name or role changes.
- **Sitemap:** `/sitemap.xml` lists the home page (with the portrait), the résumé and its PDF,
  and `/scenes/`. `/robots.txt` points to it and keeps crawlers out of `/scenes-fragment/`.
- **Google Search Console:** the domain is verified there with a DNS record, and the sitemap
  is submitted there.

## Résumé

[rifkhan.com/resume/](https://rifkhan.com/resume/) is the résumé as a page, built from the same
data in `src/data/site.ts` (the summary line is `resume.summary`). After every build,
`scripts/make-resume-pdf.mjs` prints it with headless Chrome to
[`/mohamed-rifkhan-resume.pdf`](https://rifkhan.com/mohamed-rifkhan-resume.pdf) (A4), so the
PDF always matches the site. The "Résumé" button in the hero and the command palette link to it.

GitHub's build machines include Chrome. Locally the script finds Chrome in its usual place, or
you can set `CHROME_PATH`. Without Chrome, a local build skips the PDF with a warning, but a
CI build fails.

## Live from production: 100 scenes

Under the hero photo, a band plays one small animated DevOps joke, picked at random on each
visit (never the same one twice in a row). Most scenes react to clicks and step through a few
steps; "another one ↻" picks a new one, and "copy link" copies a link to the scene showing.

- **Links to one scene:** `/?scene=<id>`, for example
  [rifkhan.com/?scene=tflock](https://rifkhan.com/?scene=tflock), loads the band straight away
  on that scene and scrolls to it. An unknown id falls back to a random scene.
- **All of them at once:** [rifkhan.com/scenes/](https://rifkhan.com/scenes/) shows every scene
  as a card, with topic filters and a plain index by topic. Cards that are off screen pause
  their animations.

The band costs nothing on first load. The page ships with an empty slot, and once it has
finished loading, `main.ts` fetches `/scenes-fragment/` (all 100 scenes, about 23 KB gzipped)
and imports `scenes.ts` as a separate chunk. Scenes use only black, white and CSS shapes, and
animate only transform and opacity. They pause when scrolled out of view, and with reduced
motion they show a still frame.

**Kubernetes (20):** Self-healing pods · 3 AM on-call · YAML indentation · Autoscaling ·
kube-scheduler · Liveness probe · Stuck Terminating · Helm templates · Ingress and Service ·
CKA exam · CrashLoopBackOff · Istio service mesh · RBAC Forbidden · PVC stuck Pending ·
ImagePullBackOff · Node NotReady · CPU limit throttling · etcd backup · cert-manager renewal ·
Wrong kubectl context

**Argo CD (2):** Argo CD self-heal · Argo Rollouts canary

**Docker (5):** docker system prune · Layer cache · :latest roulette · Port already allocated ·
Exits immediately

**Terraform (5):** Terraform drift · Terraform state lock · 1 to add, 47 to destroy ·
count index shift · Provider upgrade

**AWS (12):** Cloud bill · Lambda cold start · IAM AccessDenied · us-east-1 · VPC and the NAT
gateway · RDS Multi-AZ · Public S3 bucket · Spot interruption · Route 53 TTL · CloudWatch Logs
bill · Auto scaling, too late · p4d.24xlarge weekend

**Security (12):** Docker image scan · Secrets in a commit · Port 22, open to the world ·
AWS WAF · HashiCorp Vault · External Secrets Operator · SonarQube quality gate · Snyk ·
TLS certificate countdown · Log4Shell · MFA fatigue · Dependency confusion

**Observability (3):** Grafana + Prometheus · Grafana Loki · OpenTelemetry trace

**eBPF and Cilium (3):** eBPF probe · Cilium network policy · iptables vs eBPF

**CI/CD (5):** GitHub Actions · Jenkins plugin updates · Green pipeline, broken site ·
Merge queue · CI cache miss

**SRE (5):** Error budget · Alert fatigue · Counting nines · Blameless postmortem · The runbook

**Linux (12):** Exiting vim · OOM killer · Disk full · Zombie processes · sudo make me a
sandwich · systemctl and journalctl · chmod 777 · SSH host key changed · cron runs in UTC ·
It pings, so it is fine · tail -f · rm -rf with an empty variable

**Git (3):** git push --force · git blame · Merge conflict

**Everyday ops (13):** Deploy on Friday · Container whale · Chaos monkey vs SRE bot · It's
always DNS · Coffee-driven deploys · Works on my machine · Rubber duck debugging · Load
balancer · Flaky test · Schrödinger's backup · Tech-debt Jenga · node_modules black hole ·
Release rocket

### Adding a scene

1. In `Scenes.astro`, add a `<div class="scene" data-scene="name" data-step="0">` before the
   "another one" button, with a status pill, a `.stage` (112 px tall) and a button. Give its
   classes a short unique prefix, because every scene shares one stylesheet. Put looping
   animation inside the `prefers-reduced-motion: no-preference` block.
2. In `scenes.ts`, add its behaviour at the end of `initScenes`. Most scenes call
   `stepper(name, steps)`: each click sets `data-step` and updates the status, hint and
   button text, and CSS styles each step with `[data-scene="name"][data-step="1"]`.
3. In `src/data/scenes.ts`, give it a title and a topic. The `/scenes` page uses these, and
   the build check fails if a scene is missing.
4. Don't use `{` or `}` in scene text in the markup, because Astro reads them as expressions.
   Write them as `&#123;` and `&#125;`, or set the text from `scenes.ts`.

## Deploy

Every pull request is built by `.github/workflows/ci.yml` before it can be merged. It also
checks that the résumé PDF was produced and that each scene has a unique id and a title.

Pushing to `main` builds and deploys to GitHub Pages via `.github/workflows/deploy.yml`.
The workflow also runs every Monday so new dev.to posts appear automatically.
