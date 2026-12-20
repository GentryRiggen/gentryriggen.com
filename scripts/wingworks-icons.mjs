/**
 * Renders the Wingworks home-screen icons: a white plane silhouette on the
 * sky-blue tile, rasterised with sharp into public/wingworks-icons/.
 *
 * File names carry a version (gameIconPaths in lib/game-kit/metadata.ts): iOS
 * keeps an icon by URL, so a changed icon needs a new name AND the page's
 * `iconVersion` bumped.
 *
 * Usage: node scripts/wingworks-icons.mjs
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const OUT_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../public/wingworks-icons"
);

/** A plane seen from above, nose up, in a 120x120 box. */
const PLANE = `
  <g fill="#ffffff">
    <path d="M60 10 C65 10 67 20 67 32 L67 50 L108 72 L108 82 L67 70 L67 92 L82 102 L82 110 L60 105 L38 110 L38 102 L53 92 L53 70 L12 82 L12 72 L53 50 L53 32 C53 20 55 10 60 10 Z" />
  </g>
  <ellipse cx="60" cy="30" rx="4" ry="8" fill="#9fd6f2" />
`;

/** `scale` is how much of the tile the plane's 120 box fills. */
function tile(size, scale) {
  const inner = size * scale;
  const x = (size - inner) / 2;
  const y = (size - inner) / 2;
  return Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#7cc3ea" />
          <stop offset="1" stop-color="#9fd6f2" />
        </linearGradient>
      </defs>
      <rect width="${size}" height="${size}" fill="url(#bg)" />
      <svg x="${x}" y="${y}" width="${inner}" height="${inner}" viewBox="0 0 120 120">${PLANE}</svg>
    </svg>`);
}

const ICONS = [
  { file: "apple-touch-icon-v1.png", size: 180, scale: 0.8 },
  { file: "icon-192-v1.png", size: 192, scale: 0.8 },
  { file: "icon-512-v1.png", size: 512, scale: 0.8 },
  { file: "icon-512-maskable-v1.png", size: 512, scale: 0.62 },
];

await mkdir(OUT_DIR, { recursive: true });
for (const { file, size, scale } of ICONS) {
  await sharp(tile(size, scale), { density: 144 })
    .resize(size, size)
    .png()
    .toFile(path.join(OUT_DIR, file));
  console.log(`wrote ${file}`);
}
