#!/usr/bin/env node
/**
 * Each ship's picture on Shipwreck's start screen, from her real 3D model:
 * public/shipwreck-thumbs/v<THUMB_VERSION>/<ship>.webp.
 *
 *   npx next dev --webpack -p 3417            # in another terminal
 *   npm run shipwreck:thumbs                  # every ship
 *   npm run shipwreck:thumbs -- lexington     # one ship (a new one)
 *
 * The base URL is http://localhost:3417, or SHIPWRECK_URL; the browser is
 * Playwright's Chromium, or SHIPWRECK_BROWSER=chrome for the Mac's own. Opens the model
 * viewer (`/shipwreck?model&ship=<id>`) at its "thumb" camera and stage
 * (`components/shipwreck/model/thumbStage.ts`): the same three-quarter bow
 * view for every ship, high tier, daylight, her default paint, fitted to
 * the frame. Software WebGL, so a picture comes out the same on any
 * machine. The size and version are read from `lib/shipwreck/thumbs.ts`,
 * the ships from SHIP_IDS.
 */
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const read = (file) =>
  readFileSync(join(import.meta.dirname, "..", file), "utf8");
const constant = (name) =>
  Number(
    read("lib/shipwreck/thumbs.ts").match(new RegExp(`${name} = (\\d+)`))[1]
  );
const ALL = [
  ...read("lib/shipwreck/ships/index.ts")
    .match(/SHIP_IDS = \[([\s\S]*?)\]/)[1]
    .matchAll(/"([a-z]+)"/g),
].map((m) => m[1]);

const baseURL = process.env.SHIPWRECK_URL ?? "http://localhost:3417";
const width = constant("THUMB_WIDTH");
const height = constant("THUMB_HEIGHT");
const outDir = join(
  import.meta.dirname,
  `../public/shipwreck-thumbs/v${constant("THUMB_VERSION")}`
);
const asked = process.argv.slice(2);
const unknown = asked.filter((id) => !ALL.includes(id));
if (unknown.length > 0) {
  console.error(`Not in SHIP_IDS: ${unknown.join(", ")}`);
  process.exit(1);
}
const ships = asked.length > 0 ? asked : ALL;

mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.SHIPWRECK_BROWSER,
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
let total = 0;
try {
  for (const ship of ships) {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 2,
    });
    page.on("pageerror", (e) => console.error("pageerror", e.message));
    const ready = () =>
      page.waitForFunction(
        () => window.__shipwreck?.getModelInfo?.()?.ready === true,
        null,
        { timeout: 180_000 }
      );
    await page.goto(`${baseURL}/shipwreck?model&ship=${ship}`, {
      timeout: 180_000,
    });
    await page.addStyleTag({
      content: "nextjs-portal { display: none !important; }",
    });
    await ready();
    const shown = await page.evaluate(
      () => window.__shipwreck.getModelInfo().ship
    );
    if (shown !== ship)
      throw new Error(
        `The model viewer showed ${shown}, not ${ship}: add her to shipFromUrl in ModelViewer.tsx`
      );
    await page.evaluate(() =>
      window.__shipwreck.setModelView({ camera: "thumb", stage: "thumb" })
    );
    await ready();
    await page.waitForTimeout(1200);
    const png = await page.screenshot();
    const { size } = await sharp(png)
      .resize(width, height, { kernel: "lanczos3" })
      .webp({ quality: 74, effort: 6, smartSubsample: true })
      .toFile(join(outDir, `${ship}.webp`));
    total += size;
    console.log(`${ship}.webp ${(size / 1024).toFixed(1)} KB`);
    await page.close();
  }
} finally {
  await browser.close();
}
console.log(`${ships.length} pictures, ${(total / 1024).toFixed(0)} KB`);
