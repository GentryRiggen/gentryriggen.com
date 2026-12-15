#!/usr/bin/env node
/**
 * Screenshots of the Felicity Ace's two weeks.
 *
 *   node scripts/shipwreck-felicity-shots.mjs <baseURL> <outDir> [only] [quality]
 *
 * Needs a running dev server. Opens `/shipwreck?scene&ship=felicity`, waits
 * for her run, then seeks to each shot and saves `<outDir>/<id>.png` and the
 * draw counts. Times are shown seconds (`FELICITY_TIMES`).
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const [
  baseURL = "http://localhost:3000",
  outDir = ".screenshots/felicity",
  only = "",
  quality = "high",
] = process.argv.slice(2);

const SHOTS = [
  { id: "before", t: -5 },
  { id: "first-fire", t: 60 },
  { id: "alarms", t: 330 },
  { id: "alarms-xray", t: 330, xray: true },
  { id: "day-3", t: 700 },
  { id: "day-5", t: 1000 },
  { id: "day-5-xray", t: 1000, xray: true },
  { id: "day-4-night", t: 890 },
  { id: "tugs", t: 1480 },
  { id: "tow", t: 1900 },
  { id: "day-14", t: 2950 },
  { id: "listing", t: 4080 },
  { id: "going", t: 4900 },
  { id: "under", t: 5140 },
];

mkdirSync(outDir, { recursive: true });
const pick = only ? only.split(",") : null;
const browser = await chromium.launch({
  args: [
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
    "--mute-audio",
  ],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1133, height: 744 },
  });
  page.on("pageerror", (e) => console.error("pageerror", e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.error("console", m.text().slice(0, 600));
  });
  await page.goto(
    `${baseURL}/shipwreck?scene&ship=felicity&quality=${quality}`
  );
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
  await page.waitForFunction(
    () => window.__shipwreck?.getState?.().done === true,
    null,
    { timeout: 400_000 }
  );
  await page.evaluate(() => window.__shipwreck.pause());
  for (const s of SHOTS.filter((x) => !pick || pick.includes(x.id))) {
    await page.evaluate((shot) => {
      const h = window.__shipwreck;
      h.seek(shot.t);
      h.setXray(shot.xray === true);
      h.setCamera(shot.camera ?? "cinematic");
    }, s);
    await page.waitForTimeout(3500);
    await page.screenshot({ path: join(outDir, `${s.id}.png`) });
    const info = await page.evaluate(() => {
      const r = window.__shipwreckRenderInfo;
      return r && { calls: r.calls, triangles: r.triangles };
    });
    console.log(s.id, JSON.stringify(info));
  }
} finally {
  await browser.close();
}
