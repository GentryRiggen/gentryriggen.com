import type { Dictionary } from "./voice/sounds";

// Noises, not words. The voice's dictionary has none of these, and what it
// doesn't know it spells: "Shh" came out as "S, H, H" and "Brrr" as "B, R, R,
// R". So how each is said is written down here, and a new one that isn't stops
// the recording (`isNoise`, and tidesOutSounds.test.ts).

/** Said by the voice, in the sounds it was taught with. */
export const NOISES: Dictionary = {
  brrr: "bɹˈɜɹɹ",
  psst: "pst",
  arrr: "ˈɑɹɹɹ",
  sluuuurp: "slˈɜɹɹɹp",
  whoooa: "wˈO",
  looooong: "lˈɔŋ",
  sooo: "sˈOː",
  "moo-ve": "mˈuuv",
  "car-ry": "kˈɑɹ ɹi",
  "maneki-neko": "mɑnˌɛki nˈɛkO",
};

/** One sound held for so many seconds. */
export type Held = readonly [sound: "ʃ" | "f", seconds: number];

/**
 * No vowel in them at all, and the voice always puts one in ("shush"): these
 * are made of the end of a word it does say (voice/held.ts).
 */
export const HUSHES: Readonly<Record<string, readonly Held[]>> = {
  shh: [["ʃ", 0.6]],
  shhh: [["ʃ", 0.8]],
  fsh: [
    ["f", 0.12],
    ["ʃ", 0.5],
  ],
};

/** Written so that the voice would spell it, or trip over it. */
export const isNoise = (word: string): boolean =>
  /[a-z]/.test(word) &&
  (!/[aeiouy]/i.test(word) || /([a-z])\1\1/i.test(word)) &&
  !/^(?:hm+|mrs?|dr|st|vs|whe+|oo+h)$/i.test(word);

export const isKnown = (word: string): boolean =>
  word.toLowerCase() in NOISES || word.toLowerCase() in HUSHES;

export const wordsIn = (line: string): string[] =>
  line.match(/\b[A-Za-z]+(?:['’-][A-Za-z]+)*/g) ?? [];

/** A line in what the voice says and what is held, in their order. */
export function piecesOf(line: string): (string | readonly Held[])[] {
  const hush = new RegExp(
    `\\b(${Object.keys(HUSHES).join("|")})\\b[.,!?]*\\s*`,
    "gi"
  );
  return line
    .split(hush)
    .map((part, i) => (i % 2 ? HUSHES[part.toLowerCase()] : part.trim()))
    .filter((part) => part.length > 0);
}
