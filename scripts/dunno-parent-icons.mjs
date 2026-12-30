/**
 * Renders the icons of Dunno's page for grown-ups: the children's question
 * mark (scripts/dunno-icons.mjs) with its colours the other way round, and
 * reading glasses on, so the two are never mixed up on a home screen.
 *
 * The small ones, for a browser's tab, have a bigger face and thicker lines:
 * the whole drawing is mud at 16 pixels.
 *
 * iOS keeps an icon by URL, so a changed icon needs a new version in its name
 * AND `iconVersion` raised in app/dunno/parent/page.tsx.
 *
 * Usage: node scripts/dunno-parent-icons.mjs
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const OUT_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../public/dunno-parent-icons"
);

const INK = "#14303a";
const SUN = "#ffc93c";

/** In a box 220 high, centred on x 100. */
const WHOLE = `
  <path d="M64 46C64 4 138 2 138 47C138 72 101 68 100 92" fill="none" stroke="${SUN}" stroke-width="25" stroke-linecap="round"/>
  <circle cx="100" cy="166" r="54" fill="${SUN}"/>
  <path d="M50 152L60 154M150 152L140 154M94 153q6 -6 12 0" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
  <g fill="#fff" stroke="${INK}" stroke-width="7"><circle cx="76" cy="158" r="19"/><circle cx="124" cy="158" r="19"/></g>
  <g fill="${INK}"><circle cx="78" cy="154" r="7.5"/><circle cx="122" cy="154" r="7.5"/></g>
  <path d="M86 195q14 9 28 0" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;

/** The same, for 32 pixels and fewer. */
const SMALL = `
  <path d="M60 48C60 0 140 0 140 47C140 74 102 68 100 84" fill="none" stroke="${SUN}" stroke-width="32" stroke-linecap="round"/>
  <circle cx="100" cy="164" r="58" fill="${SUN}"/>
  <g fill="#fff" stroke="${INK}" stroke-width="13"><circle cx="75" cy="161" r="20"/><circle cx="125" cy="161" r="20"/></g>`;

/** `scale` is how much of the tile's height the drawing fills. */
function tile({ size, scale, corner = 0, drawing = WHOLE }) {
  const inner = size * scale;
  const at = (size - inner) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" rx="${size * corner}" fill="${INK}"/><svg x="${at}" y="${at}" width="${inner}" height="${inner}" viewBox="-15 -1 230 230" overflow="visible">${drawing}</svg></svg>`;
}

const TAB = { scale: 0.9, corner: 0.22, drawing: SMALL };
const ICONS = [
  { file: "apple-touch-icon-v1.png", size: 180, scale: 0.86 },
  { file: "icon-192-v1.png", size: 192, scale: 0.86 },
  { file: "icon-512-v1.png", size: 512, scale: 0.86 },
  { file: "icon-512-maskable-v1.png", size: 512, scale: 0.64 },
  { file: "favicon-32-v1.png", size: 32, ...TAB },
  { file: "favicon-48-v1.png", size: 48, ...TAB },
];

await mkdir(OUT_DIR, { recursive: true });
for (const { file, ...look } of ICONS) {
  // Drawn big and brought down, so the small ones have clean edges.
  await sharp(Buffer.from(tile({ ...look, size: 1024 })))
    .resize(look.size, look.size)
    .png()
    .toFile(path.join(OUT_DIR, file));
  console.log(`wrote ${file}`);
}
await writeFile(
  path.join(OUT_DIR, "favicon-v1.svg"),
  tile({ ...TAB, size: 64 }).replace(/\n\s*/g, "") + "\n"
);
console.log("wrote favicon-v1.svg");
