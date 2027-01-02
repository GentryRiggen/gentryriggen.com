/**
 * A small picture of everything you can be in the two cut-open houses, drawn
 * by the game itself, for the album: a shape in the dark until you have been
 * it. (The real rooms have their own.)
 *
 *   npx next dev -p 3461
 *   node scripts/tattletale-things.mjs
 *
 * They are kept for a year: one that has shipped and changes needs the next
 * folder (`THINGS` in components/tattletale/ui/Book.tsx).
 */
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const ROOT = process.env.TATTLETALE_URL ?? "http://localhost:3461/tattletale";
const OUT = "public/tattletale-things/v1";

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--mute-audio", "--use-angle=metal"],
});
for (const place of ["house", "boat"]) {
  const page = await browser.newPage();
  await page.goto(ROOT, { waitUntil: "domcontentloaded" });
  await page.click(`[data-testid=place-${place}]`, { timeout: 90_000 });
  await page.click("[data-testid=side-hide]");
  await page.waitForSelector("[data-testid=tattletale][data-ready=true]", {
    timeout: 90_000,
  });
  // A round, so that it is this house that is up.
  await page.click("[data-testid=play-things]");
  await page.waitForTimeout(500);
  const all = await page.evaluate(() => {
    const { game } = window.__tattletale;
    return Object.keys(game.round.house.owns).map((k) => [k, game.picture(k)]);
  });
  mkdirSync(`${OUT}/${place}`, { recursive: true });
  for (const [kind, url] of all)
    await sharp(Buffer.from(url.split(",")[1], "base64"))
      .webp({ quality: 84, alphaQuality: 90 })
      .toFile(`${OUT}/${place}/${kind}.webp`);
  console.log(place, all.length);
  await page.close();
}
await browser.close();
