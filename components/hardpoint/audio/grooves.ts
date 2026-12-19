import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { DrumName } from "./kit";

/**
 * Each faction's beat (0.80.0). Your faction's groove drives your fights,
 * so who you fly as is what you hear: its tempo, its drums, its bass and
 * the figure running under everything. Pure data; `score.ts` arranges it.
 *
 * - Brass Legion: a war film. Half-time weight at 86, a field drum's
 *   ghosts, drums the size of a door, low strings sawing away, brass stabs.
 * - Red Rattlers: drum and bass, held back to 140 with the amp pushed into the red,
 *   a two-step beat, a growling bass and a palm-muted chug.
 * - The Quiet: dark minimal techno at 108. Four on the floor, a bass on the
 *   off-beats, hats you barely hear, one cold pulse.
 * - Overwatch: darksynth at 100. A gated snare, a galloping octave bass and
 *   an arpeggio that never stops.
 *
 * Every groove has three levels, one per mood: a fight (1), burning (2)
 * and desperate (3), each busier than the last.
 */
export type Level = 1 | 2 | 3;

/** A drum's hits in a bar, as [sixteenth, level]. */
export type Hits = readonly (readonly [number, number])[];

/** A bar of drums. */
export type DrumBar = Partial<Record<DrumName, Hits>>;

/** A bass line, as [step, semitones over the chord's root, level, length]. */
export type BassLine = readonly (readonly [number, number, number, number])[];

export interface Ostinato {
  /** The steps it plays on. */
  steps: readonly number[];
  /** Semitones over the chord's root, taken in turn. */
  shape: readonly number[];
  /** Length of each note in sixteenths. */
  length: number;
}

export interface Groove {
  /** Beats a minute in a fight; it leans forward a little as it burns. */
  tempo: number;
  /** Odd sixteenths come this much of a step late. */
  swing: number;
  drums: Record<Level, DrumBar>;
  bass: Record<Level, BassLine>;
  /** The figure under it all, from the level it joins at. */
  ostinato: Record<Level, Ostinato | null>;
  /** Where the chord is struck short, rather than held (null: held). */
  stabs: Record<Level, readonly number[] | null>;
  /** The roll into the next section: [drum, step, level, pitch over root]. */
  fill: readonly (readonly [DrumName, number, number, number?])[];
}

const range = (from: number, to: number, every = 1) => {
  const out: number[] = [];
  for (let s = from; s < to; s += every) out.push(s);
  return out;
};
/** Every `every`th step, louder on the beat. */
const pulse = (every: number, on: number, off: number): Hits =>
  range(0, 16, every).map((s) => [s, s % 4 === 0 ? on : off] as const);
const offbeats = (level: number): Hits =>
  [2, 6, 10, 14].map((s) => [s, level] as const);

export const GROOVES: Record<FactionId, Groove> = {
  brass: {
    tempo: 86,
    swing: 0,
    drums: {
      1: {
        kick: [
          [0, 1],
          [3, 0.5],
          [10, 0.8],
        ],
        snare: [[8, 1]],
        taiko: [
          [0, 0.7],
          [12, 0.5],
        ],
        hat: pulse(2, 0.5, 0.3),
        rim: [
          [2, 0.3],
          [6, 0.3],
          [14, 0.4],
        ],
      },
      2: {
        kick: [
          [0, 1],
          [3, 0.6],
          [6, 0.5],
          [10, 0.85],
        ],
        snare: [
          [8, 1],
          [15, 0.35],
        ],
        taiko: [
          [0, 0.9],
          [6, 0.55],
          [12, 0.8],
          [14, 0.6],
        ],
        hat: pulse(2, 0.55, 0.35),
        rim: [
          [1, 0.2],
          [2, 0.3],
          [5, 0.2],
          [6, 0.3],
          [9, 0.2],
          [13, 0.25],
          [14, 0.35],
        ],
        open: [[14, 0.4]],
      },
      3: {
        kick: [
          [0, 1],
          [2, 0.6],
          [3, 0.6],
          [6, 0.6],
          [8, 0.5],
          [10, 0.9],
          [11, 0.5],
          [14, 0.6],
        ],
        snare: [
          [4, 1],
          [12, 1],
          [7, 0.25],
          [15, 0.4],
        ],
        taiko: [
          [0, 1],
          [3, 0.7],
          [6, 0.8],
          [8, 0.9],
          [11, 0.7],
          [14, 0.8],
        ],
        hat: pulse(1, 0.6, 0.3),
        clap: [
          [4, 0.6],
          [12, 0.6],
        ],
        open: [
          [6, 0.35],
          [14, 0.45],
        ],
        rim: [
          [2, 0.3],
          [9, 0.25],
          [13, 0.3],
        ],
      },
    },
    bass: {
      1: [
        [0, 0, 1, 3],
        [3, 0, 0.6, 1.5],
        [10, 0, 0.85, 4],
      ],
      2: [
        [0, 0, 1, 2.5],
        [3, 0, 0.65, 1.5],
        [6, 0, 0.6, 1.5],
        [10, 0, 0.9, 3],
        [14, -2, 0.6, 1.5],
      ],
      3: [
        [0, 0, 1, 1.5],
        [2, 0, 0.6, 0.8],
        [3, 0, 0.7, 1.5],
        [6, 0, 0.7, 1.5],
        [8, 12, 0.6, 1.5],
        [10, 0, 0.95, 1.5],
        [11, 0, 0.6, 0.8],
        [14, -2, 0.7, 1.5],
      ],
    },
    ostinato: {
      1: { steps: range(0, 16, 2), shape: [12, 12, 15, 12], length: 1 },
      2: { steps: range(0, 16), shape: [12, 12, 15, 12], length: 0.8 },
      3: {
        steps: range(0, 16),
        shape: [12, 12, 15, 12, 12, 12, 19, 17],
        length: 0.8,
      },
    },
    stabs: { 1: null, 2: [0, 10], 3: [0, 3, 6, 10] },
    fill: [
      ["taiko", 8, 0.8],
      ["taiko", 10, 0.85],
      ["snare", 12, 0.5],
      ["snare", 13, 0.6],
      ["snare", 14, 0.75],
      ["snare", 15, 0.9],
      ["taiko", 14, 1],
    ],
  },
  rattlers: {
    tempo: 140,
    swing: 0.04,
    drums: {
      1: {
        kick: [
          [0, 1],
          [10, 0.9],
        ],
        snare: [
          [4, 1],
          [12, 1],
          [15, 0.25],
        ],
        hat: offbeats(0.6),
      },
      2: {
        kick: [
          [0, 1],
          [2, 0.6],
          [10, 0.9],
        ],
        snare: [
          [4, 1],
          [7, 0.25],
          [9, 0.2],
          [12, 1],
          [15, 0.3],
        ],
        hat: pulse(2, 0.5, 0.65),
        open: [[14, 0.5]],
        shaker: range(1, 16, 2).map((s) => [s, 0.35] as const),
      },
      3: {
        kick: [
          [0, 1],
          [2, 0.7],
          [10, 0.9],
          [11, 0.6],
        ],
        snare: [
          [4, 1],
          [7, 0.3],
          [9, 0.25],
          [12, 1],
          [14, 0.3],
          [15, 0.4],
        ],
        clap: [
          [4, 0.7],
          [12, 0.7],
        ],
        hat: pulse(1, 0.55, 0.4),
        open: [[6, 0.45]],
        shaker: range(1, 16, 2).map((s) => [s, 0.4] as const),
        tom: [
          [13, 0.5],
          [14, 0.6],
        ],
      },
    },
    bass: {
      1: [
        [0, 0, 1, 6],
        [10, 0, 0.9, 5],
      ],
      2: [
        [0, 0, 1, 2],
        [2, 0, 0.7, 4],
        [10, 0, 0.9, 3],
        [13, 6, 0.6, 2],
      ],
      3: [
        [0, 0, 1, 2],
        [2, 0, 0.7, 1.5],
        [4, 12, 0.6, 1.5],
        [6, 0, 0.7, 1.5],
        [10, 0, 0.95, 1.5],
        [11, 0, 0.6, 1],
        [12, 7, 0.7, 1.5],
        [14, 6, 0.7, 1.5],
      ],
    },
    ostinato: {
      1: null,
      2: { steps: [0, 2, 3, 6, 8, 10, 11, 14], shape: [0, 0, 7, 0], length: 1 },
      3: {
        steps: [0, 1, 2, 3, 6, 7, 8, 10, 11, 14, 15],
        shape: [0, 0, 7, 0, 6, 0],
        length: 0.8,
      },
    },
    stabs: { 1: [0, 10], 2: [0, 10], 3: [0, 6, 10] },
    fill: [
      ["snare", 8, 0.5],
      ["snare", 10, 0.6],
      ["snare", 11, 0.5],
      ["snare", 12, 0.8],
      ["snare", 13, 0.6],
      ["tom", 14, 0.9, 7],
      ["tom", 15, 1, 0],
    ],
  },
  quiet: {
    tempo: 108,
    swing: 0.08,
    drums: {
      1: {
        kick: pulse(4, 0.9, 0.9),
        hat: [
          ...offbeats(0.65),
          ...[3, 7, 11, 15].map((s) => [s, 0.15] as const),
        ],
        rim: [
          [7, 0.3],
          [13, 0.25],
        ],
      },
      2: {
        kick: pulse(4, 0.95, 0.95),
        clap: [
          [4, 0.7],
          [12, 0.7],
        ],
        hat: [
          ...offbeats(0.55),
          ...[1, 3, 5, 7, 9, 11, 13, 15].map(
            (s) => [s, s % 4 === 3 ? 0.18 : 0.1] as const
          ),
        ],
        rim: [
          [3, 0.3],
          [6, 0.25],
          [11, 0.3],
        ],
        shaker: [
          [4, 0.25],
          [12, 0.25],
        ],
      },
      3: {
        kick: [...pulse(4, 1, 1), [14, 0.45]],
        clap: [
          [4, 0.8],
          [12, 0.8],
          [15, 0.3],
        ],
        hat: pulse(1, 0.2, 0.3),
        open: offbeats(0.5),
        rim: [
          [3, 0.35],
          [6, 0.3],
          [11, 0.35],
        ],
        tom: [
          [7, 0.45],
          [15, 0.5],
        ],
        shaker: range(0, 16, 2).map((s) => [s, 0.3] as const),
      },
    },
    bass: {
      // Up an octave, between the kicks, where a phone can play it.
      1: [2, 6, 10, 14].map((s) => [s, 12, 0.85, 1.2] as const),
      2: [2, 3, 6, 10, 11, 14].map(
        (s) => [s, 12, s % 4 === 2 ? 0.9 : 0.5, 0.9] as const
      ),
      3: [1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15].map(
        (s) => [s, s === 15 ? 13 : 12, s % 4 === 2 ? 0.95 : 0.55, 0.8] as const
      ),
    },
    ostinato: {
      1: { steps: [3, 11], shape: [12, 13], length: 1.5 },
      2: { steps: [3, 6, 11, 14], shape: [12, 13, 12, 18], length: 1.2 },
      3: { steps: range(0, 16, 3), shape: [12, 13, 19, 12, 18], length: 1 },
    },
    stabs: { 1: null, 2: null, 3: null },
    fill: [
      ["clap", 12, 0.5],
      ["clap", 13, 0.55],
      ["clap", 14, 0.65],
      ["clap", 15, 0.8],
      ["tom", 14, 0.6, -5],
    ],
  },
  overwatch: {
    tempo: 100,
    swing: 0,
    drums: {
      1: {
        kick: [
          [0, 1],
          [7, 0.5],
          [8, 0.9],
        ],
        snare: [
          [4, 1],
          [12, 1],
        ],
        hat: pulse(2, 0.4, 0.6),
      },
      2: {
        kick: [
          [0, 1],
          [3, 0.5],
          [8, 0.9],
          [10, 0.6],
        ],
        snare: [
          [4, 1],
          [12, 1],
        ],
        clap: [
          [4, 0.5],
          [12, 0.5],
        ],
        hat: pulse(1, 0.55, 0.3),
        open: [[14, 0.45]],
      },
      3: {
        kick: [
          [0, 1],
          [4, 0.8],
          [8, 0.95],
          [12, 0.8],
          [14, 0.5],
        ],
        snare: [
          [4, 1],
          [12, 1],
          [15, 0.35],
        ],
        clap: [
          [4, 0.6],
          [12, 0.6],
        ],
        hat: pulse(1, 0.6, 0.35),
        open: [
          [6, 0.4],
          [14, 0.5],
        ],
        tom: [
          [11, 0.5],
          [13, 0.55],
        ],
        shaker: range(1, 16, 2).map((s) => [s, 0.3] as const),
      },
    },
    bass: {
      1: range(0, 16, 2).map(
        (s) => [s, s % 4 === 2 ? 12 : 0, s % 8 === 0 ? 1 : 0.7, 1.6] as const
      ),
      2: [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15].map(
        (s) => [s, 0, s % 4 === 0 ? 1 : 0.65, 0.85] as const
      ),
      3: range(0, 16).map(
        (s) => [s, s % 2 === 1 ? 12 : 0, s % 4 === 0 ? 1 : 0.65, 0.85] as const
      ),
    },
    ostinato: {
      1: { steps: range(0, 16, 2), shape: [12, 19, 24, 15], length: 1.5 },
      2: { steps: range(0, 16), shape: [12, 19, 24, 15, 24, 19], length: 0.9 },
      3: {
        steps: range(0, 16),
        shape: [12, 19, 24, 27, 31, 27, 24, 19],
        length: 0.9,
      },
    },
    stabs: { 1: null, 2: null, 3: null },
    fill: [
      ["tom", 10, 0.7, 12],
      ["tom", 11, 0.75, 9],
      ["tom", 12, 0.8, 7],
      ["tom", 13, 0.85, 3],
      ["tom", 14, 0.9, 0],
      ["snare", 15, 0.8],
    ],
  },
};

/** The hangar: laid back, swung, the beat of a crew between shifts. */
export const MENU_GROOVE = {
  tempo: 76,
  swing: 0.14,
  drums: {
    kick: [
      [0, 0.85],
      [7, 0.4],
      [10, 0.7],
    ],
    snare: [
      [4, 0.45],
      [12, 0.5],
    ],
    hat: range(0, 16, 2).map((s) => [s, s % 4 === 2 ? 0.4 : 0.22] as const),
    shaker: [
      [7, 0.25],
      [15, 0.3],
    ],
  } satisfies DrumBar,
  bass: [
    [0, 0, 0.9, 5],
    [7, 0, 0.4, 2],
    [10, 7, 0.6, 4],
  ] as BassLine,
};

/** How much a fight leans forward as it burns, in beats a minute. */
export const LEAN: Record<Level, number> = { 1: 0, 2: 2, 3: 4 };
