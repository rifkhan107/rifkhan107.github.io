// Shared helpers for the scripts that render pages with headless Chrome
// (make-resume-pdf.mjs and make-og.mjs): find Chrome, serve a folder over
// HTTP, and drive one page through the DevTools protocol.
import { createServer } from "node:http";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join, extname, posix } from "node:path";

export function findChrome() {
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

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
};

/** Serve a folder on 127.0.0.1, so pages can use absolute URLs and web fonts. */
export async function serveDir(dir) {
  const server = createServer(async (req, res) => {
    // URL paths are always "/"-separated; posix.normalize also drops any "..".
    let path = posix.normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^\/+/, "");
    if (path === "" || path.endsWith("/")) path += "index.html";
    const target = join(dir, ...path.split("/"));
    try {
      const body = await readFile(target);
      res.writeHead(200, { "content-type": types[extname(target)] ?? "application/octet-stream" });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const START_TIMEOUT = 30_000;

/**
 * Launch Chrome with a DevTools port it picks itself (so it can never clash
 * with another process) and read that port from its "DevTools listening on"
 * line. Rejects with Chrome's own output if it exits or stalls.
 */
function launch(chromePath, profile) {
  return new Promise((resolve, reject) => {
    const chrome = spawn(
      chromePath,
      [
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--no-first-run",
        "--remote-debugging-port=0",
        `--user-data-dir=${profile}`,
        // Ubuntu 24.04 runners block Chrome's sandbox; we only render our own pages.
        ...(process.env.CI ? ["--no-sandbox"] : []),
        "about:blank",
      ],
      { stdio: ["ignore", "ignore", "pipe"] },
    );
    let log = "";
    const done = (err, port) => {
      clearTimeout(timer);
      if (err) {
        chrome.kill();
        reject(new Error(`${err}${log.trim() ? `\n${log.trim().slice(-1500)}` : ""}`));
      } else resolve({ chrome, port });
    };
    const timer = setTimeout(() => done(`Chrome did not start within ${START_TIMEOUT / 1000} s`), START_TIMEOUT);
    chrome.stderr.on("data", (chunk) => {
      log += chunk;
      const port = log.match(/DevTools listening on ws:\/\/[^\s/]+:(\d+)\//)?.[1];
      if (port) done(null, Number(port));
    });
    chrome.on("error", (err) => done(`Chrome could not be launched: ${err.message}`));
    chrome.on("exit", (code) => done(`Chrome exited with code ${code} before starting`));
  });
}

/**
 * Start headless Chrome, open one page and hand `fn` a DevTools `send`
 * function and an `open(url)` helper that resolves once the page and its
 * fonts have loaded. Chrome is always shut down afterwards.
 */
export async function withChrome(chromePath, fn) {
  const profile = await mkdtemp(join(tmpdir(), "rifkhan-chrome-"));
  let chrome;
  let ws;
  try {
    // A fresh CI machine can be slow to start Chrome the first time; try twice.
    let port;
    for (let attempt = 1; attempt <= 2 && !chrome; attempt++) {
      try {
        ({ chrome, port } = await launch(chromePath, profile));
      } catch (err) {
        if (attempt === 2) throw err;
        console.warn(`[chrome] first launch failed, retrying: ${err.message.split("\n")[0]}`);
      }
    }

    let page;
    for (let i = 0; i < 50 && !page; i++) {
      try {
        const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
        page = targets.find((t) => t.type === "page");
      } catch {
        /* not ready yet */
      }
      if (!page) await sleep(200);
    }
    if (!page) throw new Error("Chrome started but opened no page");

    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", resolve);
      ws.addEventListener("error", reject);
    });
    let id = 0;
    const pending = new Map();
    const waiting = new Map();
    ws.addEventListener("message", (e) => {
      const msg = JSON.parse(e.data);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
      } else if (msg.method && waiting.has(msg.method)) {
        waiting.get(msg.method)();
        waiting.delete(msg.method);
      }
    });
    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const n = ++id;
        pending.set(n, { resolve, reject });
        ws.send(JSON.stringify({ id: n, method, params }));
      });
    const evaluate = async (expression) =>
      (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;

    await send("Page.enable");
    const open = async (url) => {
      const loaded = new Promise((resolve) => waiting.set("Page.loadEventFired", resolve));
      await send("Page.navigate", { url });
      await loaded;
      await evaluate("document.fonts.ready.then(() => true)");
    };

    return await fn({ send, open, evaluate });
  } finally {
    ws?.close();
    chrome?.kill();
    await sleep(300);
    await rm(profile, { recursive: true, force: true }).catch(() => {});
  }
}
