/**
 * Renders Dunno's home-screen icons: the question mark with a face on its dot
 * (components/quiz/Dunno.tsx), rasterised with sharp into public/dunno-icons/.
 *
 * File names carry a version (gameIconPaths in lib/game-kit/metadata.ts): iOS
 * keeps an icon by URL, so a changed icon needs a new name AND the page's
 * `iconVersion` bumped.
 *
 * Usage: node scripts/dunno-icons.mjs
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const OUT_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../public/dunno-icons"
);

const INK = "#14303a";
const SUN = "#ffc93c";

/** In a 200x222 box, like the one on the page. */
const DUNNO = `
  <path d="M66 43C66 6 136 4 136 44C136 68 101 66 100 90" fill="none" stroke="${INK}" stroke-width="23" stroke-linecap="round"/>
  <circle cx="100" cy="164" r="54" fill="${INK}"/>
  <g fill="#fff"><ellipse cx="80" cy="154" rx="16" ry="19"/><ellipse cx="120" cy="154" rx="16" ry="19"/></g>
  <g fill="${INK}"><circle cx="80" cy="150" r="7.5"/><circle cx="120" cy="150" r="7.5"/></g>
  <path d="M88 191q12 7 24 0" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`;

/** `scale` is how much of the tile's height Dunno fills. */
function tile(size, scale) {
  const inner = size * scale;
  const at = (size - inner) / 2;
  return Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <rect width="${size}" height="${size}" fill="${SUN}"/>
      <svg x="${at}" y="${at}" width="${inner}" height="${inner}" viewBox="-10 5 220 220">${DUNNO}</svg>
    </svg>`);
}

const ICONS = [
  { file: "apple-touch-icon-v1.png", size: 180, scale: 0.82 },
  { file: "icon-192-v1.png", size: 192, scale: 0.82 },
  { file: "icon-512-v1.png", size: 512, scale: 0.82 },
  { file: "icon-512-maskable-v1.png", size: 512, scale: 0.6 },
];

await mkdir(OUT_DIR, { recursive: true });
for (const { file, size, scale } of ICONS) {
  await sharp(tile(size, scale), { density: 144 })
    .resize(size, size)
    .png()
    .toFile(path.join(OUT_DIR, file));
  console.log(`wrote ${file}`);
}
