/**
 * Renders the games console's home-screen icons and its link preview into
 * public/games-icons/: a shelf with one game chosen, and every game's cover.
 * Run it again when a game joins or leaves, so the preview shows them all.
 *
 * iOS and link previews keep a picture by its URL: one that already shipped
 * and changes needs a new number (`iconVersion` and PREVIEW in
 * app/games/page.tsx, and public/games.webmanifest).
 *
 * Usage: node scripts/games-console-art.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public/games-icons");
const COVERS = path.join(ROOT, "public/game-covers/v1");

/** `inset`: how far in, for Android, which cuts a circle out of it. */
const icon = (
  inset
) => `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2130"/><stop offset="1" stop-color="#07090c"/></linearGradient>
    <linearGradient id="on" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd98a"/><stop offset="1" stop-color="#ff8a4a"/></linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="#ffb35c" stop-opacity=".55"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <g transform="translate(512 512) scale(${1 - inset}) translate(-512 -512)">
    <circle cx="512" cy="560" r="520" fill="url(#glow)"/>
    <rect x="-130" y="372" width="280" height="280" rx="64" fill="#2aa7a0"/>
    <rect x="874" y="372" width="280" height="280" rx="64" fill="#4c8fe6"/>
    <rect x="222" y="222" width="580" height="580" rx="140" fill="#fff"/>
    <rect x="256" y="256" width="512" height="512" rx="110" fill="url(#on)"/>
    <path d="M440 384.500c0-26 28-42 50-29l192 113c22 13 22 45 0 58L490 640c-22 13-50-3-50-29z" transform="translate(-22 14)" fill="#0b0d10"/>
  </g>
</svg>`;

fs.mkdirSync(OUT, { recursive: true });
const png = (svg, size, name) =>
  sharp(Buffer.from(svg)).resize(size, size).png().toFile(path.join(OUT, name));
await png(icon(0), 180, "apple-touch-icon-v1.png");
await png(icon(0), 192, "icon-192-v1.png");
await png(icon(0), 512, "icon-512-v1.png");
await png(icon(0.2), 512, "icon-512-maskable-v1.png");

/**
 * Four across. Where the last row runs out come games cut off at the top, not
 * the first two, which would be seen twice.
 */
const pictures = fs
  .readdirSync(COVERS)
  .filter((file) => file.endsWith(".webp"))
  .map(
    (file) =>
      `<img src="data:image/webp;base64,${fs.readFileSync(path.join(COVERS, file)).toString("base64")}">`
  );
const SHOWN = Math.ceil(pictures.length / 4) * 4;
const covers = Array.from(
  { length: SHOWN },
  (_, i) => pictures[(i < pictures.length ? i : i + 2) % pictures.length]
);
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>
  body{margin:0;width:1200px;height:630px;overflow:hidden;background:#07090c}
  div{position:absolute;left:-170px;top:-150px;width:1560px;display:grid;grid-template-columns:repeat(4,1fr);gap:22px;transform:rotate(-7deg) scale(1.04)}
  img{width:100%;aspect-ratio:8/5;object-fit:cover;border-radius:26px;display:block}
</style><div>${covers.join("")}</div>`);
await page.waitForTimeout(500);
await sharp(await page.screenshot())
  .jpeg({ quality: 84 })
  .toFile(path.join(OUT, "preview-v2.jpg"));
await browser.close();
