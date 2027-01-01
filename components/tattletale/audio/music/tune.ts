import type { Tune } from "./notes";

/**
 * "Tattletale", the tune. Its first five notes are what children sing at each
 * other in every playground (nyah nyah, nyah-nyah nyah), put in a minor key so
 * that it tiptoes. In the major it is the taunt itself: that is what the band
 * plays when Gran is wrong, and when you win.
 *
 * D minor. Bars of four; numbers are [eighth, MIDI note, eighths long].
 */

/** The tune: asked, asked again higher, and answered. */
export const THEME: Tune = [
  // tat - tle - TALE,  tat - tle -
  [
    [0, 69, 2],
    [2, 69, 1],
    [3, 65, 3],
    [6, 70, 1],
    [7, 69, 1],
  ],
  // TALE ... (who, me?)
  [
    [0, 65, 1],
    [5, 68, 1],
    [6, 69, 2],
  ],
  [
    [0, 74, 2],
    [2, 74, 1],
    [3, 70, 3],
    [6, 75, 1],
    [7, 74, 1],
  ],
  // up on its toes, over the top of the door
  [
    [0, 70, 1],
    [3, 69, 1],
    [4, 73, 1],
    [5, 76, 1],
    [6, 79, 2],
  ],
  [
    [0, 77, 2],
    [2, 74, 1],
    [3, 69, 3],
    [6, 70, 1],
    [7, 69, 1],
  ],
  // and back down, one stair at a time
  [
    [0, 65, 1],
    [3, 62, 1],
    [4, 65, 1],
    [5, 67, 1],
    [6, 68, 2],
  ],
  [
    [0, 69, 3],
    [3, 68, 1],
    [4, 67, 1],
    [5, 64, 1],
    [6, 61, 2],
  ],
  // ba-DUM.
  [
    [0, 62, 2],
    [3, 69, 1],
    [4, 74, 1],
  ],
];

/** The middle: the lamp-lit part, long notes that lean on each other. */
export const BRIDGE: Tune = [
  [
    [0, 74, 3],
    [3, 72, 1],
    [4, 70, 2],
    [6, 67, 2],
  ],
  [
    [0, 70, 3],
    [3, 69, 1],
    [4, 67, 2],
    [6, 64, 2],
  ],
  [
    [0, 69, 3],
    [3, 72, 1],
    [4, 77, 4],
  ],
  [
    [0, 74, 2],
    [2, 77, 1],
    [3, 74, 4],
  ],
  [
    [0, 70, 3],
    [3, 69, 1],
    [4, 67, 2],
    [6, 64, 2],
  ],
  [
    [0, 73, 3],
    [3, 70, 1],
    [4, 67, 2],
    [6, 64, 2],
  ],
  [
    [0, 65, 1],
    [1, 69, 1],
    [2, 74, 1],
    [3, 77, 4],
  ],
  [
    [0, 76, 1],
    [2, 73, 1],
    [4, 69, 1],
    [6, 68, 1],
  ],
];

/** Two of them talking behind Gran's back: odd bars ask, even bars answer. */
export const GOSSIP: Tune = [
  [
    [2, 74, 1],
    [3, 77, 1],
    [4, 79, 1],
    [5, 80, 1],
    [6, 81, 2],
  ],
  [
    [2, 69, 1],
    [3, 68, 1],
    [4, 67, 1],
    [5, 65, 1],
    [6, 62, 1],
  ],
  [
    [2, 67, 1],
    [3, 70, 1],
    [4, 74, 1],
    [5, 77, 1],
    [6, 76, 2],
  ],
  [
    [2, 76, 1],
    [3, 73, 1],
    [4, 70, 1],
    [5, 67, 1],
    [6, 64, 1],
  ],
  [
    [1, 81, 1],
    [2, 81, 1],
    [3, 77, 2],
    [5, 82, 1],
    [6, 81, 1],
    [7, 77, 1],
  ],
  [
    [2, 74, 1],
    [3, 74, 1],
    [5, 68, 1],
    [6, 69, 1],
  ],
  [
    [0, 70, 1],
    [2, 68, 1],
    [4, 69, 1],
    [6, 67, 1],
  ],
  [
    [0, 62, 1],
    [3, 69, 1],
    [4, 74, 1],
  ],
];

/** One bar's chords (one for each half) and what the bass walks under it. */
export interface Ground {
  chords: readonly [readonly number[], readonly number[]];
  walk: readonly [number, number, number, number];
  /** What the bar is on, 0 (C) to 11. */
  root: number;
}

/**
 * A chord never has the note just under one the tune holds: that is the one
 * sort of wrong that doesn't sound sly (music.test.ts looks for it).
 */
const DM7 = [53, 57, 60, 62];
const DM = [53, 57, 59, 64];
const GM = [58, 62, 65, 67];
const A7 = [55, 58, 61, 64];
/** Bars five and six come down inside: D, C sharp, C, B. Spies like it. */
export const THEME_GROUND: readonly Ground[] = [
  { chords: [DM7, DM7], walk: [38, 41, 45, 44], root: 2 },
  { chords: [DM7, DM7], walk: [43, 45, 41, 42], root: 2 },
  { chords: [GM, GM], walk: [43, 46, 50, 46], root: 7 },
  { chords: [A7, A7], walk: [45, 43, 40, 37], root: 9 },
  {
    chords: [
      [53, 57, 62],
      [53, 57, 61],
    ],
    walk: [38, 45, 37, 45],
    root: 2,
  },
  {
    chords: [
      [53, 57, 60],
      [53, 57, 59],
    ],
    walk: [36, 45, 35, 45],
    root: 2,
  },
  { chords: [[57, 60, 62, 65], A7], walk: [34, 41, 33, 37], root: 10 },
  { chords: [DM, DM], walk: [38, 33, 38, 37], root: 2 },
];
export const BRIDGE_GROUND: readonly Ground[] = [
  {
    chords: [
      [58, 62, 65, 67],
      [58, 62, 65, 67],
    ],
    walk: [43, 46, 50, 48],
    root: 7,
  },
  {
    chords: [
      [58, 60, 64, 67],
      [58, 60, 64, 67],
    ],
    walk: [48, 46, 43, 40],
    root: 0,
  },
  {
    chords: [
      [57, 60, 62, 65],
      [57, 60, 62, 65],
    ],
    walk: [41, 45, 48, 45],
    root: 5,
  },
  {
    chords: [
      [57, 60, 62, 65],
      [57, 60, 62, 65],
    ],
    walk: [46, 45, 43, 41],
    root: 10,
  },
  {
    chords: [
      [58, 62, 64, 67],
      [58, 62, 64, 67],
    ],
    walk: [40, 43, 46, 43],
    root: 4,
  },
  { chords: [A7, [55, 58, 61, 65]], walk: [45, 43, 40, 37], root: 9 },
  {
    chords: [
      [53, 57, 60, 62],
      [53, 57, 60, 62],
    ],
    walk: [38, 41, 45, 41],
    root: 2,
  },
  { chords: [A7, A7], walk: [45, 43, 40, 37], root: 9 },
];
export const GOSSIP_GROUND: readonly Ground[] = [
  { chords: [DM, DM], walk: [38, 45, 50, 45], root: 2 },
  { chords: [DM, DM], walk: [38, 45, 44, 42], root: 2 },
  { chords: [GM, GM], walk: [43, 50, 46, 44], root: 7 },
  { chords: [A7, A7], walk: [45, 40, 37, 40], root: 9 },
  { chords: [DM7, DM7], walk: [38, 41, 45, 50], root: 2 },
  {
    chords: [
      [53, 57, 60],
      [53, 57, 59],
    ],
    walk: [48, 45, 47, 45],
    root: 2,
  },
  { chords: [[56, 60, 62, 65], A7], walk: [46, 41, 45, 37], root: 10 },
  { chords: [DM, DM], walk: [38, 45, 38, 37], root: 2 },
];

/** The same ground with the curtains open, for when you have won. */
const D6 = [54, 57, 59, 64];
const G6 = [55, 59, 62, 64];
const A9 = [55, 59, 61, 64];
export const SUNNY_GROUND: readonly Ground[] = [
  { chords: [D6, D6], walk: [38, 42, 45, 42], root: 2 },
  { chords: [D6, D6], walk: [38, 45, 47, 42], root: 2 },
  { chords: [G6, G6], walk: [43, 47, 50, 47], root: 7 },
  { chords: [A9, A9], walk: [45, 43, 40, 37], root: 9 },
  { chords: [D6, D6], walk: [38, 42, 45, 47], root: 2 },
  {
    chords: [
      [57, 62, 66],
      [57, 60, 62, 66],
    ],
    walk: [50, 47, 45, 42],
    root: 2,
  },
  { chords: [[57, 59, 62, 64], A9], walk: [40, 44, 45, 37], root: 4 },
  { chords: [D6, D6], walk: [38, 45, 38, 37], root: 2 },
];

/** A minor tune in the major: what was flat isn't. */
export const sunny = (midi: number): number =>
  [0, 3, 5, 10].includes(midi % 12) ? midi + 1 : midi;
export const inMajor = (tune: Tune): Tune =>
  tune.map((bar) => bar.map(([e, n, long]) => [e, sunny(n), long] as const));

export interface Section {
  tune: Tune;
  ground: readonly Ground[];
}
export const SECTIONS = {
  theme: { tune: THEME, ground: THEME_GROUND },
  bridge: { tune: BRIDGE, ground: BRIDGE_GROUND },
  gossip: { tune: GOSSIP, ground: GOSSIP_GROUND },
  sunny: { tune: inMajor(THEME), ground: SUNNY_GROUND },
} satisfies Record<string, Section>;
export type SectionId = keyof typeof SECTIONS;
/** Every section is this many bars. */
export const BARS = 8;
