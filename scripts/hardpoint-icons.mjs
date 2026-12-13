/**
 * Renders the Hardpoint home-screen icons and tab icon: two cards on gunmetal
 * with three faint lanes. The front card is a walker mech firing its
 * shoulder cannon; the back card is face down with a target sight (a
 * cloaked enemy).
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

const OUT_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../public/hardpoint-icons"
);

/** The two cards, in a 120x120 box. */
const MOTIF = `
<defs>
  <linearGradient id="card" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#eef3f5"/><stop offset="1" stop-color="#c3ced4"/>
  </linearGradient>
  <linearGradient id="amber" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#ffd166"/><stop offset="0.5" stop-color="#f59e0b"/><stop offset="1" stop-color="#ffc145"/>
  </linearGradient>
  <radialGradient id="boom" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#fff6c2"/><stop offset="0.35" stop-color="#ffc23d"/><stop offset="0.75" stop-color="#ff5a1f"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/>
  </radialGradient>
  <pattern id="hazard" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="8" height="8" fill="#1a2028"/><rect width="4" height="8" fill="#f59e0b"/>
  </pattern>
</defs>
<!-- back card: face down, a target sight (the cloaked enemy) -->
<g transform="rotate(16 60 64)">
  <rect x="40" y="16" width="56" height="80" rx="8" fill="#1a232d" stroke="url(#amber)" stroke-width="3.5"/>
  <rect x="45" y="21" width="46" height="70" rx="4" fill="none" stroke="#f59e0b" stroke-width="1" opacity="0.5"/>
  <circle cx="78" cy="38" r="11" fill="none" stroke="#ffc145" stroke-width="2.5"/>
  <circle cx="78" cy="38" r="4.5" fill="none" stroke="#ffc145" stroke-width="2"/>
  <path d="M78 23 V31 M78 45 V53 M63 38 H71 M85 38 H93" stroke="#ffc145" stroke-width="2.5" stroke-linecap="round"/>
</g>
<!-- front card: a walker firing its shoulder cannon -->
<g transform="rotate(-10 56 66)">
  <rect x="22" y="26" width="58" height="82" rx="8" fill="url(#card)" stroke="url(#amber)" stroke-width="4"/>
  <rect x="28" y="32" width="46" height="70" rx="4" fill="none" stroke="#f59e0b" stroke-width="1.2" opacity="0.6"/>
  <rect x="28" y="94" width="46" height="8" fill="url(#hazard)"/>
  <!-- legs: reverse-jointed -->
  <g fill="none" stroke="#1a2028" stroke-linecap="round" stroke-linejoin="round">
    <path d="M42 72 L35 82 L41 92" stroke-width="5.5"/>
    <path d="M58 72 L64 82 L59 92" stroke-width="5.5"/>
  </g>
  <rect x="34" y="90.5" width="12" height="3.5" rx="1.5" fill="#1a2028"/>
  <rect x="54" y="90.5" width="12" height="3.5" rx="1.5" fill="#1a2028"/>
  <!-- torso -->
  <path d="M36 57 L62 57 L67 65 L61 75 L39 75 L33 65 Z" fill="#1a2028"/>
  <path d="M40 62 L52 62 L50 67 L41 67 Z" fill="#ffc145"/>
  <!-- missile pod and shoulder cannon -->
  <rect x="33" y="49" width="12" height="8" rx="1.5" fill="#1a2028"/>
  <circle cx="36.5" cy="53" r="1.4" fill="#f59e0b"/><circle cx="41" cy="53" r="1.4" fill="#f59e0b"/>
  <rect x="50" y="51" width="10" height="7" rx="1.5" fill="#1a2028"/>
  <rect x="56" y="51.5" width="22" height="4" rx="2" fill="#1a2028" transform="rotate(-12 56 53.5)"/>
  <!-- muzzle blast -->
  <circle cx="81" cy="47" r="15" fill="url(#boom)"/>
  <path d="M81 32 L84 43 L96 40 L87 47 L97 54 L85 51 L81 62 L77 51 L65 54 L75 47 L66 40 L78 43 Z" fill="#ffd34d"/>
  <circle cx="81" cy="47" r="4" fill="#fffbe6"/>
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
        <stop offset="0" stop-color="#2a3a48" />
        <stop offset="1" stop-color="#0b0f14" />
      </radialGradient>
    </defs>
    <rect width="${size}" height="${size}" rx="${size * 0.0}" fill="url(#bg)" />
    <g opacity="0.07" fill="#ffc145">${lanes}</g>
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
