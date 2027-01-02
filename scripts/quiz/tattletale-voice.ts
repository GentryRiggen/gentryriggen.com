import {
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { VOICE_FOLDER } from "@/lib/tattletale/voice/clips";
import { ALOUD } from "@/lib/tattletale/round";
import { countId, LINES } from "@/lib/tattletale/voice/lines";
import { numberWord, type Speaker } from "@/lib/tattletale/voice/script";
import { finished, writeM4a } from "./voice/audio";
import { fetchModel } from "./voice/fetch";
import { kokoro, RATE } from "./voice/kokoro";
import { listener, samplesOf } from "./voice/listen";
import { readingOf } from "./voice/sounds";

// Records Gran, and the house that tells on you, on this computer and for
// nothing:
//   node scripts/quiz/run.mjs tattletale-voice            what is new
//   node scripts/quiz/run.mjs tattletale-voice --check    and listens to it
// Then commit public/tattletale-voice and lib/tattletale/voice/clips.json.
// It needs `npm ci` in functions/quiz. Nothing is played out loud.

interface Cast {
  voice: string;
  lively: number;
  pace: number;
  /** Under 1 is a deeper, older voice; it speaks no slower for it. */
  pitch: number;
  /** An old voice shakes, a very little. */
  shake: number;
}

const CAST: Record<Speaker, Cast> = {
  gran: { voice: "bf_emma", lively: 1, pace: 0.94, pitch: 0.93, shake: 0.006 },
  house: { voice: "af_heart", lively: 1.15, pace: 0.9, pitch: 1, shake: 0 },
};
const BITS = 24_000;
/** What a dictionary doesn't have, in the sounds the voice was taught. */
const SOUNDS: Record<string, string> = {
  "Coo-ee!": "kˈuːˌiː!",
  "Yoo-hoo!": "jˈuːhˌuː!",
};

/** One person, counting: said in one go and cut up, or five little lists. */
const COUNT = Array.from({ length: ALOUD }, (_, i) => numberWord(ALOUD - i));
/** Cut where it is quietest, this soon before a number at most. */
const EARLY = 0.16;

const folder = join(process.cwd(), "public", VOICE_FOLDER);
const listFile = join(process.cwd(), "lib/tattletale/voice/clips.json");
const letters = (text: string) => text.toLowerCase().replace(/[^a-z]/g, "");

/** Where between two times there is least to hear, in samples. */
function quietest(samples: Float32Array, from: number, to: number): number {
  const half = RATE * 0.008;
  let best = Math.round(to * RATE);
  let least = Infinity;
  for (let at = Math.round(from * RATE); at <= to * RATE; at += 24) {
    let sum = 0;
    for (let i = at - half; i < at + half; i += 1) sum += samples[i] ** 2;
    if (sum < least) [least, best] = [sum, at];
  }
  return best;
}

/** Read at another speed, and not quite evenly. */
function aged(samples: Float32Array, { pitch, shake }: Cast): Float32Array {
  if (pitch === 1 && shake === 0) return samples;
  const out = new Float32Array(Math.floor(samples.length / pitch));
  let at = 0;
  for (let i = 0; i < out.length; i += 1) {
    const k = Math.floor(at);
    const f = at - k;
    out[i] = (samples[k] ?? 0) * (1 - f) + (samples[k + 1] ?? 0) * f;
    at += pitch * (1 + shake * Math.sin((i / RATE) * 2 * Math.PI * 5.4));
  }
  return out;
}

async function main() {
  await fetchModel(["af_heart", "af_bella", "bf_emma"]);
  const makeOf = async (who: Speaker) => {
    const cast = CAST[who];
    const { reader, say } = await kokoro(cast.voice, cast.lively);
    const whole = async () => {
      const words = `${COUNT.join("... ")}.`;
      const { sounds, starts } = await readingOf(words, reader);
      const spoken = await say(sounds, (cast.pace * 0.9) / cast.pitch);
      const done = finished(aged(spoken.samples, cast), RATE);
      const from = starts.map((i, nth) =>
        nth === 0
          ? 0
          : quietest(
              done.samples,
              spoken.starts[i] / cast.pitch - done.from - EARLY,
              spoken.starts[i] / cast.pitch - done.from
            )
      );
      return COUNT.map((_, i) => {
        const cut = done.samples.slice(
          from[i],
          i + 1 < COUNT.length ? from[i + 1] : undefined
        );
        const fade = RATE * 0.02;
        return cut.map(
          (each, k) =>
            each * Math.min(1, k / (RATE * 0.004), (cut.length - k) / fade)
        );
      });
    };
    let counted: Promise<Float32Array[]> | undefined;
    return async (words: string, id: string) => {
      const nth = COUNT.findIndex((_, i) => countId(ALOUD - i) === id);
      if (nth >= 0)
        return {
          key: [...Object.values(cast), COUNT.join(), nth, BITS].join("|"),
          make: async () => (await (counted ??= whole()))[nth],
        };
      const sounds = SOUNDS[words] ?? (await readingOf(words, reader)).sounds;
      return {
        key: [...Object.values(cast), sounds, BITS].join("|"),
        make: async () => {
          const { samples } = await say(sounds, cast.pace / cast.pitch);
          return finished(aged(samples, cast), RATE).samples;
        },
      };
    };
  };
  const voices = { gran: await makeOf("gran"), house: await makeOf("house") };

  mkdirSync(folder, { recursive: true });
  const clips: Record<string, string> = {};
  const fresh: { words: string; file: string }[] = [];
  for (const [id, { who, say }] of Object.entries(LINES)) {
    const { key, make } = await voices[who](say, id);
    const take = createHash("sha256").update(key).digest("hex").slice(0, 5);
    clips[id] = take;
    const file = join(folder, `${id}-${take}.m4a`);
    if (existsSync(file)) continue;
    writeM4a(await make(), RATE, file, BITS);
    fresh.push({ words: say, file });
  }
  writeFileSync(listFile, `${JSON.stringify(clips, null, 2)}\n`);
  const wanted = new Set(
    Object.entries(clips).map(([id, take]) => `${id}-${take}.m4a`)
  );
  for (const name of readdirSync(folder))
    if (!wanted.has(name)) rmSync(join(folder, name));
  const bytes = [...wanted].reduce(
    (n, name) => n + statSync(join(folder, name)).size,
    0
  );
  console.log(
    `${wanted.size} clips, ${Math.round(bytes / 1000)} KB, ${fresh.length} new`
  );
  if (!process.argv.includes("--check")) return;
  const hear = await listener();
  for (const { words, file } of fresh) {
    const heard = await hear(samplesOf(file));
    if (letters(heard) !== letters(words))
      console.log(`"${words}" -> "${heard}"`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
