/**
 * Renders the Broadside home-screen icons and tab icon: two cards on a navy
 * sea with three faint lanes. The front card is a warship firing; the back
 * card is face down with a target sight (the hidden fleet).
 *
 * File names carry a version (gameIconPaths in lib/game-kit/metadata.ts): iOS
 * keeps an icon by URL, so a changed icon needs a new name AND the page's
 * `iconVersion` bumped.
 *
 * Usage: node scripts/broadside-icons.mjs
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const OUT_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../public/broadside-icons"
);

/** The two cards, in a 120x120 box. */
const MOTIF = `
<defs>
  <linearGradient id="card" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fbf1d6"/><stop offset="1" stop-color="#e8d3a2"/>
  </linearGradient>
  <linearGradient id="brass" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#f6d77a"/><stop offset="0.5" stop-color="#c8922f"/><stop offset="1" stop-color="#f0c35a"/>
  </linearGradient>
  <radialGradient id="boom" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#fff6c2"/><stop offset="0.35" stop-color="#ffc23d"/><stop offset="0.75" stop-color="#ff5a1f"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/>
  </radialGradient>
</defs>
<!-- back card: face down, a target sight (the hidden fleet) -->
<g transform="rotate(16 60 64)">
  <rect x="40" y="16" width="56" height="80" rx="8" fill="#12304d" stroke="url(#brass)" stroke-width="3.5"/>
  <rect x="45" y="21" width="46" height="70" rx="4" fill="none" stroke="#c8922f" stroke-width="1" opacity="0.6"/>
  <circle cx="78" cy="38" r="11" fill="none" stroke="#e8b84a" stroke-width="2.5"/>
  <circle cx="78" cy="38" r="4.5" fill="none" stroke="#e8b84a" stroke-width="2"/>
  <path d="M78 23 V31 M78 45 V53 M63 38 H71 M85 38 H93" stroke="#e8b84a" stroke-width="2.5" stroke-linecap="round"/>
</g>
<!-- front card -->
<g transform="rotate(-10 56 66)">
  <rect x="22" y="26" width="58" height="82" rx="8" fill="url(#card)" stroke="url(#brass)" stroke-width="4"/>
  <rect x="28" y="32" width="46" height="70" rx="4" fill="none" stroke="#c8922f" stroke-width="1.2" opacity="0.7"/>
  <path d="M28 84 q5.75 -4 11.5 0 t11.5 0 t11.5 0 t11.5 0 V102 H28 Z" fill="#1d4b78"/>
  <path d="M28 91 q5.75 -3 11.5 0 t11.5 0 t11.5 0 t11.5 0" fill="none" stroke="#5fa0d6" stroke-width="1.4"/>
  <!-- warship in profile: raked bow right, two turrets, mast -->
  <path d="M29 78 L76 78 L71 86 L32 86 Z" fill="#1c2733"/>
  <path d="M41 78 L43 72 L58 72 L60 78 Z" fill="#1c2733"/>
  <rect x="47" y="64" width="7" height="8" fill="#1c2733"/>
  <path d="M50.5 64 V55" stroke="#1c2733" stroke-width="1.6"/>
  <rect x="36" y="74.5" width="5" height="3.5" rx="1" fill="#1c2733"/>
  <rect x="62" y="74.5" width="6" height="3.5" rx="1" fill="#1c2733"/>
  <rect x="65" y="74" width="12" height="2" rx="1" fill="#1c2733" transform="rotate(-16 65 75)"/>
  <!-- muzzle blast -->
  <circle cx="80" cy="70" r="15" fill="url(#boom)"/>
  <path d="M80 55 L83 66 L95 63 L86 70 L96 77 L84 74 L80 85 L76 74 L64 77 L74 70 L65 63 L77 66 Z" fill="#ffd34d"/>
  <circle cx="80" cy="70" r="4" fill="#fffbe6"/>
</g>
`;

/** `scale` is how much of the tile the motif's 120 box fills. */
function tile(size, scale) {
  const inner = size * scale;
  const x = (size - inner) / 2;
  const y = (size - inner) / 2;
  const lanes = [0.2, 0.44, 0.68]
    .map(
      (f) =>
        `<rect x="${size * f}" y="0" width="${size * 0.12}" height="${size}" rx="${size * 0.02}"/>`
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <defs>
      <radialGradient id="bg" cx="0.5" cy="0.4" r="0.8">
        <stop offset="0" stop-color="#1f4a73" />
        <stop offset="1" stop-color="#0a1726" />
      </radialGradient>
    </defs>
    <rect width="${size}" height="${size}" rx="${size * 0.0}" fill="url(#bg)" />
    <g opacity="0.12" fill="#9cc7ef">${lanes}</g>
    <svg x="${x}" y="${y}" width="${inner}" height="${inner}" viewBox="0 0 120 120">${MOTIF}</svg>
  </svg>`;
}

const ICONS = [
  { file: "apple-touch-icon-v1.png", size: 180, scale: 1.0 },
  { file: "icon-192-v1.png", size: 192, scale: 1.0 },
  { file: "icon-512-v1.png", size: 512, scale: 1.0 },
  { file: "icon-512-maskable-v1.png", size: 512, scale: 0.8 },
];

await mkdir(OUT_DIR, { recursive: true });
for (const { file, size, scale } of ICONS) {
  await sharp(Buffer.from(tile(size, scale)), { density: 144 })
    .resize(size, size)
    .png()
    .toFile(path.join(OUT_DIR, file));
  console.log(`wrote ${file}`);
}
// The browser tab icon: the same art as an SVG, rounded.
await writeFile(
  path.join(OUT_DIR, "icon-v1.svg"),
  tile(120, 1.0).replace('rx="0"', 'rx="26"')
);
console.log("wrote icon-v1.svg");
