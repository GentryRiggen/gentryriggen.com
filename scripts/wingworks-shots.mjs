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
// --islands takes 0.4.0's archipelago instead: 01 high over home toward
// each other island (three views side by side), 02 the approach to Palm
// Key over the wreck, 03 Ridge Island's waterfall, 04 Orchard Isle's
// windmill and rows, 05 the map (cut from the corner of a shot).
import { mkdirSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const args = process.argv.slice(2);
const reduced = args.includes("--reduced");
const sides = args.includes("--sides");
const hangarOnly = args.includes("--hangar");
const islands = args.includes("--islands");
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
if (!islands) await shot("hangar");
if (hangarOnly) {
  await browser.close();
  process.exit(0);
}

await page.evaluate(() => window.__wingworks.fly());
await page.waitForFunction(() => Boolean(window.__wingworks?.flight), null, {
  timeout: 60_000,
});
await settle(2500);
if (!islands) await shot("flight-takeoff");

/** Holds the plane at a point and waits for the chase camera to settle. */
const place = async (at) => {
  await page.evaluate(
    (a) => window.__wingworks.flight.place({ ...a, hold: true }),
    at
  );
  await settle(4500);
};

if (islands) {
  await islandShots();
  await browser.close();
  process.exit(0);
}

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

/**
 * 0.4.0's islands. The world is fixed, so its points are written here:
 * the islands' centres, Palm Key's runway (heading 2.77; its approach is
 * from the reef end, where the wreck lies), the windmill and the
 * waterfall's lip (it falls toward home, heading 0.686), from
 * lib/wingworks/world/islands.ts.
 */
async function islandShots() {
  const { default: sharp } = await import("sharp");
  const ISLES = {
    palm: { x: 2300, z: -900 },
    orchard: { x: 300, z: 2500 },
    ridge: { x: -2200, z: -1800 },
  };
  const MILL = { x: 170, z: 2330 };
  const FALL = { x: -1942, z: -1641, heading: 0.686 };
  const PALM_RUNWAY = { x: 2300, z: -900, heading: 2.77 };
  const file = (name) => path.join(out, `${prefix}${name}.png`);
  /** From `d` m off a point, along bearing `b`, looking back at it. */
  const from = (p, b, d, y, turn = 0) => ({
    x: p.x + d * Math.cos(b),
    y,
    z: p.z + d * Math.sin(b),
    heading: b + Math.PI + turn,
  });

  // 01: high over home toward each island in turn, side by side.
  const views = [];
  for (const id of ["ridge", "palm", "orchard"]) {
    const t = ISLES[id];
    const b = Math.atan2(t.z, t.x);
    await place({ x: 0, y: 520, z: 0, heading: b });
    views.push(await page.screenshot());
  }
  const w = width * 2;
  const h = height * 2;
  const strip = await sharp({
    create: { width: w * 3, height: h, channels: 3, background: "#000" },
  })
    .composite(views.map((input, i) => ({ input, left: i * w, top: 0 })))
    .png()
    .toBuffer();
  await sharp(strip)
    .resize({ width: Math.min(w * 3, 3600) })
    .toFile(file("01-archipelago-high"));
  console.log(file("01-archipelago-high"));

  // 02: coming in to Palm Key over the reef, the wreck in the shallows.
  const c = Math.cos(PALM_RUNWAY.heading);
  const s = Math.sin(PALM_RUNWAY.heading);
  await place({
    x: PALM_RUNWAY.x - 700 * c,
    y: 70,
    z: PALM_RUNWAY.z - 700 * s,
    heading: PALM_RUNWAY.heading - 0.28,
  });
  await shot("02-palm-approach");

  // 03: Ridge Island from home's side, the waterfall down its slope.
  await place(from(FALL, FALL.heading, 420, 140, 0.2));
  await shot("03-ridge");

  // 04: Orchard Isle from the west, the windmill and the orchard's rows.
  await place(from(MILL, Math.PI - 0.4, 230, 110, 0.25));
  await shot("04-orchard");

  // 05: the map, cut from the top right corner of the last shot.
  const map = await page.getByTestId("flight-map").boundingBox();
  if (map) {
    const pad = 16;
    await page.screenshot({
      path: file("05-minimap"),
      clip: {
        x: map.x - pad,
        y: map.y - pad,
        width: map.width + pad * 2,
        height: map.height + pad * 2,
      },
    });
    console.log(file("05-minimap"));
  }
}
