/**
 * Renders the icons of Dunno's page for grown-ups: the children's Dunno
 * (scripts/dunno-icons.mjs) with the colours the other way round, and reading
 * glasses on, so the two are never mixed up on a home screen.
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

/** The same two shapes as in scripts/dunno-icons.mjs, in a 200x222 box. */
const CURL =
  "M66 58 C52 55 49 34 61 17 C76 -5 110 -13 133 3 C155 19 154 50 135 66 C123 76 114 80 110 93 C107 100 98 100 95 92 C91 76 103 63 113 53 C122 43 121 29 110 24 C99 19 87 25 84 37 C81 49 77 60 66 58 Z";
const BLOT =
  "M98 108 C119 106 137 114 147 129 C152 126 160 125 162 130 C164 135 158 140 155 144 C160 155 160 168 156 179 C153 188 148 194 142 199 C148 202 152 207 148 212 C144 217 131 217 124 213 C109 218 92 218 77 213 C70 217 56 217 52 211 C49 206 53 201 58 198 C50 191 45 182 43 171 C40 138 64 111 98 108 Z";
const shapes = (line) =>
  `<g fill="${SUN}" stroke="${SUN}" stroke-width="${line}" stroke-linejoin="round"><path d="${CURL}"/><path d="${BLOT}"/></g>`;

const WHOLE = `
  ${shapes(5)}
  <path d="M69 28C74 14 88 5 104 5" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
  <g fill="#fff" stroke="${INK}" stroke-width="7.5"><ellipse cx="77" cy="158" rx="22" ry="23"/><ellipse cx="124" cy="156" rx="20" ry="21"/></g>
  <g fill="none" stroke="${INK}" stroke-linecap="round"><path d="M99 154Q102 150 105 153" stroke-width="7"/><path d="M55 152L45 148M144 151L153 146" stroke-width="7"/><path d="M89 194C98 201 111 200 119 189" stroke-width="7"/></g>
  <g fill="${INK}"><ellipse cx="83" cy="155" rx="9.5" ry="10.5"/><ellipse cx="129" cy="153" rx="8.8" ry="9.8"/></g>
  <g fill="#fff"><circle cx="86.5" cy="150.5" r="3.2"/><circle cx="132" cy="149" r="3"/></g>`;

/** The same, for 32 pixels and fewer. */
const SMALL = `
  ${shapes(13)}
  <g fill="#fff" stroke="${INK}" stroke-width="13"><ellipse cx="75" cy="160" rx="21" ry="22"/><ellipse cx="126" cy="159" rx="20" ry="21"/></g>`;

/** `scale` is how much of the tile's height the drawing fills. */
function tile({ size, scale, corner = 0, drawing = WHOLE }) {
  const inner = size * scale;
  const at = (size - inner) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" rx="${size * corner}" fill="${INK}"/><svg x="${at}" y="${at}" width="${inner}" height="${inner}" viewBox="-18 -18 238 238" overflow="visible">${drawing}</svg></svg>`;
}

const TAB = { scale: 0.9, corner: 0.22, drawing: SMALL };
const ICONS = [
  { file: "apple-touch-icon-v2.png", size: 180, scale: 0.86 },
  { file: "icon-192-v2.png", size: 192, scale: 0.86 },
  { file: "icon-512-v2.png", size: 512, scale: 0.86 },
  { file: "icon-512-maskable-v2.png", size: 512, scale: 0.64 },
  { file: "favicon-32-v2.png", size: 32, ...TAB },
  { file: "favicon-48-v2.png", size: 48, ...TAB },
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
  path.join(OUT_DIR, "favicon-v2.svg"),
  tile({ ...TAB, size: 64 }).replace(/\n\s*/g, "") + "\n"
);
console.log("wrote favicon-v2.svg");
