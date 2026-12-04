// Prints dist/resume/index.html to dist/<resume.file> with headless Chrome.
// Runs after `astro build` (see package.json), so the PDF always matches
// src/data/site.ts. GitHub's ubuntu runners ship with Google Chrome; set
// CHROME_PATH to use another Chrome or Chromium.
//
// In CI a missing Chrome fails the build. Locally it only warns, so the
// site still builds on a machine without Chrome.
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { findChrome, serveDir, withChrome } from "./chrome.mjs";

const DIST = "dist";

function fail(message) {
  console.error(`[resume] ${message}`);
  process.exit(1);
}

// The file name comes from src/data/site.ts, the one place it is set.
const siteTs = await readFile("src/data/site.ts", "utf8");
const file = siteTs.match(/file:\s*"([^"]+\.pdf)"/)?.[1];
if (!file) fail("could not find resume.file in src/data/site.ts");

const chromePath = findChrome();
if (!chromePath) {
  if (process.env.CI) fail("Chrome not found; set CHROME_PATH");
  console.warn("[resume] Chrome not found, skipping the PDF (set CHROME_PATH to build it)");
  process.exit(0);
}
if (!existsSync(join(DIST, "resume", "index.html"))) fail("dist/resume/index.html is missing; run astro build first");

// Serve dist/ so the page's absolute /_astro/ URLs resolve.
const server = await serveDir(DIST);
try {
  await withChrome(chromePath, async ({ send, open, evaluate }) => {
    await open(`${server.origin}/resume/`);

    // Never print an error page as the résumé.
    const ok = await evaluate(
      "!!document.querySelector('main.sheet h1') && document.fonts.check('700 30pt \"Bodoni Moda Variable\"')",
    );
    if (ok !== true) throw new Error("the résumé page did not load with its fonts");

    const { data } = await send("Page.printToPDF", {
      preferCSSPageSize: true,
      printBackground: true,
      displayHeaderFooter: false,
    });
    const pdf = Buffer.from(data, "base64");
    await writeFile(join(DIST, file), pdf);
    const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
    console.log(`[resume] wrote dist/${file} (${pages} page${pages === 1 ? "" : "s"}, ${Math.round(pdf.length / 1024)} KB)`);
  });
} catch (err) {
  fail(err.message);
} finally {
  server.close();
}
