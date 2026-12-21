#!/usr/bin/env node
// Screenshots of Wingworks for comparing the look with the key art
// (wingworks-shots/art). Needs the dev server running:
//   npx next dev -p 3517
//   node scripts/wingworks-shots.mjs <out-dir> [prefix]
// WINGWORKS_URL overrides http://localhost:3517. Shots are iPad mini 6
// landscape (1133x744 CSS px at 2x): the hangar, then a flight at
// takeoff, climbing over the island, out over the shore and over the sea.
import { mkdirSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const out = process.argv[2];
const prefix = process.argv[3] ?? "";
if (!out) {
  console.error("usage: node scripts/wingworks-shots.mjs <out-dir> [prefix]");
  process.exit(1);
}
mkdirSync(out, { recursive: true });
const base = process.env.WINGWORKS_URL ?? "http://localhost:3517";

const browser = await chromium.launch({
  args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"],
  headless: true,
});
const page = await browser.newPage({
  viewport: { width: 1133, height: 744 },
  deviceScaleFactor: 2,
});
const shot = async (name) => {
  const file = path.join(out, `${prefix}${name}.png`);
  await page.screenshot({ path: file });
  console.log(file);
};
const settle = (ms = 1200) => page.waitForTimeout(ms);

await page.goto(`${base}/wingworks`);
await page.waitForFunction(() => Boolean(window.__wingworks), null, {
  timeout: 120_000,
});
await page.getByRole("button", { name: "Fly" }).waitFor({ timeout: 60_000 });
await settle(3000);
await shot("hangar");

await page.evaluate(() => window.__wingworks.fly());
await page.waitForFunction(() => Boolean(window.__wingworks?.flight), null, {
  timeout: 60_000,
});
await settle(2500);
await shot("flight-takeoff");
const ff = (s, pitch = 0, roll = 0) =>
  page.evaluate(
    ([s, pitch, roll]) =>
      window.__wingworks.flight.fastForward(s, { pitch, roll }),
    [s, pitch, roll]
  );
await ff(9, 0.5);
await settle();
await shot("flight-climb");
await ff(6, 0.15, 0.35);
await settle();
await shot("flight-island");
await ff(10, 0.05, -0.2);
await settle();
await shot("flight-shore");
await ff(12, 0, 0);
await settle();
await shot("flight-sea");
await browser.close();
