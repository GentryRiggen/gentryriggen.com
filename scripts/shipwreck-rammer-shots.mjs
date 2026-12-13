#!/usr/bin/env node
/**
 * Screenshots of every ram-mode rammer drawn as her full model (1.54), at
 * the aimed hit camera: the cinematic "hit" shot 1.5 s after the blow, her
 * bow against the struck ship's side and crushing.
 *
 *   node scripts/shipwreck-rammer-shots.mjs <baseURL> [only]
 *
 * Needs a served e2e build (`NEXT_PUBLIC_E2E=1 npm run build`, then
 * `npx serve out`) or a dev server. For each rammer it opens
 * `/shipwreck?scene&ship=<struck>&wreck=olympic&rammer=<id>&quality=high`
 * at iPad landscape 1133x744 (the Titanic struck; the Olympic when the
 * Titanic rams), computes the run past the blow, seeks there paused, sets
 * the cinematic camera and saves `<OUT>/<NN>-<id>.png`, its caption in
 * `<OUT>/captions.txt` (a re-run replaces its line). `only` is a comma
 * list of rammer ids. A failed shot is logged and skipped.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const [baseURL = "http://localhost:3000", only = ""] = process.argv.slice(2);
const OUT = "/Users/griggen/dev/code/personal/shipwreck-shots/rammers";
const CAPTIONS = join(OUT, "captions.txt");
/** Shown seconds after the blow (the perf budget's ram moment). */
const AT_S = 1.5;

/** The rammers that had a plain block before 1.54, in the picker's order. */
const RAMMERS = [
  ["titanic", "RMS Titanic"],
  ["olympic", "RMS Olympic"],
  ["lusitania", "RMS Lusitania"],
  ["empress", "RMS Empress of Ireland"],
  ["storstad", "SS Storstad"],
  ["fitzgerald", "SS Edmund Fitzgerald"],
  ["carpathia", "RMS Carpathia"],
  ["britannic", "HMHS Britannic"],
  ["concordia", "Costa Concordia"],
  ["poseidon", "SS Poseidon"],
  ["triumph", "Carnival Triumph"],
  ["icon", "Icon of the Seas"],
  ["legend", "Legend of the Seas"],
  ["wonder", "Wonder of the Seas"],
  ["normandie", "SS Normandie"],
  ["arizona", "USS Arizona"],
  ["endurance", "Endurance"],
  ["elizabeth", "RMS Queen Elizabeth"],
  ["mary", "RMS Queen Mary"],
];

function writeCaption(file, caption) {
  const prev = existsSync(CAPTIONS)
    ? readFileSync(CAPTIONS, "utf8").split("\n").filter(Boolean)
    : [];
  const lines = prev.filter((l) => !l.startsWith(`${file} — `));
  lines.push(`${file} — ${caption}`);
  lines.sort();
  writeFileSync(CAPTIONS, lines.join("\n") + "\n");
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
const pick = only ? only.split(",") : null;
const failed = [];
const errors = [];
try {
  for (const [k, [id, name]] of RAMMERS.entries()) {
    if (pick && !pick.includes(id)) continue;
    const struck = id === "titanic" ? "olympic" : "titanic";
    const file = `${String(k + 1).padStart(2, "0")}-${id}.png`;
    const page = await browser.newPage({
      viewport: { width: 1133, height: 744 },
    });
    page.on("pageerror", (e) => errors.push(`${id}: ${e.message}`));
    try {
      await page.goto(
        `${baseURL}/shipwreck?scene&ship=${struck}&wreck=olympic&rammer=${id}&quality=high`,
        { timeout: 300000 }
      );
      await page.waitForFunction(
        (s) => window.__shipwreck?.getState?.().ship === s,
        struck,
        { timeout: 300000 }
      );
      await page.evaluate(() => window.__shipwreck.pause());
      const t0 = Date.now();
      for (;;) {
        const ok = await page.evaluate((at) => {
          const h = window.__shipwreck;
          h.pump(200);
          const s = h.getState();
          return s.done || s.computedT > at + 2;
        }, AT_S);
        if (ok) break;
        if (Date.now() - t0 > 300000) throw new Error("run never got there");
      }
      // The first seek after the run starts can be dropped: seek until
      // the shown time is there.
      for (let tries = 0; ; tries += 1) {
        const t = await page.evaluate((at) => {
          const h = window.__shipwreck;
          h.pause();
          h.seek(at);
          h.setCamera("cinematic");
          return h.getState().t;
        }, AT_S);
        await page.waitForTimeout(1000);
        const now = await page.evaluate(() => window.__shipwreck.getState().t);
        if (Math.abs(now - AT_S) < 0.01 && Math.abs(t - AT_S) < 0.01) break;
        if (tries > 5) throw new Error(`seek stuck at t=${now}`);
      }
      await page.waitForTimeout(4000);
      await page.screenshot({ path: join(OUT, file) });
      const struckName = struck === "olympic" ? "the Olympic" : "the Titanic";
      writeCaption(
        file,
        `${name} rams ${struckName}, square on at full speed: ${AT_S} s after the blow, the aimed hit camera`
      );
      console.log(file);
    } catch (e) {
      failed.push(`${id}: ${e.message}`);
      console.error(`FAILED ${id}: ${e.message}`);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
if (errors.length) {
  console.error("page errors:\n" + [...new Set(errors)].join("\n"));
}
if (failed.length) {
  console.error("failed shots:\n" + failed.join("\n"));
  process.exitCode = 1;
}
