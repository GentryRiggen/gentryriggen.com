/**
 * Takes Bug Safari's pictures from the game's own 3D: every bug's portrait,
 * every place, the home-page cover and the home-screen icons.
 *
 * With the dev server running:
 *   npx next dev -p 3462
 *   node scripts/bug-safari-art.mjs            (everything)
 *   node scripts/bug-safari-art.mjs icons      (bugs, places, extras, cover or icons)
 *   node scripts/bug-safari-art.mjs bugs slug  (only these bugs, or places)
 *   node scripts/bug-safari-art.mjs tricks dip (by name only: rare, hats, tricks)
 *
 * Pictures are cached for a year: raise ART_VERSION in lib/bug-safari/art.ts
 * (and VERSION here) when one that shipped changes. Icons carry their own
 * version (gameIconPaths in lib/game-kit/metadata.ts).
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const VERSION = 1;
const URL = process.env.BUG_SAFARI_URL ?? "http://localhost:3462";
const PUBLIC = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../public"
);
const ART = path.join(PUBLIC, `bug-safari/v${VERSION}`);
const ICONS = path.join(PUBLIC, "bug-safari-icons");
const only = process.argv[2];
const wants = (part) => !only || only === part;

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--mute-audio"],
});
const page = await browser.newPage({ viewport: { width: 1228, height: 768 } });
await page.goto(`${URL}/bug-safari`, { timeout: 120000 });
await page.waitForSelector('main[data-ready="true"]', { timeout: 90000 });
await mkdir(ART, { recursive: true });

const portrait = async (id, size) => {
  const url = await page.evaluate(
    ([i, s]) => window.__bugSafari.portrait(i, s),
    [id, size]
  );
  return sharp(Buffer.from(url.split(",")[1], "base64"))
    .trim()
    .toBuffer();
};

if (wants("bugs")) {
  // More words after "bugs": only these ones (new ones, say).
  const some = process.argv.slice(3);
  const ids = some.length
    ? some
    : await page.evaluate(() => window.__bugSafari.bugIds);
  for (const id of ids) {
    await sharp(await portrait(id, 640))
      .resize(320, 320, { fit: "inside" })
      .webp({ quality: 84 })
      .toFile(path.join(ART, `bug-${id}.webp`));
  }
  console.log(`${ids.length} bugs`);
}

/** Only the world, with nothing over it. */
await page.addStyleTag({
  content:
    "main[data-screen] > :not(canvas), nextjs-portal { display: none !important }",
});
const view = async (scene, seconds) => {
  await page.evaluate(
    ([s, n]) => {
      window.__bugSafari.visit(s);
      window.__bugSafari.skip(n);
    },
    [scene, seconds]
  );
  await page.waitForTimeout(500);
  return page.screenshot();
};

if (wants("places")) {
  // More words after "places": only these ones.
  const some = process.argv.slice(3);
  const all = [
    "meadow",
    "beach",
    "backyard",
    "pond",
    "log",
    "night",
    "jungle",
    "desert",
    "garden",
  ];
  for (const id of some.length ? some : all) {
    await sharp(await view(id, 6))
      .resize(640, 400, { fit: "cover" })
      .webp({ quality: 80 })
      .toFile(path.join(ART, `place-${id}.webp`));
  }
}

if (wants("places") && process.argv.length < 4) {
  await page.evaluate(() => window.__bugSafari.raise());
  await page.waitForTimeout(900);
  await page.evaluate(() => {
    for (let i = 0; i < 4; i += 1) {
      window.__bugSafari.act();
      window.__bugSafari.skip(1.5);
    }
  });
  await page.waitForTimeout(500);
  await sharp(await page.screenshot())
    .resize(640, 400, { fit: "cover" })
    .webp({ quality: 80 })
    .toFile(path.join(ART, "place-raise.webp"));
  console.log("places");
}

// Asked for by name, with their ids after it.
if (["rare", "hats"].includes(only)) {
  for (const id of process.argv.slice(3)) {
    const url = await page.evaluate(
      ([what, i]) =>
        what === "rare"
          ? window.__bugSafari.portrait(i, 640, undefined, undefined, true)
          : window.__bugSafari.hatPicture(i, 400),
      [only, id]
    );
    const side = only === "rare" ? 320 : 160;
    await sharp(Buffer.from(url.split(",")[1], "base64"))
      .trim()
      .resize(side, side, { fit: "inside" })
      .webp({ quality: 84 })
      .toFile(path.join(ART, `${only === "rare" ? "rare" : "hat"}-${id}.webp`));
  }
}
if (only === "tricks") {
  await page.setViewportSize({ width: 1000, height: 640 });
  await page.addStyleTag({
    content:
      "main[data-screen] > :not(canvas), nextjs-portal { display: none !important }",
  });
  for (const id of process.argv.slice(3)) {
    await page.evaluate((i) => window.__bugSafari.trick(i), id);
    await page.waitForTimeout(1500);
    if (id === "eyes") {
      // While the light is still on somebody, before they are lifted up.
      const at = (await page.evaluate(() => window.__bugSafari.targets()))[0];
      await page.mouse.click(at.x, at.y);
      await page.waitForFunction(() =>
        window.__bugSafari.targets().some((t) => t.name === "bug")
      );
      const clip = {
        x: Math.min(440, Math.max(0, at.x - 280)),
        y: Math.min(290, Math.max(0, at.y - 260)),
        width: 560,
        height: 350,
      };
      await sharp(await page.screenshot({ clip }))
        .resize(640, 400, { fit: "cover" })
        .webp({ quality: 80 })
        .toFile(path.join(ART, `trick-${id}.webp`));
      continue;
    }
    // Played until somebody turns up, then photographed.
    for (let i = 0; i < 40; i += 1) {
      const at = await page.evaluate(() => window.__bugSafari.targets());
      if (at.some((t) => t.name === "bug")) break;
      if (at[0]) await page.mouse.click(at[0].x, at[0].y, { delay: 60 });
      await page.waitForTimeout(400);
    }
    await page.waitForTimeout(600);
    await sharp(await page.screenshot())
      .resize(640, 400, { fit: "cover" })
      .webp({ quality: 80 })
      .toFile(path.join(ART, `trick-${id}.webp`));
  }
}

if (wants("extras")) {
  const keep = async (file) => {
    await page.waitForTimeout(500);
    await sharp(await page.screenshot())
      .resize(640, 400, { fit: "cover" })
      .webp({ quality: 80 })
      .toFile(path.join(ART, file));
  };
  await page.evaluate(() => window.__bugSafari.rescue());
  await page.waitForTimeout(900);
  await page.evaluate(() => window.__bugSafari.skip(1));
  await keep("place-rescue.webp");
  for (const id of ["luna", "stick"]) {
    await page.evaluate((i) => window.__bugSafari.raise(i), id);
    await page.waitForTimeout(900);
    await page.evaluate(() => {
      for (let i = 0; i < 4; i += 1) {
        window.__bugSafari.act();
        window.__bugSafari.skip(1.5);
      }
    });
    await keep(`raise-${id}.webp`);
  }
  console.log("extras");
}

if (wants("cover")) {
  const ladybug = await sharp(await portrait("ladybug", 900))
    .resize({ height: 430 })
    .toBuffer();
  await sharp(await view("meadow", 9))
    .composite([{ input: ladybug, left: 700, top: 320 }])
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(path.join(PUBLIC, "home/games/bug-safari.jpg"));
  console.log("cover");
}

if (wants("icons")) {
  await mkdir(ICONS, { recursive: true });
  const bug = await portrait("ladybug", 1024);
  for (const { file, size, scale } of [
    { file: "apple-touch-icon-v1.png", size: 180, scale: 0.8 },
    { file: "icon-192-v1.png", size: 192, scale: 0.8 },
    { file: "icon-512-v1.png", size: 512, scale: 0.8 },
    { file: "icon-512-maskable-v1.png", size: 512, scale: 0.6 },
  ]) {
    const tile = Buffer.from(`
      <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
        <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#a9d873"/><stop offset="1" stop-color="#5f9f38"/>
        </linearGradient></defs>
        <rect width="100" height="100" fill="url(#g)"/>
        <circle cx="50" cy="50" r="${50 * scale}" fill="#ffd34a"/>
      </svg>`);
    const inner = Math.round(size * scale * 0.98);
    await sharp(tile)
      .composite([
        {
          input: await sharp(bug)
            .resize(inner, inner, {
              fit: "contain",
              background: { r: 0, g: 0, b: 0, alpha: 0 },
            })
            .toBuffer(),
          gravity: "centre",
        },
      ])
      .flatten({ background: "#7db254" })
      .png()
      .toFile(path.join(ICONS, file));
  }
  console.log("icons");
}
await browser.close();
