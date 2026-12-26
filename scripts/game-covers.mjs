/**
 * Shoots the clean pictures (no buttons, no text) the shared game menu and
 * the What's new pages wear: public/game-covers/v1/<slug>.webp, 960x600.
 * Bug Safari and Wingworks use their painted covers, Hardpoint its art.
 *
 *   npx next dev -p 3417        (in another terminal)
 *   node scripts/game-covers.mjs [slug...]
 *
 * The files are cached for a year: a changed picture needs a new folder
 * (COVER_VERSION in lib/game-kit/covers.ts and OUT below).
 */
import fs from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const BASE = process.env.GAMES_URL ?? "http://localhost:3417";
const OUT = "public/game-covers/v1";
const only = process.argv.slice(2);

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
  "ever-onward": {
    clip: { x: 160, y: 215, width: 560, height: 350 },
    css: '[data-testid="eo-start"] main{visibility:hidden}[data-testid="eo-start"] main svg{visibility:visible}[data-testid="eo-start"] ul svg{visibility:hidden}[data-testid="game-menu-open"],nextjs-portal{display:none}',
    async stage(page) {
      await page.goto(`${BASE}/ever-onward`);
      await page.waitForTimeout(4000);
    },
  },
  flamelings: {
    clip: { x: 0, y: 190, width: 840, height: 525 },
    css: "nextjs-portal{display:none}",
    async stage(page) {
      await page.goto(`${BASE}/flamelings`);
      await page.waitForFunction(() => Boolean(window.__flamelings));
      const evening = new Date(2026, 10, 17, 19).getTime();
      await page.evaluate((t) => window.__flamelings.setNow(t), evening);
      await page.getByTestId("hatch-new").click();
      for (let i = 0; i < 5; i++) await page.getByTestId("egg").click();
      await page.getByRole("button", { name: "Hello, little flame!" }).click();
      await page.getByLabel("Name your flameling").fill("Pip");
      await page.getByRole("button", { name: "Welcome home!" }).click();
      await page.evaluate(() => window.__flamelings.quietHappenings());
      await page.waitForTimeout(3500);
    },
  },
};

fs.mkdirSync(OUT, { recursive: true });
const wants = (slug) => only.length === 0 || only.includes(slug);
const save = (image, slug) =>
  image.resize(960, 600).webp({ quality: 82 }).toFile(`${OUT}/${slug}.webp`);

if (wants("hardpoint"))
  await save(
    sharp("public/hardpoint/art/6/title-wide-her-overwatch-armed.webp").extract(
      { left: 200, top: 0, width: 1848, height: 1155 }
    ),
    "hardpoint"
  );
for (const slug of ["bug-safari", "wingworks"])
  if (wants(slug)) await save(sharp(`public/home/games/${slug}.jpg`), slug);

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--mute-audio", "--use-angle=metal"],
});
for (const [slug, shot] of Object.entries(shots)) {
  if (!wants(slug)) continue;
  const page = await browser.newPage({
    viewport: { width: 1200, height: 750 },
    colorScheme: "light",
    deviceScaleFactor: 2,
  });
  await shot.stage(page);
  await page.addStyleTag({ content: shot.css });
  await page.waitForTimeout(400);
  await save(sharp(await page.screenshot({ clip: shot.clip })), slug);
  await page.close();
  console.log("shot", slug);
}
await browser.close();
