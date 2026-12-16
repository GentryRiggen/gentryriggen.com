/**
 * Renders the Hardpoint home-screen icons and tab icon (v4, 0.46.0): your
 * Walker's head and shoulders in Overwatch's plum and cyan, from the same
 * 3D models as the game's art (scripts/hardpoint-art). Needs a GPU.
 *
 * File names carry a version (gameIconPaths in lib/game-kit/metadata.ts): iOS
 * keeps an icon by URL, so a changed icon needs a new name AND the page's
 * `iconVersion` bumped.
 *
 * Usage: node scripts/hardpoint-icons.mjs
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { openStudio } from "./hardpoint-art/studio.mjs";

const VERSION = 4;
const OUT_DIR =
  process.env.HP_ICON_OUT ??
  path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../public/hardpoint-icons"
  );

/** The tab icon has 16 pixels to work with: a helmet and a lit visor. */
const TAB = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#040a2a"/>
  <path d="M8 6 L21 24 L19 31 Z M56 6 L43 24 L45 31 Z" fill="#12e2ff"/>
  <path d="M32 11 L46 18 L50 33 L41 54 L32 58 L23 54 L14 33 L18 18 Z" fill="#4a2468" stroke="#12e2ff" stroke-width="3" stroke-linejoin="round"/>
  <path d="M16.5 29 L32 35 L47.5 29 L46 38 L32 43 L18 38 Z" fill="#ffffff"/>
</svg>
`;

const studio = await openStudio();
const art = await studio.shoot("icon", { side: "overwatch" });
await studio.close();
await mkdir(OUT_DIR, { recursive: true });

const plain = (size) => sharp(art).resize(size, size);
const ICONS = {
  "apple-touch-icon": plain(180),
  "icon-192": plain(192),
  "icon-512": plain(512),
  // A maskable icon is cut to a circle: the art shrinks onto black.
  "icon-512-maskable": sharp(art)
    .resize(430, 430)
    .extend({ top: 41, bottom: 41, left: 41, right: 41, background: "#000" }),
};
for (const [name, image] of Object.entries(ICONS))
  await image.png().toFile(path.join(OUT_DIR, `${name}-v${VERSION}.png`));
await writeFile(path.join(OUT_DIR, `icon-v${VERSION}.svg`), TAB);
console.log(`wrote v${VERSION} to ${OUT_DIR}`);
