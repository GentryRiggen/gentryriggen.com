/**
 * Renders the home-screen icons of Dunno and of its page for grown-ups: the
 * question mark of components/quiz/Dunno.tsx. The children's is white on blue,
 * and the grown-ups' blue on white, so the two are never mixed up.
 *
 * File names carry a version: iOS keeps an icon by URL, so a changed icon needs
 * a new VERSION here, in both manifests (public/dunno*.webmanifest) and in both
 * pages (`iconVersion` in app/dunno/page.tsx and app/dunno/parent/page.tsx).
 *
 * Usage: node scripts/dunno-icons.mjs
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const PUBLIC = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../public"
);
const VERSION = 3;

const KIDS = { top: "#3f82f2", bottom: "#1655cc", mark: "#ffffff" };
const GROWN_UPS = { top: "#ffffff", bottom: "#e9eff9", mark: "#1b63de" };

/** The mark's own box: 122 is its middle, as in Dunno.tsx. */
const mark = (color, thick) =>
  `<path d="M71 101 A29.5 29.5 0 1 1 113 127.5 C104 132 100 137 100 146" fill="none" stroke="${color}" stroke-width="${thick}" stroke-linecap="round" stroke-linejoin="round"/><circle cx="100" cy="${151 + thick * 1.12}" r="${thick * 0.62}" fill="${color}"/>`;

/** `scale` is how much of the tile's height the mark fills. */
function tile(look, { scale = 0.62, corner = 0, thick = 17 }) {
  const box = 122 / scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${look.top}"/><stop offset="1" stop-color="${look.bottom}"/></linearGradient></defs><rect width="100" height="100" rx="${corner}" fill="url(#g)"/><svg width="100" height="100" viewBox="${100 - box / 2} ${123 - box / 2} ${box} ${box}">${mark(look.mark, thick)}</svg></svg>`;
}

const HOME = [
  { file: "apple-touch-icon", size: 180 },
  { file: "icon-192", size: 192 },
  { file: "icon-512", size: 512 },
  { file: "icon-512-maskable", size: 512, scale: 0.5 },
];
/** For a browser's tab: bigger and thicker, or it is mud at 16 pixels. */
const TAB = { scale: 0.8, corner: 22, thick: 22 };
const TABS = [
  { file: "favicon-32", size: 32, ...TAB },
  { file: "favicon-48", size: 48, ...TAB },
];

async function render(folder, look, icons) {
  const out = path.join(PUBLIC, folder);
  await mkdir(out, { recursive: true });
  for (const { file, size, ...how } of icons) {
    const name = `${file}-v${VERSION}.png`;
    // Drawn big and brought down, so the small ones have clean edges.
    await sharp(Buffer.from(tile(look, how)))
      .resize(size, size)
      .png()
      .toFile(path.join(out, name));
    console.log(`wrote ${folder}/${name}`);
  }
}

await render("dunno-icons", KIDS, HOME);
await render("dunno-parent-icons", GROWN_UPS, [...HOME, ...TABS]);
await writeFile(
  path.join(PUBLIC, "dunno-parent-icons", `favicon-v${VERSION}.svg`),
  `${tile(GROWN_UPS, TAB)}\n`
);
