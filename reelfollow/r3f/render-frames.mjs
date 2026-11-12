#!/usr/bin/env node
/* Frame driver for the S4 shop-sign insert.
   Serves dist/ on a loopback port and drives chrome-headless-shell
   (HYPERFRAMES_BROWSER_PATH) over CDP via puppeteer-core: for each
   ?f=N it waits for window.__FRAME_READY (set by the page after its
   single deterministic render) and screenshots with omitBackground,
   giving one transparent 640x640 PNG per frame.
   Usage: HYPERFRAMES_BROWSER_PATH=<bin> node render-frames.mjs [count] [only]
     [only] = comma list of frame indices (smoke test); default: all.
   Output: ../frames/f000.png .. f<count-1>.png                          */
import { createServer } from "node:http";
import { mkdir, readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const DIST = join(HERE, "dist");
const OUT = join(HERE, "..", "frames");
const COUNT = parseInt(process.argv[2] || "135", 10);
const ONLY = process.argv[3]
  ? process.argv[3].split(",").map((x) => parseInt(x, 10))
  : null;
const CHROME = process.env.HYPERFRAMES_BROWSER_PATH;
if (!CHROME) {
  console.error("HYPERFRAMES_BROWSER_PATH is not set");
  process.exit(1);
}

const MIME = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
  ".otf": "font/otf", ".json": "application/json",
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://127.0.0.1");
    let p = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
    if (p === "/" || p === "\\") p = "/index.html";
    const file = join(DIST, p);
    const data = await readFile(file);
    res.writeHead(200, { "Content-Type": MIME[extname(file)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("nf");
  }
});

await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
await mkdir(OUT, { recursive: true });
const frames = ONLY ?? Array.from({ length: COUNT }, (_, i) => i);
console.log(`serving ${DIST} on 127.0.0.1:${port}; rendering ${frames.length} frame(s)`);

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: [
    "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
    "--force-device-scale-factor=1",
    "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
  ],
});
let small = 0;
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 640, height: 640, deviceScaleFactor: 1 });
  for (const f of frames) {
    const out = join(OUT, `f${String(f).padStart(3, "0")}.png`);
    await page.goto(`http://127.0.0.1:${port}/index.html?f=${f}`,
      { waitUntil: "load", timeout: 60000 });
    await page.waitForFunction("window.__FRAME_READY === true",
      { timeout: 30000 });
    // one extra rAF so the compositor presents the drawn buffer
    await page.evaluate(() => new Promise((r) =>
      requestAnimationFrame(() => requestAnimationFrame(r))));
    await page.screenshot({ path: out, omitBackground: true });
    const s = await stat(out);
    if (s.size < 15000) {
      small++;
      console.error(`frame ${f}: suspiciously small PNG (${s.size} B) — WebGL may have failed`);
    }
    if (f % 25 === 0 || f === frames[frames.length - 1]) {
      console.log(`frame ${f} ok (${s.size} B)`);
    }
  }
} finally {
  await browser.close();
  server.close();
}
if (small > 0) {
  console.error(`::error::${small} frame(s) under 15 KB — insert render not trustworthy`);
  process.exit(1);
}
console.log(`done: ${frames.length} frame(s) -> ${OUT}`);
