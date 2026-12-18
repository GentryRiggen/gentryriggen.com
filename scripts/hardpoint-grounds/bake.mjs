// Bakes each faction's ground (0.66.0, the Reset): a landscape drawn by a
// raymarching shader (ground.html), saved as WebP in
// public/hardpoint/grounds/<VERSION>/:
//   node scripts/hardpoint-grounds/bake.mjs [only] [--draft]
// `only` is a comma list of grounds (farm, brass, rattlers, quiet,
// overwatch). Needs a GPU. A changed picture needs a new VERSION here and
// GROUND_VERSION in components/hardpoint/ground/grounds.ts.
// Since 0.71.0 the shipped grounds are painted (scripts/hardpoint-paint):
// this shader only draws the old ones, into their own folder.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const VERSION = 1;
const GROUNDS = ["farm", "brass", "rattlers", "quiet", "overwatch"];
const SIZES = {
  wide: [2400, 1500],
  tall: [1200, 2400],
};

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const isDraft = args.includes("--draft");
const only = (args.find((a) => !a.startsWith("--")) ?? "")
  .split(",")
  .filter(Boolean);
const out =
  process.env.GROUND_OUT ??
  path.resolve(here, `../../public/hardpoint/grounds/${VERSION}`);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"],
});
const html = readFileSync(path.join(here, "ground.html"), "utf8");

for (const [g, name] of GROUNDS.entries()) {
  if (only.length && !only.includes(name)) continue;
  for (const [shape, [w, h]] of Object.entries(SIZES)) {
    const [W, H] = isDraft ? [w / 2, h / 2] : [w, h];
    const page = await browser.newPage();
    page.on("pageerror", (e) => console.log("page:", e.message.slice(0, 2000)));
    await page.setContent(html);
    await page.waitForFunction("window.ready");
    const started = Date.now();
    const data = await page.evaluate(
      ([g, W, H, s]) => window.renderGround(g, W, H, s),
      [g, W, H, isDraft ? 1 : 4]
    );
    const png = Buffer.from(data.split(",")[1], "base64");
    const file = path.join(out, `ground-${name}-${shape}.webp`);
    writeFileSync(
      file,
      await sharp(png).webp({ quality: 80, effort: 6 }).toBuffer()
    );
    await page.close();
    console.log(`${file} ${Date.now() - started}ms`);
  }
}
await browser.close();
