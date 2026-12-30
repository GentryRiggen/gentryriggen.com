/**
 * Renders Dunno's home-screen icons: the blot of ink with a question mark for hair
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

/** The same two shapes as in components/quiz/Dunno.tsx and ink/Hair.tsx. */
const CURL =
  "M66 58 C52 55 49 34 61 17 C76 -5 110 -13 133 3 C155 19 154 50 135 66 C123 76 114 80 110 93 C107 100 98 100 95 92 C91 76 103 63 113 53 C122 43 121 29 110 24 C99 19 87 25 84 37 C81 49 77 60 66 58 Z";
const BLOT =
  "M98 108 C119 106 137 114 147 129 C152 126 160 125 162 130 C164 135 158 140 155 144 C160 155 160 168 156 179 C153 188 148 194 142 199 C148 202 152 207 148 212 C144 217 131 217 124 213 C109 218 92 218 77 213 C70 217 56 217 52 211 C49 206 53 201 58 198 C50 191 45 182 43 171 C40 138 64 111 98 108 Z";

/** Curious, in a 200x222 box, with thicker lines than on the page. */
const DUNNO = `
  <g fill="${INK}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="${CURL}"/><path d="${BLOT}"/></g>
  <g fill="none" stroke="#fff" stroke-linecap="round"><path d="M69 28C74 14 88 5 104 5" stroke-width="7"/><path d="M89 191C98 198 111 197 119 186" stroke-width="6.5"/><path d="M111 130C118 124 128 125 134 131" stroke-width="6" stroke-opacity=".72"/></g>
  <g fill="#fff"><ellipse cx="80" cy="159" rx="20" ry="23"/><ellipse cx="121" cy="157" rx="17.5" ry="20"/></g>
  <g fill="${INK}"><ellipse cx="86" cy="156" rx="10" ry="11"/><ellipse cx="126" cy="154" rx="9" ry="10"/></g>
  <g fill="#fff"><circle cx="89.5" cy="151" r="3.3"/><circle cx="129" cy="149.5" r="3"/></g>`;

/** `scale` is how much of the tile's height Dunno fills. */
function tile(size, scale) {
  const inner = size * scale;
  const at = (size - inner) / 2;
  return Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <rect width="${size}" height="${size}" fill="${SUN}"/>
      <svg x="${at}" y="${at}" width="${inner}" height="${inner}" viewBox="-18 -18 238 238">${DUNNO}</svg>
    </svg>`);
}

const ICONS = [
  { file: "apple-touch-icon-v2.png", size: 180, scale: 0.86 },
  { file: "icon-192-v2.png", size: 192, scale: 0.86 },
  { file: "icon-512-v2.png", size: 512, scale: 0.86 },
  { file: "icon-512-maskable-v2.png", size: 512, scale: 0.6 },
];

await mkdir(OUT_DIR, { recursive: true });
for (const { file, size, scale } of ICONS) {
  await sharp(tile(size, scale), { density: 144 })
    .resize(size, size)
    .png()
    .toFile(path.join(OUT_DIR, file));
  console.log(`wrote ${file}`);
}
