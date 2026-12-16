// A small server and a GPU Chromium for rendering Hardpoint's art.
import { existsSync, readFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const TYPES = { ".js": "text/javascript", ".html": "text/html" };

export async function openStudio() {
  const server = http
    .createServer((req, res) => {
      const url = decodeURIComponent(req.url.split("?")[0]);
      const file = url.startsWith("/three/")
        ? path.join(root, "node_modules", url)
        : url.startsWith("/models/")
          ? path.join(root, "components/hardpoint/hangar", url)
          : path.join(here, url);
      if (!existsSync(file)) return res.writeHead(404).end();
      res.writeHead(200, {
        "content-type": TYPES[path.extname(file)] ?? "application/octet-stream",
      });
      res.end(readFileSync(file));
    })
    .listen(0, "127.0.0.1");
  await new Promise((ok) => server.on("listening", ok));
  const browser = await chromium.launch({
    args: [
      "--use-angle=metal",
      "--enable-gpu",
      "--ignore-gpu-blocklist",
      "--mute-audio",
    ],
  });
  const page = await browser.newPage({
    viewport: { width: 1200, height: 1300 },
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.log("page:", m.text().slice(0, 300));
  });
  page.on("pageerror", (e) => console.log("page:", e.message));
  // The paint style: "splat" (the game's), "brush" or "lights".
  if (process.env.TAKE)
    await page.addInitScript(
      `window.TAKE = ${JSON.stringify(process.env.TAKE)}`
    );
  const url = `http://127.0.0.1:${server.address().port}/lib/scene.html`;
  return {
    /** Draws one shot in a fresh page (WebGL contexts are few). */
    async shoot(name, args) {
      await page.goto(url);
      await page.waitForFunction("window.shotsReady");
      const data = await page.evaluate(
        ([n, a]) => window.SHOTS[n](a),
        [name, args]
      );
      return Buffer.from(data.split(",")[1], "base64");
    },
    async close() {
      await browser.close();
      server.close();
    },
  };
}
