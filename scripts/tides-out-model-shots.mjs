/**
 * Contact sheets of Tide's Out's models, in low sun on wet sand:
 *
 *   node scripts/tides-out-model-shots.mjs out.png landmark:temple item:pearl
 *   node scripts/tides-out-model-shots.mjs out.png prop            (all of them)
 *
 * --solids draws the footprint over a landmark, --views 1 only the first view
 * of each, --cols 6 how many pictures wide, --size 420 how many pixels wide
 * each, --plain leaves the names off, --eye x,y,z --look x,y,z one view from there. Prints each model's triangles.
 */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import ts from "typescript";

const ROOT = path.resolve(import.meta.dirname, "..");
const [out, ...rest] = process.argv.slice(2);
const flag = (name, or) => {
  const i = rest.indexOf(`--${name}`);
  return i < 0 ? or : rest.splice(i, 2)[1];
};
const views = Number(flag("views", 0));
const cols = Number(flag("cols", 0));
const size = Number(flag("size", 420));
const eye = flag("eye", "");
const look = flag("look", "0,6,0");
const solids = rest.includes("--solids");
const isPlain = rest.includes("--plain");
const wanted = rest.filter((x) => !x.startsWith("--"));

const PAGE = `<!doctype html><style>body{margin:0;background:#222}</style>
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/examples/jsm/":"/node_modules/three/examples/jsm/","@/":"/"}}</script>
<canvas></canvas><script type="module" src="/scripts/tides-out-model-page.ts"></script>`;

const server = createServer(async (req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);
  if (url === "/") {
    res.setHeader("content-type", "text/html");
    return res.end(PAGE);
  }
  const base = path.join(ROOT, url);
  const file = ["", ".ts", ".tsx", "/index.ts"]
    .map((x) => base + x)
    .find((x) => existsSync(x) && statSync(x).isFile());
  if (!file || !file.startsWith(ROOT)) {
    if (!url.includes("favicon")) console.error("not found:", url);
    res.statusCode = 404;
    return res.end();
  }
  let code = await readFile(file, "utf8");
  if (/\.tsx?$/.test(file))
    code = ts.transpileModule(code, {
      fileName: file,
      compilerOptions: { target: "ES2022", module: "ESNext", jsx: "react-jsx" },
    }).outputText;
  res.setHeader("content-type", "text/javascript");
  res.end(code);
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--mute-audio"],
});
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("page:", e.stack));
  page.on("console", (m) => console.log(m.text()));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction("window.shoot", null, { timeout: 20000 });
  const box = await page.evaluate((o) => window.shoot(o), {
    wanted,
    views,
    cols,
    size,
    solids,
    isPlain,
    eye: eye && eye.split(",").map(Number),
    look: look.split(",").map(Number),
  });
  await page.setViewportSize({ width: box.w, height: box.h });
  await page.locator("canvas").first().screenshot({ path: out });
} finally {
  await browser.close();
  server.close();
}
