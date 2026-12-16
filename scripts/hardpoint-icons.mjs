/**
 * Renders the Hardpoint home-screen icons and tab icon (v5, 0.51.1): your
 * Walker's face in Overwatch's plum and cyan with paint thrown over it, from
 * the same 3D models as the game's art (scripts/hardpoint-art). Needs a GPU.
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

const VERSION = 5;
const OUT_DIR =
  process.env.HP_ICON_OUT ??
  path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../public/hardpoint-icons"
  );

/**
 * The tab icon has 16 pixels to work with, so it is drawn: the same helmet
 * in four flat planes, paint bursting behind it and thrown on its cheek, and
 * the visor as the brightest thing there is.
 */
const TAB = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <clipPath id="c"><rect width="64" height="64" rx="13"/></clipPath>
  <g clip-path="url(#c)">
    <path fill="#070a2e" d="M0 0h64v64H0z"/>
    <path fill="#12e2ff" d="M15 49C4 45 2 35 6 28 3 26 1 23 1 21l7 2L2 9l12 10-1-13c0-4 5-4 5 0l2 8L24 0h7l1 12L42 2l-4 11 8-5c3-2 5 1 3 3l-5 7 14-3-9 8c8 7 9 19 1 26z"/>
    <g fill="#12e2ff"><circle cx="54" cy="7" r="2.600"/><circle cx="60" cy="20" r="1.600"/><circle cx="8" cy="4" r="1.800"/><circle cx="4" cy="52" r="1.800"/></g>
    <path fill="#7d46b0" d="M33 11 15 20l-3 18 9 18 12 6 12-6 9-19-4-18z"/>
    <path fill="#54298a" d="M33 11l17 8 4 18-9 19-12 6z"/>
    <path fill="#1b0e33" d="M14 25l19 5 20-5 1 12-21 8-20-8z"/>
    <path fill="#fff" d="M14.500 28 33 34.500 52.500 28 51.500 37 33 43.500 15.500 37z"/>
    <path fill="#12e2ff" d="M13 43l6 1 3-3 1 5 7-1-5 5 4 5-6-1-1 6-4-6z"/>
  </g>
</svg>
`;

const studio = await openStudio();
const art = await studio.shoot("icon", { side: "overwatch" });
const wide = await studio.shoot("icon", { side: "overwatch", tall: 5.3 });
await studio.close();
await mkdir(OUT_DIR, { recursive: true });

const plain = (size) => sharp(art).resize(size, size);
const ICONS = {
  "apple-touch-icon": plain(180),
  "icon-192": plain(192),
  "icon-512": plain(512),
  // A maskable icon is cut to a circle: the same face from further back.
  "icon-512-maskable": sharp(wide).resize(512, 512),
};
for (const [name, image] of Object.entries(ICONS))
  await image.png().toFile(path.join(OUT_DIR, `${name}-v${VERSION}.png`));
await writeFile(path.join(OUT_DIR, `icon-v${VERSION}.svg`), TAB);
console.log(`wrote v${VERSION} to ${OUT_DIR}`);
