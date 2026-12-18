// Cuts Hardpoint's home-screen and tab icons (v6, 0.74.0) from the painted
// `icon` master (paint.mjs; paint it first with `node
// scripts/hardpoint-paint/paint.mjs icon`):
//   node scripts/hardpoint-paint/icons.mjs
// File names carry a version (gameIconPaths in lib/game-kit/metadata.ts):
// iOS keeps an icon by URL, so a changed icon needs a new name AND
// HARDPOINT_ICON_VERSION bumped.
import { mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const VERSION = 6;
/** Behind the maskable icon's safe zone: the painting's own dark. */
const BACKDROP = "#0a0c18";
const here = path.dirname(fileURLToPath(import.meta.url));
const MASTERS =
  process.env.PAINT_MASTERS ?? path.join(os.homedir(), ".hardpoint-paint");
const OUT = path.resolve(here, "../../public/hardpoint-icons");
const from = path.join(MASTERS, "icon.png");
mkdirSync(OUT, { recursive: true });

const square = (size) => sharp(from).resize(size, size, { fit: "cover" });
for (const [file, size] of [
  ["apple-touch-icon", 180],
  ["icon-192", 192],
  ["icon-512", 512],
])
  await square(size)
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT, `${file}-v${VERSION}.png`));

// Maskable: the head inside the middle 80%, the rest the painting's dark.
const inner = await square(410).png().toBuffer();
await sharp({
  create: { width: 512, height: 512, channels: 3, background: BACKDROP },
})
  .composite([{ input: inner, gravity: "centre" }])
  .png({ compressionLevel: 9 })
  .toFile(path.join(OUT, `icon-512-maskable-v${VERSION}.png`));

// The tab icon: the painting itself, small, inside an SVG.
const tab = await square(64).png({ compressionLevel: 9 }).toBuffer();
writeFileSync(
  path.join(OUT, `icon-v${VERSION}.svg`),
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 64 64"><image width="64" height="64" href="data:image/png;base64,${tab.toString("base64")}" xlink:href="data:image/png;base64,${tab.toString("base64")}"/></svg>\n`
);
console.log(`icons v${VERSION} written`);
