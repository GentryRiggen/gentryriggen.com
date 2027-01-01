/**
 * The music as files to listen to, played by the game's own band:
 *
 *   node scripts/tattletale-music/listen.mjs <folder>
 *
 * Needs Google Chrome and macOS's afconvert. No dev server.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { open, wav } from "./browser.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const out = process.argv[2];
if (!out) throw new Error("Where to? node listen.mjs <folder>");
mkdirSync(out, { recursive: true });

/** From one number to another, a little every quarter of a second. */
const slide = (key, from, to, a, b) =>
  Array.from({ length: Math.round((to - from) * 4) }, (_, i) => ({
    at: from + i / 4,
    [key]: a + ((b - a) * i) / ((to - from) * 4),
  }));

const SCENES = {
  "01-title-theme": {
    secs: 84,
    seed: 5,
    fade: 4,
    steps: [{ at: 0, play: "title" }],
  },
  "02-a-round": {
    secs: 88,
    seed: 11,
    fade: 1,
    steps: [
      { at: 0, play: "count" },
      ...slide("climb", 0, 8, 0.6, 1),
      { at: 8, cue: "hunt", play: "hunt", heat: 0.02 },
      ...slide("heat", 9, 20, 0.02, 0.14),
      ...slide("heat", 20, 28, 0.26, 0.41),
      ...slide("heat", 28, 36, 0.52, 0.72),
      ...slide("heat", 36, 42, 0.74, 0.86),
      { at: 42, heat: 0.97 },
      { at: 45, cue: "poke" },
      { at: 45.6, cue: "wrong", heat: 0.55 },
      ...slide("heat", 49, 54, 0.5, 0.25),
      ...slide("heat", 54, 60, 0.2, 0.06),
      ...slide("heat", 60, 67, 0.1, 0.8),
      { at: 67, heat: 0.97 },
      { at: 69, cue: "gasp", play: "chase", secs: 0.9, heat: 0.7 },
      { at: 83, cue: "home" },
    ],
  },
  "03-chase": {
    secs: 42,
    seed: 3,
    fade: 1,
    steps: [
      { at: 0, play: "hunt", heat: 0.9 },
      { at: 2, cue: "gasp", play: "chase", secs: 0.9, heat: 0.7 },
      { at: 37, cue: "home" },
    ],
  },
};

const unpack = (s) => {
  const b = Buffer.from(s, "base64");
  return new Float32Array(
    b.buffer.slice(b.byteOffset, b.byteOffset + b.length)
  );
};
const { page, browser } = await open(join(here, "scenes.ts"));
for (const [name, scene] of Object.entries(SCENES)) {
  const sides = await page.evaluate((s) => window.__it.render(s), scene);
  const raw = join(out, `${name}.wav`);
  writeFileSync(raw, wav(sides.map(unpack), 48000));
  execFileSync("/usr/bin/afconvert", [
    ...["-f", "m4af", "-d", "aac", "-b", "192000"],
    raw,
    join(out, `${name}.m4a`),
  ]);
  if (!process.argv.includes("--wav")) rmSync(raw);
  console.log(name);
}
await browser.close();
