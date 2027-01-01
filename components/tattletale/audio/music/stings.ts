import { type Note, sing, swung, type Voice, type Written } from "./notes";

/** The short things: what the band says when something happens. */

export type Cue =
  /** She pokes: everybody stops. */
  | "poke"
  /** "Ready or not!" */
  | "hunt"
  /** Wrong! */
  | "wrong"
  /** Wrong, over in some other room. */
  | "wrongFar"
  | "doubt"
  /** It IS you. */
  | "gasp"
  /** She ran after you and lost you. */
  | "lost"
  /** The clock is lit: home counts. */
  | "chime"
  /** She has gone away. */
  | "phew"
  | "home"
  | "kettle"
  | "caught";

export interface Sting {
  bpm: number;
  /** In beats: after these the band is back, on a new bar. */
  beats: number;
  notes: readonly Note[];
}

const SWING = 0.62;
const line = (
  bar: Written,
  voice: Voice,
  loud: number,
  from = 0,
  more: { up?: number; way?: Note["way"]; short?: number } = {}
): Note[] =>
  sing(bar, voice, loud, SWING, more).map((n) => ({ ...n, at: n.at + from }));
const hit = (voice: Voice, at: number, loud: number, which = 0): Note => ({
  voice,
  at,
  midi: which,
  long: 1,
  loud,
});
const chord = (
  voice: Voice,
  at: number,
  midis: readonly number[],
  long: number,
  loud: number,
  way?: Note["way"]
): Note[] => midis.map((midi) => ({ voice, at, midi, long, loud, way }));
const e = (eighth: number) => swung(eighth, SWING);

/** Ba-dum, tss. */
const rimshot = (at: number): Note[] => [
  hit("tom", at, 0.75, 1),
  hit("tom", at + 0.5, 0.85),
  hit("kick", at + 1, 0.8),
  hit("splash", at + 1, 0.7),
  ...chord("pizz", at + 1, [50, 62], 0.5, 0.9),
];

/** Nyah nyah, nyah-nyah nyah: the chant itself, in D major. */
const TAUNT: Written = [
  [0, 69, 2],
  [2, 69, 1],
  [3, 66, 2],
  [5, 71, 1],
  [6, 69, 1],
  [7, 66, 2],
];

/** She was wrong. A different joke each time. */
const WRONG: readonly Sting[] = [
  {
    bpm: 132,
    beats: 8,
    notes: [
      ...line(TAUNT, "horn", 0.95, 0, { way: "wah" }),
      ...line(TAUNT, "xylo", 0.5),
      ...chord("pizz", e(1), [57, 62], 0.3, 0.6),
      ...chord("pizz", e(3), [59, 62], 0.3, 0.6),
      hit("snap", 1, 0.9),
      hit("snap", 3, 0.9, 1),
      ...chord("bass", 0, [38], 0.9, 0.9),
      ...chord("bass", 2, [45], 0.9, 0.85),
      ...rimshot(4.5),
      ...chord("bass", 5.5, [38], 1, 0.95),
    ],
  },
  {
    // Wah, wah, waaah.
    bpm: 126,
    beats: 8,
    notes: [
      ...chord("horn", 0, [73], 0.8, 0.85, "wah"),
      ...chord("horn", 1, [72], 0.8, 0.85, "wah"),
      ...chord("horn", 2, [71], 0.8, 0.85, "wah"),
      ...chord("horn", 3, [70], 2, 0.95, "fall"),
      ...chord("pizz", 0, [61, 64], 0.3, 0.6),
      ...chord("pizz", 1, [60, 63], 0.3, 0.6),
      ...chord("pizz", 2, [59, 62], 0.3, 0.6),
      ...chord("bass", 3, [34], 1.6, 0.95),
      hit("kick", 3, 0.8),
      hit("wood", 5.5, 0.8),
      hit("wood", 6, 0.9, 1),
    ],
  },
  {
    // It falls down the stairs, and lands on its feet.
    bpm: 138,
    beats: 8,
    notes: [
      ...[86, 83, 81, 78, 76, 74, 71, 69, 66, 64, 62].map((midi, i): Note => ({
        voice: i % 2 ? "pizz" : "xylo",
        at: i * 0.25,
        midi: i % 2 ? midi : Math.max(67, midi),
        long: 0.25,
        loud: 0.75,
      })),
      ...line(
        [
          [1, 69, 1],
          [2, 66, 1],
          [4, 71, 1],
          [5, 69, 1],
          [6, 66, 2],
        ],
        "reed",
        0.85,
        3
      ),
      hit("snap", 4, 0.9),
      hit("snap", 6, 0.9, 1),
      ...chord("bass", 3, [38], 0.9, 0.9),
      ...chord("bass", 5, [45], 0.9, 0.85),
      ...chord("bass", 7, [38], 0.5, 0.95),
      hit("kick", 7, 0.8),
      hit("splash", 7, 0.5),
    ],
  },
];

const WRONG_FAR: Written = [
  [0, 69, 1],
  [1, 68, 1],
  [2, 66, 3],
];
/** D, F, G sharp, B: up on tiptoe with nothing underneath. */
const SPOOK = [62, 65, 68, 71];

/**
 * What to play for it. `n` counts up so that it isn't the same again; `secs`
 * is how long there is, for the gasp: the chase begins when it ends.
 */
export function stingOf(cue: Cue, n: number, secs = 0.8): Sting {
  switch (cue) {
    case "poke":
      return { bpm: 120, beats: 3, notes: [] };
    case "hunt":
      return {
        bpm: 112,
        beats: 4,
        notes: [
          ...chord("pizz", 0, [50, 62, 65], 0.5, 0.95),
          ...chord("bass", 0, [38], 1.2, 1),
          hit("kick", 0, 0.9),
          hit("splash", 0, 0.45),
          hit("snap", 1, 1),
          hit("snap", 3, 1, 1),
          ...chord("bass", 3 + SWING, [37], 0.3, 0.75),
        ],
      };
    case "wrong":
      return WRONG[n % WRONG.length];
    case "wrongFar":
      return {
        bpm: 0,
        beats: 0,
        notes: line(WRONG_FAR, n % 2 ? "reed" : "horn", 0.5, 0, {
          way: n % 2 ? "fall" : "wah",
        }),
      };
    case "doubt":
      return {
        bpm: 0,
        beats: 0,
        notes: line(
          [
            [0, 62, 1],
            [1, 65, 1],
            [2, 68, 2],
          ],
          "pizz",
          0.6
        ),
      };
    case "gasp": {
      // However long it is, it is four beats: stab, two, three, GO.
      const bpm = 240 / Math.max(0.4, secs);
      const roll = Array.from({ length: 10 }, (_, i) =>
        hit("brush", 1.2 + i * 0.28, 0.3 + i * 0.07, i % 6)
      );
      return {
        bpm,
        beats: 4,
        notes: [
          ...chord("horn", 0, SPOOK, 0.9, 0.62),
          ...chord("trem", 0, [74, 80], 3.8, 0.6),
          ...chord("xylo", 0, [83, 86], 0.6, 0.8),
          ...chord("pizz", 0, [50, 56, 62], 0.9, 0.95),
          ...chord("bass", 0, [38], 1.4, 1),
          hit("kick", 0, 1),
          hit("splash", 0, 0.95),
          ...roll,
          hit("tom", 3, 0.9, 1),
          hit("tom", 3.5, 1),
        ],
      };
    }
    case "lost":
      return {
        bpm: 126,
        beats: 4,
        notes: [
          ...line(
            [
              [0, 74, 1],
              [1, 73, 1],
              [2, 72, 1],
              [3, 71, 3],
            ],
            n % 2 ? "reed" : "horn",
            0.8,
            0,
            { way: "fall" }
          ),
          ...chord("bass", 0, [38], 1, 0.9),
          hit("wood", 3, 0.7),
          hit("wood", 3 + SWING, 0.8, 1),
        ],
      };
    case "chime":
      return {
        bpm: 0,
        beats: 0,
        notes: [65, 69, 72, 77, 81, 84].map((midi, i): Note => ({
          voice: i < 3 ? "vibes" : "glock",
          at: i * 0.25,
          midi,
          long: 3,
          loud: 0.5 + i * 0.05,
        })),
      };
    case "phew":
      return {
        bpm: 0,
        beats: 0,
        notes: [
          ...line(
            [
              [0, 76, 1],
              [1, 74, 1],
              [2, 72, 1],
              [3, 69, 3],
            ],
            "reed",
            0.5,
            0,
            { way: "fall" }
          ),
          hit("stir", 0, 0.5),
        ],
      };
    case "home":
      // In G, as the clock's own bells are.
      return {
        bpm: 184,
        beats: 8,
        notes: [
          ...(["horn", "reed", "xylo"] as const).flatMap((voice) =>
            line(
              [
                [0, 74, 2],
                [2, 74, 1],
                [3, 71, 2],
                [5, 76, 1],
                [6, 74, 1],
                [7, 71, 1],
              ],
              voice,
              voice === "xylo" ? 0.55 : 0.85
            )
          ),
          ...chord("bass", 0, [43], 0.9, 1),
          ...chord("bass", 2, [38], 0.9, 1),
          ...chord("bass", 4, [43], 2, 1),
          hit("kick", 0, 0.9),
          hit("snap", 1, 1),
          hit("kick", 2, 0.9),
          hit("snap", 3, 1, 1),
          hit("clap", 1, 0.8),
          hit("clap", 3, 0.8, 1),
          ...chord("horn", 4, [67, 71, 74, 79], 0.8, 0.7),
          ...chord("vibes", 4, [67, 71, 74, 78], 5, 0.6),
          ...chord("glock", 4, [79, 86], 4, 0.6),
          ...chord("pizz", 4, [55, 67, 71], 0.6, 0.9),
          hit("splash", 4, 0.95),
          hit("kick", 4, 1),
          ...chord("pizz", 6, [55, 67], 0.5, 1),
          ...chord("bass", 6, [43], 0.5, 1),
          hit("tom", 6, 0.9),
        ],
      };
    case "kettle":
      // Cocoa. Everybody breathes out.
      return {
        bpm: 104,
        beats: 8,
        notes: [
          ...[50, 57, 61, 64, 69, 73].map((midi, i): Note => ({
            voice: "vibes",
            at: i * 0.12,
            midi: Math.max(53, midi),
            long: 6,
            loud: 0.6,
          })),
          ...chord("bass", 0, [38], 2, 0.9),
          ...line(TAUNT, "reed", 0.75, 0.5),
          hit("stir", 0, 0.6),
          hit("snap", 3, 0.7),
        ],
      };
    case "caught":
      // Gran's bell goes down the steps; the band only tuts.
      return {
        bpm: 112,
        beats: 8,
        notes: [
          hit("tom", 1.07, 0.9),
          hit("kick", 1.07, 0.9),
          hit("splash", 1.07, 0.4),
          ...chord("bass", 1.07, [38], 1.2, 1),
          ...line(
            [
              [0, 69, 1],
              [1, 68, 1],
              [2, 67, 1],
              [3, 65, 2],
              [6, 62, 2],
            ],
            "reed",
            0.7,
            2,
            { way: "fall" }
          ),
          hit("wood", 6, 0.6),
        ],
      };
  }
}
