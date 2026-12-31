import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { HOME } from "./fetch";
import { ownRequire } from "./own";
import type { Dictionary, Reader } from "./sounds";

// Kokoro (Apache 2.0), an open voice that runs on this computer: text in,
// sound out, and nothing goes to anybody. fetch.ts gets its files.

export const RATE = 24_000;
/** The model's own step: `durations` counts these. */
const FRAME = 600;
/** The most sounds it takes at once. */
const MOST_SOUNDS = 508;
const STYLE = 256;

export interface Spoken {
  samples: Float32Array;
  /** When each sound starts, in seconds. */
  starts: number[];
}

/** What the voice was taught to read, from what eSpeak writes. */
const SOUNDS: [RegExp, string][] = [
  [/ʔˌn̩|ʔn̩|ʔn/g, "tᵊn"],
  [/a\^?ɪ/g, "I"],
  [/a\^?ʊ/g, "W"],
  [/d\^?ʒ/g, "ʤ"],
  [/e\^?ɪ/g, "A"],
  [/t\^?ʃ/g, "ʧ"],
  [/ɔ\^?ɪ/g, "Y"],
  [/əl(?![a-zɑɐæɔəɛɜɪʊʌAIOWY])/g, "ᵊl"],
  [/ʲ/g, ""],
  [/ɚ/g, "əɹ"],
  [/r/g, "ɹ"],
  [/[xç]/g, "k"],
  [/ɬ/g, "l"],
  [/̃/g, ""],
];
const AMERICAN: [RegExp, string][] = [
  [/o\^?ʊ/g, "O"],
  [/ɜːɹ|ɜː/g, "ɜɹ"],
  [/ɪə/g, "iə"],
  [/ː/g, ""],
  [/ɾ/g, "T"],
  [/oɹ/g, "ɔɹ"],
  [/o/g, "ɔ"],
  // eSpeak's weak "a" and "the".
  [/ᵻ/g, "ə"],
];
const BRITISH: [RegExp, string][] = [
  [/eə/g, "ɛː"],
  [/iə/g, "ɪə"],
  [/ə\^?ʊ/g, "Q"],
  [/ɾ/g, "t"],
];

export interface Kokoro {
  reader: Reader;
  say(sounds: string, speed: number): Promise<Spoken>;
}

/** The little of onnxruntime-node that is used here. */
interface Runtime {
  InferenceSession: { create(file: string): Promise<Session> };
  Tensor: new (type: string, data: unknown, size: number[]) => object;
}
interface Session {
  outputNames: string[];
  run(input: object): Promise<Record<string, { data: Float32Array }>>;
}

/**
 * `voice` is Kokoro's name for it, or two of them with a + between. More than
 * 1 `lively` and it is more itself in how it speaks: up and down further. The
 * second half of a style is the manner of speaking, the first the sound of it.
 * `like` is somebody whose manner is mixed into it.
 */
export async function kokoro(
  voice: string,
  lively = 1,
  like?: { kokoro: string; much: number }
): Promise<Kokoro> {
  const ort = ownRequire("onnxruntime-node") as Runtime;
  const { phonemize } = (await import(
    pathToFileURL(join(HOME, "packages/phonemizer/dist/phonemizer.js")).href
  )) as { phonemize(text: string, language: string): Promise<string[]> };
  const { model } = JSON.parse(
    readFileSync(join(HOME, "model/tokenizer.json"), "utf8")
  ) as { model: { vocab: Record<string, number> } };
  // Voices are only numbers, so between two of them there are others.
  const mixed = voice.split("+").map((name) => {
    const file = readFileSync(join(HOME, `model/voices/${name}.bin`));
    return new Float32Array(new Uint8Array(file).buffer);
  });
  const styles = mixed[0].map(
    (_, i) => mixed.reduce((sum, one) => sum + one[i], 0) / mixed.length
  );
  if (lively !== 1) {
    const plain = ["af_bella", "bf_emma"].map((name) => {
      const file = readFileSync(join(HOME, `model/voices/${name}.bin`));
      return new Float32Array(new Uint8Array(file).buffer);
    });
    for (let i = 0; i < styles.length; i += 1) {
      if (i % STYLE < STYLE / 2) continue;
      const usual = plain.reduce((sum, one) => sum + one[i], 0) / plain.length;
      styles[i] = usual + (styles[i] - usual) * lively;
    }
  }
  if (like) {
    const file = readFileSync(join(HOME, `model/voices/${like.kokoro}.bin`));
    const theirs = new Float32Array(new Uint8Array(file).buffer);
    for (let i = 0; i < styles.length; i += 1) {
      if (i % STYLE < STYLE / 2) continue;
      styles[i] += (theirs[i] - styles[i]) * like.much;
    }
  }
  const session = await ort.InferenceSession.create(
    join(HOME, "model/onnx/model.onnx")
  );
  const isBritish = voice.startsWith("b");

  /** eSpeak's idea of one word, in the sounds the voice knows. */
  async function guess(word: string) {
    let out = (await phonemize(word, isBritish ? "en" : "en-us")).join(" ");
    for (const [from, to] of [...SOUNDS, ...(isBritish ? BRITISH : AMERICAN)]) {
      out = out.replace(from, to);
    }
    return out.replace(/\s+/g, " ").trim();
  }

  // The voice was taught these two sounds under other names.
  const own = (name: string): Dictionary =>
    JSON.parse(
      readFileSync(
        join(HOME, `packages/misaki/misaki/data/${name}.json`),
        "utf8"
      )
        .replace(/ɾ/g, "T")
        .replace(/ʔ/g, "t")
    ) as Dictionary;
  const accent = isBritish ? "gb" : "us";
  const dictionaries = [own(`${accent}_gold`), own(`${accent}_silver`)];

  async function say(sounds: string, speed: number): Promise<Spoken> {
    const known = Array.from(sounds);
    const strange = known.find((sound) => !(sound in model.vocab));
    if (strange) throw new Error(`No sound for "${strange}" in ${sounds}`);
    if (known.length > MOST_SOUNDS) throw new Error(`Too long: ${sounds}`);
    const ids = [0, ...known.map((sound) => model.vocab[sound]), 0];
    const at = Math.min(known.length, styles.length / STYLE - 1) * STYLE;
    const out = await session.run({
      input_ids: new ort.Tensor("int64", BigInt64Array.from(ids, BigInt), [
        1,
        ids.length,
      ]),
      style: new ort.Tensor("float32", styles.slice(at, at + STYLE), [
        1,
        STYLE,
      ]),
      speed: new ort.Tensor("float32", Float32Array.of(speed), [1]),
    });
    const samples = out[session.outputNames[0]].data;
    const long = Array.from(out[session.outputNames[1]].data);
    const steps = long.map((step) => Math.max(1, Math.round(step)));
    const off = samples.length / FRAME - steps.reduce((a, b) => a + b, 0);
    if (Math.abs(off) === 1) {
      // One was a half, near enough, and the model rounded it the other way.
      const [half] = long
        .map((step, i) => ({ i, far: Math.abs((step % 1) - 0.5) }))
        .filter(({ i, far }) => far < 0.01 && steps[i] + off >= 1)
        .sort((a, b) => a.far - b.far);
      if (half) steps[half.i] += off;
    }
    if (steps.reduce((a, b) => a + b, 0) * FRAME !== samples.length) {
      throw new Error(`The times don't add up, by ${off}: ${sounds}`);
    }
    let time = 0;
    // The first is the quiet before it begins.
    const starts = steps.slice(0, -1).map((step) => {
      time += (step * FRAME) / RATE;
      return time;
    });
    return { samples, starts };
  }

  return { reader: { dictionaries, isBritish, guess }, say };
}
