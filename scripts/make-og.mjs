// Makes the images search engines and link previews use for the site:
//
//   public/og-image.jpg       1200×630 preview (name, role and portrait) for
//                             og:image, so shared links show the photo
//   public/mohamed-rifkhan.jpg  square portrait at a stable, descriptive URL,
//                             used as the Person image in the structured data
//
// Run with: node scripts/make-og.mjs   (needs Chrome; see scripts/chrome.mjs)
// Re-run when the portrait, name or role changes, and commit the results.
import sharp from "sharp";
import { readFile, writeFile, copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { findChrome, serveDir, withChrome } from "./chrome.mjs";

const PORTRAIT = "src/assets/mohamed-rifkhan.jpg";

const siteTs = await readFile("src/data/site.ts", "utf8");
const field = (name) => siteTs.match(new RegExp(`${name}:\\s*"([^"]+)"`))?.[1];
const name = field("name");
const role = field("role");
const location = field("location");
if (!name || !role || !location) throw new Error("could not read profile from src/data/site.ts");

// 1. Square portrait, cropped around the face.
const meta = await sharp(PORTRAIT).metadata();
const side = Math.min(meta.width, meta.height);
await sharp(PORTRAIT)
  .extract({ left: Math.round((meta.width - side) / 2), top: Math.round((meta.height - side) * 0.35), width: side, height: side })
  .resize(800, 800)
  .grayscale()
  .jpeg({ quality: 84, mozjpeg: true })
  .toFile("public/mohamed-rifkhan.jpg");
console.log("wrote public/mohamed-rifkhan.jpg");

// 2. The preview card, drawn as HTML with the site's fonts and printed by Chrome.
const chromePath = findChrome();
if (!chromePath) throw new Error("Chrome not found; set CHROME_PATH");

const dir = await mkdtemp(join(tmpdir(), "rifkhan-og-"));
const fonts = {
  "bodoni.woff2": "node_modules/@fontsource-variable/bodoni-moda/files/bodoni-moda-latin-opsz-normal.woff2",
  "geist.woff2": "node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2",
  "mono.woff2": "node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2",
};
for (const [to, from] of Object.entries(fonts)) await copyFile(from, join(dir, to));
await copyFile(PORTRAIT, join(dir, "portrait.jpg"));

const [first, ...rest] = name.split(" ");
await writeFile(
  join(dir, "index.html"),
  `<!doctype html><meta charset="utf-8">
<style>
  @font-face { font-family: Bodoni; src: url(bodoni.woff2) format("woff2"); font-weight: 400 900; }
  @font-face { font-family: Geist; src: url(geist.woff2) format("woff2"); font-weight: 100 900; }
  @font-face { font-family: Mono; src: url(mono.woff2) format("woff2"); font-weight: 100 900; }
  * { margin: 0; box-sizing: border-box; }
  html, body { width: 1200px; height: 630px; background: #000; color: #fff; overflow: hidden; }
  body { position: relative; font-family: Geist, sans-serif; }
  .ref { position: absolute; left: 72px; top: 64px; display: flex; gap: 12px; font: 500 22px Mono, monospace; }
  .ref span { padding: 6px 16px; border: 2px solid #fff; border-radius: 999px; }
  .ref span:first-child { background: #fff; color: #000; }
  h1 { position: absolute; left: 66px; top: 162px; font-family: Bodoni, serif; font-variation-settings: "opsz" 96;
       font-weight: 700; font-size: 132px; line-height: 0.92; letter-spacing: -0.03em; }
  .role { position: absolute; left: 72px; top: 476px; font-size: 34px; font-weight: 500; }
  .url { position: absolute; left: 72px; top: 532px; font: 400 24px Mono, monospace; color: #bbb; }
  .photo { position: absolute; right: 80px; top: 62px; width: 380px; height: 500px; border: 3px solid #fff;
           box-shadow: 14px 14px 0 #fff; background: url(portrait.jpg) center 28% / cover; filter: grayscale(1); }
</style>
<div class="ref"><span>HEAD → main</span><span>since 2021</span></div>
<h1>${first}<br>${rest.join(" ")}</h1>
<p class="role">${role} · ${location}</p>
<p class="url">rifkhan.com</p>
<div class="photo"></div>`,
);

const server = await serveDir(dir);
try {
  await withChrome(chromePath, async ({ send, open, evaluate }) => {
    await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
    await open(`${server.origin}/`);
    const ok = await evaluate("document.fonts.check('700 132px Bodoni') && document.fonts.check('500 34px Geist')");
    if (ok !== true) throw new Error("fonts did not load");
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    await sharp(Buffer.from(data, "base64")).jpeg({ quality: 86, mozjpeg: true }).toFile("public/og-image.jpg");
    console.log("wrote public/og-image.jpg");
  });
} finally {
  server.close();
  await rm(dir, { recursive: true, force: true });
}
