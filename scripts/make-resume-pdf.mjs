// Prints dist/resume/index.html to dist/<resume.file> with headless Chrome.
// Runs after `astro build` (see package.json), so the PDF always matches
// src/data/site.ts. GitHub's ubuntu runners ship with Google Chrome; set
// CHROME_PATH to use another Chrome or Chromium.
//
// In CI a missing Chrome fails the build. Locally it only warns, so the
// site still builds on a machine without Chrome.
import { createServer } from "node:http";
import { readFile, writeFile, mkdtemp, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join, extname, posix } from "node:path";

const DIST = "dist";
const ci = Boolean(process.env.CI);

// The file name comes from src/data/site.ts, the one place it is set.
const siteTs = await readFile("src/data/site.ts", "utf8");
const file = siteTs.match(/file:\s*"([^"]+\.pdf)"/)?.[1];
if (!file) fail("could not find resume.file in src/data/site.ts");

function fail(message) {
  console.error(`[resume] ${message}`);
  process.exit(1);
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ];
  return candidates.find((p) => p && existsSync(p));
}

const chromePath = findChrome();
if (!chromePath) {
  if (ci) fail("Chrome not found; set CHROME_PATH");
  console.warn("[resume] Chrome not found, skipping the PDF (set CHROME_PATH to build it)");
  process.exit(0);
}
if (!existsSync(join(DIST, "resume", "index.html"))) fail("dist/resume/index.html is missing; run astro build first");

// Serve dist/ so the page's absolute /_astro/ URLs resolve.
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
};
const server = createServer(async (req, res) => {
  // URL paths are always "/"-separated; posix.normalize also drops any "..".
  let path = posix.normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^\/+/, "");
  if (path === "" || path.endsWith("/")) path += "index.html";
  const target = join(DIST, ...path.split("/"));
  try {
    const body = await readFile(target);
    res.writeHead(200, { "content-type": types[extname(target)] ?? "text/html; charset=utf-8" });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const sitePort = server.address().port;

// Start Chrome with the DevTools protocol, to print with A4 from the page's CSS.
const profile = await mkdtemp(join(tmpdir(), "resume-chrome-"));
const debugPort = 9600 + Math.floor(Math.random() * 300);
const chrome = spawn(chromePath, [
  "--headless=new",
  "--disable-gpu",
  "--hide-scrollbars",
  "--no-first-run",
  `--remote-debugging-port=${debugPort}`,
  `--user-data-dir=${profile}`,
  // Ubuntu 24.04 runners block Chrome's sandbox; the page printed is our own.
  ...(ci ? ["--no-sandbox"] : []),
  "about:blank",
]);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
try {
  let targets;
  for (let i = 0; i < 75 && !targets; i++) {
    try {
      targets = await (await fetch(`http://127.0.0.1:${debugPort}/json`)).json();
    } catch {
      await sleep(200);
    }
  }
  const page = targets?.find((t) => t.type === "page");
  if (!page) throw new Error("Chrome did not start");

  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve);
    ws.addEventListener("error", reject);
  });
  let id = 0;
  const pending = new Map();
  const events = new Map();
  ws.addEventListener("message", (e) => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    } else if (msg.method && events.has(msg.method)) {
      events.get(msg.method)();
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const n = ++id;
      pending.set(n, { resolve, reject });
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  const once = (method) => new Promise((resolve) => events.set(method, resolve));

  await send("Page.enable");
  const loaded = once("Page.loadEventFired");
  await send("Page.navigate", { url: `http://127.0.0.1:${sitePort}/resume/` });
  await loaded;
  await send("Runtime.evaluate", { expression: "document.fonts.ready.then(() => true)", awaitPromise: true });

  // Never print an error page as the résumé.
  const check = await send("Runtime.evaluate", {
    expression: "!!document.querySelector('main.sheet h1') && document.fonts.check('700 30pt \"Bodoni Moda Variable\"')",
    returnByValue: true,
  });
  if (check.result.value !== true) throw new Error("the résumé page did not load with its fonts");

  const { data } = await send("Page.printToPDF", {
    preferCSSPageSize: true,
    printBackground: true,
    displayHeaderFooter: false,
  });
  const pdf = Buffer.from(data, "base64");
  await writeFile(join(DIST, file), pdf);
  const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  console.log(`[resume] wrote dist/${file} (${pages} page${pages === 1 ? "" : "s"}, ${Math.round(pdf.length / 1024)} KB)`);
} catch (err) {
  fail(err.message);
} finally {
  ws?.close();
  chrome.kill();
  server.close();
  await sleep(300);
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
