#!/usr/bin/env node
// Screenshots of Wingworks for comparing the look with the key art
// (wingworks-shots/art). Needs the dev server running:
//   npx next dev -p 3517
//   node scripts/wingworks-shots.mjs <out-dir> [prefix] [--reduced]
// WINGWORKS_URL overrides http://localhost:3517. Shots are iPad mini 6
// landscape (1133x744 CSS px at 2x): the hangar, then the flight at takeoff
// (on the runway), the coast (lighthouse ahead-left, like art 1), toward
// the sun over the sea (like art 4) and over the island (south shore, heading
// north), and up among the clouds. The air shots use the test hook `place(..., hold: true)`.
// --reduced takes them with reduced motion asked for (the still look).
// --sides adds four shots flying off the island's north, east, south and
// west coasts, out over the open sea (to check the sea has no seams).
// --hangar takes only the hangar. --size=WxH sets the viewport in CSS px
// (820x1180 is the iPad mini in portrait, 390x844 a phone).
import { mkdirSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const args = process.argv.slice(2);
const reduced = args.includes("--reduced");
const sides = args.includes("--sides");
const hangarOnly = args.includes("--hangar");
const size = args.find((a) => a.startsWith("--size="));
const [width, height] = size
  ? size.slice("--size=".length).split("x").map(Number)
  : [1133, 744];
const [out, prefix = ""] = args.filter((a) => !a.startsWith("--"));
if (!out) {
  console.error(
    "usage: node scripts/wingworks-shots.mjs <out-dir> [prefix] [--reduced] [--sides] [--hangar] [--size=WxH]"
  );
  process.exit(1);
}
mkdirSync(out, { recursive: true });
const base = process.env.WINGWORKS_URL ?? "http://localhost:3517";

const browser = await chromium.launch({
  args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"],
  headless: true,
});
const page = await browser.newPage({
  viewport: { width, height },
  deviceScaleFactor: 2,
});
if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
const shot = async (name) => {
  const file = path.join(out, `${prefix}${name}.png`);
  await page.screenshot({ path: file });
  console.log(file);
};
// Where the sun is in the world, as a direction to it (x east, z south).
// Copied from `SUN` in components/wingworks/look/goldenHour.ts (its x and
// z): change both together.
const SUN = { x: 0.45, z: -0.82 };
// The lighthouse (HOME.landmarks "lighthouse", lib/wingworks/world/home.ts);
// the world is fixed, so its point is written here.
const LIGHTHOUSE = { x: -638.9, z: 562.1 };

const settle = (ms = 1200) => page.waitForTimeout(ms);

await page.goto(`${base}/wingworks`);
await page.waitForFunction(() => Boolean(window.__wingworks), null, {
  timeout: 120_000,
});
await page.getByRole("button", { name: "Fly" }).waitFor({ timeout: 60_000 });
await settle(3000);
await shot("hangar");
if (hangarOnly) {
  await browser.close();
  process.exit(0);
}

await page.evaluate(() => window.__wingworks.fly());
await page.waitForFunction(() => Boolean(window.__wingworks?.flight), null, {
  timeout: 60_000,
});
await settle(2500);
await shot("flight-takeoff");

/** Holds the plane at a point and waits for the chase camera to settle. */
const place = async (at) => {
  await page.evaluate(
    (a) => window.__wingworks.flight.place({ ...a, hold: true }),
    at
  );
  await settle(4500);
};

// Coast: 140 m up, 350 m off the lighthouse, flying in from the sea with
// it ahead and a little to the left.
const toIsland = Math.atan2(-LIGHTHOUSE.z, -LIGHTHOUSE.x);
const bearing = toIsland;
await place({
  x: LIGHTHOUSE.x - 350 * Math.cos(bearing),
  y: 140,
  z: LIGHTHOUSE.z - 350 * Math.sin(bearing),
  heading: bearing + 0.35,
});
await shot("flight-coast");

// Sun: over the sea north of the island, 120 m up, heading toward the sun's
// compass direction (away from the island, so it is open sea ahead).
await place({ x: 300, y: 120, z: -1300, heading: Math.atan2(SUN.z, SUN.x) });
await shot("flight-sun");

// Island: 250 m up over the south shore, heading north (-z).
await place({ x: 0, y: 250, z: 900, heading: -Math.PI / 2 });
await shot("flight-island");

// Clouds: up at cloud height off the island's east side, a near cloud ahead
// and a little to one side, heading toward the sun so it is lit from behind
// (like art 3). The cloud's middle and base are from `cloudPuffs()` in
// components/wingworks/flight/world/Clouds.tsx: change both together.
const CLOUD = { x: 1005, z: -341, base: 257 };
const sunLen = Math.hypot(SUN.x, SUN.z);
const [sx, sz] = [SUN.x / sunLen, SUN.z / sunLen];
await place({
  x: CLOUD.x - sx * 600 - sz * 220,
  y: CLOUD.base + 40,
  z: CLOUD.z - sz * 600 + sx * 220,
  heading: Math.atan2(sz, sx),
});
await shot("flight-clouds");

if (sides) {
  // 300 m up, just off each coast, flying out and a little across, so the
  // open sea from near the shore to far out is in view.
  for (const [name, ang] of [
    ["n", -Math.PI / 2],
    ["e", 0],
    ["s", Math.PI / 2],
    ["w", Math.PI],
  ]) {
    await place({
      x: Math.cos(ang) * 950,
      y: 300,
      z: Math.sin(ang) * 950,
      heading: ang + 0.6,
    });
    await shot(`flight-off-${name}`);
  }
}
await browser.close();
