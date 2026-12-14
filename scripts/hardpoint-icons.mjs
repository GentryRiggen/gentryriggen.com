/**
 * Renders the Hardpoint home-screen icons and tab icon (v2, 0.19.1): a heavy
 * Command Walker front-on in gunmetal, visor lit amber, in a hex plate over
 * three faint lanes, on near-black. The title screen shows the 512 icon.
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

const OUT_DIR =
  process.env.HP_ICON_OUT ??
  path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../public/hardpoint-icons"
  );

/**
 * The mark, in a 120x120 box: a heavy Command Walker front-on in gunmetal,
 * its visor lit amber, a missile pod on one shoulder and an artillery
 * barrel raised on the other, standing in a hex plate with the three lanes
 * behind it. The four faction colours sit as small plates on the hex.
 */
const MOTIF = `
<defs>
  <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#ffd27a"/><stop offset="0.45" stop-color="#d97706"/><stop offset="1" stop-color="#7c4204"/>
  </linearGradient>
  <linearGradient id="plate" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#18212b"/><stop offset="1" stop-color="#0a0e13"/>
  </linearGradient>
  <linearGradient id="hi" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#5d6b7a"/><stop offset="1" stop-color="#3a4552"/>
  </linearGradient>
  <linearGradient id="mid" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#3b4653"/><stop offset="1" stop-color="#232b35"/>
  </linearGradient>
  <linearGradient id="lo" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#242c36"/><stop offset="1" stop-color="#11161c"/>
  </linearGradient>
  <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffc145" stop-opacity="0.9"/><stop offset="1" stop-color="#ffc145" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="ground" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#d97706" stop-opacity="0.45"/><stop offset="1" stop-color="#d97706" stop-opacity="0"/>
  </radialGradient>
  <pattern id="hazard" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="5" height="5" fill="#11161c"/><rect width="2.5" height="5" fill="#f59e0b"/>
  </pattern>
  <clipPath id="hexclip"><path d="M60 8 L104 33 V87 L60 112 L16 87 V33 Z"/></clipPath>
</defs>
<!-- hex plate, lanes inside it -->
<path d="M60 8 L104 33 V87 L60 112 L16 87 V33 Z" fill="url(#plate)"/>
<g clip-path="url(#hexclip)" fill="#7dd3fc" opacity="0.06">
  <rect x="25" y="0" width="17" height="120"/><rect x="51.5" y="0" width="17" height="120"/><rect x="78" y="0" width="17" height="120"/>
</g>
<ellipse cx="60" cy="107" rx="32" ry="6" fill="url(#ground)"/>
<path d="M60 8 L104 33 V87 L60 112 L16 87 V33 Z" fill="none" stroke="url(#rim)" stroke-width="3" stroke-linejoin="round"/>
<path d="M60 13 L99.5 35.5 V84.5 L60 107 L20.5 84.5 V35.5 Z" fill="none" stroke="#d97706" stroke-opacity="0.35" stroke-width="0.8"/>
<!-- the four factions: small plates on the hex's upper edges -->
<g stroke="#0a0e13" stroke-width="0.8">
  <rect x="28.5" y="21" width="7" height="3" rx="0.6" transform="rotate(-29.6 32 22.5)" fill="#c9a24a"/>
  <rect x="38.5" y="15.3" width="7" height="3" rx="0.6" transform="rotate(-29.6 42 16.8)" fill="#ea580c"/>
  <rect x="74.5" y="15.3" width="7" height="3" rx="0.6" transform="rotate(29.6 78 16.8)" fill="#2dd4bf"/>
  <rect x="84.5" y="21" width="7" height="3" rx="0.6" transform="rotate(29.6 88 22.5)" fill="#60a5fa"/>
</g>

<g transform="translate(60 59) scale(0.84) translate(-60 -58)">
<!-- artillery barrel, raised over the right shoulder -->
<g transform="rotate(32 88 44)">
  <rect x="85" y="6" width="6" height="40" rx="1" fill="url(#mid)" stroke="#0a0e13" stroke-width="1"/>
  <rect x="86" y="6" width="1.4" height="38" fill="#6b7a8a" opacity="0.6"/>
  <rect x="83.5" y="4" width="9" height="7" rx="1" fill="url(#hi)" stroke="#0a0e13" stroke-width="1"/>
  <rect x="83.5" y="7" width="9" height="1.2" fill="#0a0e13"/>
  <rect x="84" y="24" width="8" height="3" fill="#11161c"/>
</g>
<!-- missile pod on the left shoulder -->
<path d="M22 34 L40 32 L42 46 L24 48 Z" fill="url(#mid)" stroke="#0a0e13" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M22 34 L40 32 L40.5 35 L22.5 37 Z" fill="#6b7a8a" opacity="0.7"/>
<g fill="#0a0e13">
  <circle cx="27" cy="40" r="2"/><circle cx="32" cy="39.5" r="2"/><circle cx="37" cy="39" r="2"/>
  <circle cx="27.5" cy="44.5" r="2"/><circle cx="32.5" cy="44" r="2"/><circle cx="37.5" cy="43.5" r="2"/>
</g>
<g fill="#ffc145" opacity="0.85">
  <circle cx="27" cy="40" r="0.7"/><circle cx="32" cy="39.5" r="0.7"/><circle cx="37" cy="39" r="0.7"/>
</g>
<!-- right shoulder mount -->
<path d="M80 40 L96 42 L95 52 L80 51 Z" fill="url(#mid)" stroke="#0a0e13" stroke-width="1.2" stroke-linejoin="round"/>

<!-- legs: long, armoured knees, wide feet -->
<g stroke="#0a0e13" stroke-width="1.2" stroke-linejoin="round">
  <path d="M45 82 L55 82 L53 98 L43 98 Z" fill="url(#lo)"/>
  <path d="M65 82 L75 82 L77 98 L67 98 Z" fill="url(#lo)"/>
  <path d="M41 103 L52 103 L51 111 L43 111 Z" fill="url(#lo)"/>
  <path d="M68 103 L79 103 L77 111 L69 111 Z" fill="url(#lo)"/>
  <path d="M39 94 L53 94 L54 101 L46.5 104.5 L38 101 Z" fill="url(#hi)"/>
  <path d="M67 94 L81 94 L82 101 L73.5 104.5 L66 101 Z" fill="url(#hi)"/>
  <path d="M33 110 L56 110 L58 115.5 L31 115.5 Z" fill="url(#mid)"/>
  <path d="M64 110 L87 110 L89 115.5 L62 115.5 Z" fill="url(#mid)"/>
</g>
<!-- hips -->
<path d="M44 78 L76 78 L74 86 L46 86 Z" fill="url(#lo)" stroke="#0a0e13" stroke-width="1.2" stroke-linejoin="round"/>
<rect x="56" y="80" width="8" height="4" rx="0.8" fill="#0a0e13"/>

<!-- arms: heavy gun arms hanging at the sides -->
<g stroke="#0a0e13" stroke-width="1.2" stroke-linejoin="round">
  <path d="M23 64 L34 64 L35 86 L24 86 Z" fill="url(#lo)"/>
  <path d="M86 64 L97 64 L96 86 L85 86 Z" fill="url(#lo)"/>
  <path d="M21 82 L35 82 L35 92 L21 92 Z" fill="url(#mid)"/>
  <path d="M85 82 L99 82 L99 92 L85 92 Z" fill="url(#mid)"/>
</g>
<g fill="#0a0e13">
  <rect x="23.5" y="92" width="3.5" height="6" rx="0.6"/><rect x="29" y="92" width="3.5" height="6" rx="0.6"/>
  <rect x="87.5" y="92" width="3.5" height="6" rx="0.6"/><rect x="93" y="92" width="3.5" height="6" rx="0.6"/>
</g>

<!-- torso -->
<path d="M38 50 L82 50 L89 60 L81 80 L39 80 L31 60 Z" fill="url(#mid)" stroke="#0a0e13" stroke-width="1.4" stroke-linejoin="round"/>
<path d="M40 53 L58 53 L58 68 L45 72 L36 61 Z" fill="url(#hi)" stroke="#0a0e13" stroke-width="0.9" stroke-linejoin="round"/>
<path d="M80 53 L62 53 L62 68 L75 72 L84 61 Z" fill="url(#hi)" stroke="#0a0e13" stroke-width="0.9" stroke-linejoin="round"/>
<path d="M40 53 L58 53 L58 55 L41.5 55 Z" fill="#8a99a8" opacity="0.7"/>
<path d="M62 53 L80 53 L78.5 55 L62 55 Z" fill="#8a99a8" opacity="0.7"/>
<g fill="#0a0e13">
  <rect x="55" y="71" width="10" height="1.4"/><rect x="55" y="74" width="10" height="1.4"/><rect x="55" y="77" width="10" height="1.4"/>
</g>
<circle cx="60" cy="62" r="2.6" fill="#11161c" stroke="#0a0e13" stroke-width="0.8"/>
<circle cx="60" cy="62" r="1.3" fill="#ef4444"/>

<!-- pauldrons -->
<g stroke="#0a0e13" stroke-width="1.4" stroke-linejoin="round">
  <path d="M18 52 L38 47 L43 56 L38 68 L21 69 L15 60 Z" fill="url(#hi)"/>
  <path d="M102 52 L82 47 L77 56 L82 68 L99 69 L105 60 Z" fill="url(#hi)"/>
</g>
<path d="M16.5 60 L21.5 68 L38 67 L39.5 64 L19 64.5 Z" fill="url(#hazard)" opacity="0.95"/>
<path d="M18 52 L38 47 L39.5 50 L19.5 54.5 Z" fill="#8a99a8" opacity="0.65"/>
<path d="M102 52 L82 47 L80.5 50 L100.5 54.5 Z" fill="#8a99a8" opacity="0.65"/>
<g fill="#0a0e13"><circle cx="90" cy="62" r="1"/><circle cx="96" cy="62" r="1"/><circle cx="24" cy="58" r="1"/><circle cx="30" cy="57" r="1"/></g>

<!-- head: a low, armoured cowl sunk between the shoulders, a lit slit -->
<path d="M50 37 L70 37 L74 44 L71.5 53 L48.5 53 L46 44 Z" fill="url(#mid)" stroke="#0a0e13" stroke-width="1.4" stroke-linejoin="round"/>
<path d="M50 37 L70 37 L72 40.5 L48 40.5 Z" fill="#6b7a8a"/>
<path d="M60 37 V40.5" stroke="#0a0e13" stroke-width="0.8"/>
<ellipse cx="60" cy="46" rx="15" ry="5" fill="url(#glow)" opacity="0.6"/>
<path d="M48.5 42.6 L60 45.6 L71.5 42.6 L70 48.4 L50 48.4 Z" fill="#0a0e13"/>
<path d="M50.6 44 L60 46.6 L69.4 44 L68.6 47.2 L51.4 47.2 Z" fill="#ffc145"/>
<path d="M51.2 45.6 L68.8 45.6 L68.6 46.4 L51.4 46.4 Z" fill="#fff4d0" opacity="0.85"/>
<rect x="56.5" y="49.5" width="7" height="1.2" fill="#0a0e13"/>
<!-- rim light from the amber side -->
<g fill="none" stroke="#ffc145" stroke-opacity="0.55" stroke-width="1" stroke-linecap="round">
  <path d="M102.5 53 L105 60 L99.5 68.5"/>
  <path d="M73.3 39 L76 44.5"/>
</g>
</g>
`;

/** `scale` is how much of the tile the motif's 120 box fills. */
function tile(size, scale) {
  const inner = size * scale;
  const x = (size - inner) / 2;
  const y = (size - inner) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <defs>
      <radialGradient id="bg" cx="0.5" cy="0.45" r="0.75">
        <stop offset="0" stop-color="#1f2a35" />
        <stop offset="0.6" stop-color="#0d1218" />
        <stop offset="1" stop-color="#05070a" />
      </radialGradient>
      <radialGradient id="halo" cx="0.5" cy="0.42" r="0.5">
        <stop offset="0" stop-color="#d97706" stop-opacity="0.22" />
        <stop offset="1" stop-color="#d97706" stop-opacity="0" />
      </radialGradient>
    </defs>
    <rect width="${size}" height="${size}" rx="0" fill="url(#bg)" />
    <rect width="${size}" height="${size}" fill="url(#halo)" />
    <svg x="${x}" y="${y}" width="${inner}" height="${inner}" viewBox="0 0 120 120">${MOTIF}</svg>
  </svg>`;
}

const ICONS = [
  { file: "apple-touch-icon-v2.png", size: 180, scale: 1.0 },
  { file: "icon-192-v2.png", size: 192, scale: 1.0 },
  { file: "icon-512-v2.png", size: 512, scale: 1.0 },
  { file: "icon-512-maskable-v2.png", size: 512, scale: 0.8 },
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
  path.join(OUT_DIR, "icon-v2.svg"),
  tile(120, 1.0).replace('rx="0"', 'rx="26"')
);
console.log("wrote icon-v2.svg");
