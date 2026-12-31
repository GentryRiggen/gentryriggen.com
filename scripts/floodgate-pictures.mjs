/**
 * Every picture of Floodgate on its screens, the shared menu's cover and the
 * home page's card, taken in the game itself.
 *
 *   npx next dev -p 3425        (in another terminal)
 *   node scripts/floodgate-pictures.mjs [valleys|finds|cards ...]
 *
 * They are cached for a year: a changed one that already shipped needs a new
 * folder (DIR in components/floodgate/ui/pictures.ts) or COVER_VERSION in
 * lib/game-kit/covers.ts.
 */
import fs from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const BASE = process.env.GAMES_URL ?? "http://localhost:3425";
const ART = "public/floodgate-art/v1";
const which = process.argv.slice(2);
const isOn = (what) => which.length === 0 || which.includes(what);
fs.mkdirSync(ART, { recursive: true });

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--mute-audio", "--use-angle=metal", "--ignore-gpu-blocklist"],
});

/** The game with nothing over it but the valley. */
async function stage(width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("pageerror", (e) => console.error("page:", e.message));
  await page.goto(`${BASE}/floodgate`);
  await page.waitForSelector('main[data-ready="true"]', { state: "attached" });
  await page.addStyleTag({
    content:
      "main > :not(canvas), nextjs-portal { visibility: hidden !important }",
  });
  return page;
}

async function open(page, valley) {
  await page.evaluate((id) => window.__floodgate.open(id, "play"), valley);
  await page.waitForSelector(`main[data-valley="${valley}"][data-screen=play]`);
  await page.waitForTimeout(600);
}

async function shoot(page, file, width, height, quality = 84) {
  await page.waitForTimeout(1800);
  const png = await page.screenshot();
  const pic = sharp(png).resize(width, height, { fit: "cover" });
  await (
    file.endsWith(".jpg")
      ? pic.jpeg({ quality, mozjpeg: true })
      : pic.webp({ quality })
  ).toFile(file);
  console.log(file);
}

/** Lets the river run, and floods a little at the end. */
const run = (page, river, flood = 0) =>
  page.evaluate(
    ([river, flood]) => {
      const e = window.__floodgate.engine();
      e.setGate(1);
      e.skip(river);
      if (flood) {
        e.setGate(2);
        e.skip(flood);
      }
    },
    [river, flood]
  );

if (isOn("valleys")) {
  const page = await stage(1200, 750);
  for (const id of ["creek", "canyon", "volcano", "beach"]) {
    await open(page, id);
    await run(page, 45);
    await page.evaluate(() => window.__floodgate.engine().lookAt(0, 2, 0.74));
    await shoot(page, `${ART}/${id}.webp`, 960, 600);
  }
  await page.close();
}

if (isOn("finds")) {
  const page = await stage(960, 720);
  for (const id of ["creek", "canyon", "volcano", "beach"]) {
    await open(page, id);
    const finds = await page.evaluate(() =>
      window.__floodgate.engine().session.valley.finds.map((f) => f.id)
    );
    // The submarine comes last: the water has to run on for it.
    finds.sort((a, b) => (a === "submarine") - (b === "submarine"));
    for (const find of finds) {
      await page.evaluate((id) => {
        const e = window.__floodgate.engine();
        const { find } = e.session.finds.find((f) => f.find.id === id);
        const { ground, first, water } = e.session.field;
        // A wide clean pit down to its waist, with sloping sides.
        for (let i = 0; i < ground.length; i += 1) {
          const x = ((i % 256) + 0.5) / 2 - 64;
          const z = (Math.floor(i / 256) + 0.5) / 2 - 64;
          const off = Math.hypot(x - find.x, z - find.z) - find.r * 1.7;
          const pit = find.y - find.r * 0.3 + Math.max(0, off) * 0.8;
          ground[i] = Math.min(first[i], pit);
          if (off < find.r * 2) water[i] = 0;
        }
        // Nothing fallen in over it.
        for (const t of e.session.things)
          if (
            ["palm", "pine", "signpost"].includes(t.kind) &&
            Math.hypot(t.x - find.x, t.z - find.z) < find.r * 4
          )
            t.state = "gone";
        // The submarine shows itself on the sea.
        if (id === "submarine") e.skip(9);
        e.lookAt(find.x, find.z, (find.r * 6.4) / 172);
      }, find);
      await shoot(page, `${ART}/find-${find}.webp`, 480, 360);
    }
  }
  await page.close();
}

if (isOn("cards")) {
  const page = await stage(1600, 1000);
  await open(page, "creek");
  await run(page, 50);
  await page.evaluate(() => window.__floodgate.engine().lookAt(3, 16, 0.5));
  await shoot(page, "public/game-covers/v1/floodgate.webp", 960, 600);
  await shoot(page, "public/home/games/floodgate.jpg", 1228, 768, 82);
  await page.close();
}

await browser.close();
