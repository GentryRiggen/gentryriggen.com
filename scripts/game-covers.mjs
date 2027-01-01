/**
 * Shoots the clean pictures (no buttons, no text) the shared game menu and
 * the What's new pages wear: public/game-covers/v1/<slug>.webp, 960x600, and
 * the same picture large for the games console (/games) in v1/wide/, 1440x900.
 * Bug Safari, Wingworks, Tide's Out and Floodgate use their homepage pictures,
 * Hardpoint its art, and Tattletale has scripts/tattletale-pictures.mjs.
 *
 *   npx next dev -p 3417        (in another terminal)
 *   node scripts/game-covers.mjs [--wide] [slug...]
 *
 * The files are cached for a year: a changed picture needs a new folder
 * (COVER_VERSION in lib/game-kit/covers.ts and OUT below).
 */
import fs from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const BASE = process.env.GAMES_URL ?? "http://localhost:3417";
const OUT = "public/game-covers/v1";
const args = process.argv.slice(2);
/** --wide leaves the small pictures (already cached for a year) alone. */
const wideOnly = args.includes("--wide");
const only = args.filter((arg) => !arg.startsWith("--"));

const CANVAS_ONLY =
  "body *{visibility:hidden!important}canvas{visibility:visible!important;opacity:1!important}nextjs-portal{display:none}";

const shots = {
  "planet-smasher": {
    clip: { x: 250, y: 150, width: 720, height: 450 },
    css: CANVAS_ONLY,
    async stage(page) {
      await page.goto(`${BASE}/planet-smasher`);
      await page.waitForFunction(() => Boolean(window.__planetSmasher));
      await page.waitForTimeout(5000);
      await page.mouse.click(610, 250);
      await page.waitForTimeout(1500);
      await page.mouse.click(520, 330);
      await page.waitForTimeout(1050);
    },
  },
  "plane-builder": {
    clip: { x: 200, y: 270, width: 640, height: 400 },
    css: CANVAS_ONLY,
    async stage(page) {
      await page.addInitScript(() => {
        window.__PLANE_BUILDER_TEST__ = { holdFlightSeconds: 3 };
      });
      await page.goto(`${BASE}/plane-builder`);
      await page.waitForFunction(() => Boolean(window.__planeBuilderStore));
      await page.waitForTimeout(1500);
      await page.evaluate(() => {
        const store = window.__planeBuilderStore.getState();
        const levels = Object.fromEntries(
          Object.entries(store.progress.levels).map(([id, level]) => [
            id,
            {
              ...level,
              tiers: Object.fromEntries(
                Object.keys(level.tiers).map((t) => [t, 3])
              ),
            },
          ])
        );
        store.hydrate({
          ...store.progress,
          levels,
          unlocked: Object.keys(levels),
        });
        store.openLevel("canyon");
        store.beginFlight({ pitch: 0.6, yaw: 0, power: 1 });
      });
      await page.waitForTimeout(7000);
    },
  },
  "ship-builder": {
    clip: { x: 354, y: 240, width: 620, height: 387.5 },
    css: CANVAS_ONLY,
    async stage(page) {
      await page.addInitScript(() => {
        window.__SHIP_BUILDER_TEST__ = { freezeTime: 3, ao: true };
        localStorage.setItem(
          "ship-builder:ui:collapsed",
          JSON.stringify({ left: true, right: true })
        );
      });
      await page.goto(`${BASE}/ship-builder`);
      await page.getByRole("button", { name: "New", exact: true }).click();
      const dialog = page.getByRole("dialog", { name: "New ship" });
      await dialog.getByRole("button", { name: /Ocean liner/ }).click();
      await dialog.getByRole("button", { name: /RMS Titanic/ }).click();
      await page.getByRole("button", { name: "Calm sea" }).click();
      await page.waitForTimeout(9000);
    },
  },
  shipwreck: {
    // Tall enough that the whole clip is her canvas, not the page below it.
    viewport: { width: 1200, height: 900 },
    clip: { x: 0, y: 160, width: 730, height: 456.25 },
    css: CANVAS_ONLY,
    async stage(page) {
      await page.goto(`${BASE}/shipwreck`);
      await page.waitForFunction(
        () =>
          document.querySelector('[data-testid="shipwreck-ship-area"]')?.dataset
            .drawn === "true",
        null,
        { timeout: 60000 }
      );
      await page.waitForTimeout(3000);
    },
  },
};

fs.mkdirSync(`${OUT}/wide`, { recursive: true });
const wants = (slug) => only.length === 0 || only.includes(slug);
const save = async (image, slug) => {
  const picture = await image.toBuffer();
  const at = (width, height, quality, file) =>
    sharp(picture)
      .resize(width, height)
      .webp({ quality })
      .toFile(`${OUT}/${file}`);
  if (!wideOnly) await at(960, 600, 82, `${slug}.webp`);
  await at(1440, 900, 78, `wide/${slug}.webp`);
};

if (wants("hardpoint"))
  await save(
    sharp("public/hardpoint/art/6/title-wide-her-overwatch-armed.webp").extract(
      { left: 200, top: 0, width: 1848, height: 1155 }
    ),
    "hardpoint"
  );
for (const slug of ["bug-safari", "wingworks", "tides-out", "floodgate"])
  if (wants(slug)) await save(sharp(`public/home/games/${slug}.jpg`), slug);

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--mute-audio", "--use-angle=metal"],
});
for (const [slug, shot] of Object.entries(shots)) {
  if (!wants(slug)) continue;
  const page = await browser.newPage({
    viewport: shot.viewport ?? { width: 1200, height: 750 },
    colorScheme: "light",
    deviceScaleFactor: 2,
  });
  await shot.stage(page);
  const isFilled = await page.evaluate(
    ({ x, y, width, height }) =>
      [...document.querySelectorAll("canvas")].some((canvas) => {
        const box = canvas.getBoundingClientRect();
        return (
          box.left <= x &&
          box.top <= y &&
          box.right >= x + width &&
          box.bottom >= y + height
        );
      }),
    shot.clip
  );
  if (!isFilled)
    throw new Error(`${slug}: the clip runs past the canvas (a blank band)`);
  await page.addStyleTag({ content: shot.css });
  await page.waitForTimeout(400);
  await save(sharp(await page.screenshot({ clip: shot.clip })), slug);
  await page.close();
  console.log("shot", slug);
}
await browser.close();
