import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { keyOf, VOICE_FOLDER } from "@/lib/tides-out/voice/clips";
import { everyLine } from "@/lib/tides-out/voice/said";
import { finished, writeM4a } from "./voice/audio";
import { fetchModel } from "./voice/fetch";
import { kokoro, RATE } from "./voice/kokoro";
import { listener, samplesOf } from "./voice/listen";
import { held, joined } from "./voice/held";
import { readingOf } from "./voice/sounds";
import {
  isKnown,
  isNoise,
  NOISES,
  piecesOf,
  wordsIn,
} from "./tides-out-sounds";

// Records Tide's Out's narrator, on this computer and for nothing:
//   npm run voices:tides-out               what is new or changed
//   npm run voices:tides-out -- --check    and listens to the new ones
// Then commit public/tides-out-voice and lib/tides-out/voice/clips.json. She
// is Kokoro's Heart, the voice in Dunno, livelier and a touch higher. It needs
// `npm ci` in functions/quiz. Noises (Shh, Brrr) are in tides-out-sounds.ts.
// Nothing is ever played out loud.

const VOICE = "af_heart";
/** More up and down than she is by herself (voice/kokoro.ts). */
const LIVELY = 1.6;
const PACE = 1;
/** Played a little faster than it was said: higher, and quicker with it. */
const LIFT = 1.05;
const BITS = 24_000;
/** Lines that came out as other words, or want drawing out. */
const RETAKES: Record<string, number> = {
  "Looooong!": 0.8,
  "Whoooa!": 0.8,
};

/** Names written one way and said another. */
const AS_SAID: readonly (readonly [RegExp, string])[] = [
  [/\bV12\b/g, "V twelve"],
  [/\b4x4\b/g, "four by four"],
  [/\bRS\b/g, "R S"],
  [/\b440\b/g, "four forty"],
  [/\bZaffiro\b/g, "Zafeero"],
  [/\bKaminari\b/g, "Kaminahree"],
  [/\bKivi\b/g, "Keevee"],
];
const asSaid = (text: string) =>
  AS_SAID.reduce((t, [from, to]) => t.replace(from, to), text);

const folder = join(process.cwd(), "public", VOICE_FOLDER);
const listFile = join(process.cwd(), "lib/tides-out/voice/clips.json");

/** The samples between two samples, on a smooth curve. */
function lifted(x: Float32Array, by: number): Float32Array {
  const out = new Float32Array(Math.floor(x.length / by));
  for (let i = 0; i < out.length; i += 1) {
    const p = i * by;
    const j = Math.floor(p);
    const f = p - j;
    const [a, b, c, d] = [
      x[j - 1] ?? 0,
      x[j] ?? 0,
      x[j + 1] ?? 0,
      x[j + 2] ?? 0,
    ];
    out[i] =
      b +
      0.5 *
        f *
        (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  }
  return out;
}
const letters = (text: string) => text.toLowerCase().replace(/[^a-z]/g, "");
/** How alike two strings of letters are, 0 to 1. */
function alike(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1)
      next[j] = Math.min(
        next[j - 1] + 1,
        row[j] + 1,
        row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    row = next;
  }
  return 1 - row[b.length] / Math.max(1, a.length, b.length);
}

async function main() {
  await fetchModel([VOICE, "af_bella", "bf_emma"]);
  mkdirSync(folder, { recursive: true });
  const { reader: plain, say } = await kokoro(VOICE, LIVELY);
  const reader = { ...plain, dictionaries: [NOISES, ...plain.dictionaries] };
  const old = JSON.parse(readFileSync(listFile, "utf8")) as Record<
    string,
    string
  >;
  const clips: Record<string, string> = {};
  const save = (list: Record<string, string>) =>
    writeFileSync(
      listFile,
      `${JSON.stringify(Object.fromEntries(Object.entries(list).sort(([a], [b]) => (a < b ? -1 : 1))), null, 2)}\n`
    );
  const fresh: { text: string; file: string }[] = [];
  for (const text of everyLine()) {
    const odd = wordsIn(text).find((w) => isNoise(w) && !isKnown(w));
    if (odd) throw new Error(`How is "${odd}" said? tides-out-sounds.ts`);
    const pieces = await Promise.all(
      piecesOf(asSaid(text)).map(async (piece) =>
        typeof piece === "string"
          ? (await readingOf(piece, reader)).sounds
          : piece
      )
    );
    const sounds = pieces
      .map((piece) => (typeof piece === "string" ? piece : `[${piece}]`))
      .join(" ");
    const pace = RETAKES[text] ?? PACE;
    const take = createHash("sha256")
      .update([VOICE, LIVELY, sounds, pace, LIFT, BITS].join("|"))
      .digest("hex")
      .slice(0, 5);
    const key = keyOf(text);
    const file = join(folder, `${key}-${take}.m4a`);
    clips[key] = take;
    if (existsSync(file)) continue;
    const parts: Float32Array[] = [];
    for (const piece of pieces)
      parts.push(
        typeof piece === "string"
          ? (await say(piece, pace)).samples
          : await held(piece, say)
      );
    const clip = finished(lifted(joined(parts), LIFT), RATE);
    writeM4a(clip.samples, RATE, file, BITS);
    fresh.push({ text, file });
    if (fresh.length % 50 === 0) {
      save({ ...old, ...clips });
      console.log(`${fresh.length} recorded`);
    }
  }
  save(clips);
  const wanted = new Set(
    Object.entries(clips).map(([k, t]) => `${k}-${t}.m4a`)
  );
  for (const name of readdirSync(folder))
    if (!wanted.has(name)) rmSync(join(folder, name));
  const bytes = [...wanted].reduce(
    (n, name) => n + statSync(join(folder, name)).size,
    0
  );
  console.log(
    `${wanted.size} clips, ${(bytes / 1e6).toFixed(1)} MB, ${fresh.length} new`
  );
  if (!process.argv.includes("--check")) return;
  const hear = await listener();
  for (const { text, file } of fresh) {
    const heard = await hear(samplesOf(file));
    const by = alike(letters(text), letters(heard));
    if (by < 0.85) console.log(`${by.toFixed(2)} "${text}" -> "${heard}"`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
