import type { Drum, Voice } from "./instruments";
import { type PieceId, PIECES } from "./tunes";
import type { SoundId } from "./types";

/**
 * The noises with notes in them, played by the band in the key it is in. In a
 * minor key they are in the major that shares its notes: good news is bright.
 */
export type Sting = Extract<
  SoundId,
  | "goal"
  | "awake"
  | "find"
  | "held"
  | "over"
  | "best"
  | "won"
  | "lost"
  | "rank"
  | "granted"
>;

export interface StingNote {
  voice: Voice | Drum;
  midi: number;
  /** Seconds. */
  at: number;
  long: number;
  level: number;
  pan?: number;
}

export const homeOf = (id: PieceId): number => {
  const { tonic, isMinor } = PIECES[id];
  const home = tonic + (isMinor ? 3 : 0);
  // Between D4 and C#5, whatever the key.
  return 62 + ((((home - 62) % 12) + 12) % 12);
};

type Write = (home: number) => StingNote[];

const run = (
  home: number,
  voice: Voice,
  steps: readonly number[],
  gap: number,
  level: number,
  at = 0,
  long = 1.2
): StingNote[] =>
  steps.map((step, i) => ({
    voice,
    midi: home + step,
    at: at + i * gap,
    long,
    level: level * (0.8 + (0.2 * i) / steps.length),
    pan: -0.3 + (0.6 * i) / steps.length,
  }));

const chord = (
  home: number,
  voice: Voice,
  steps: readonly number[],
  at: number,
  long: number,
  level: number
): StingNote[] =>
  steps.map((step) => ({ voice, midi: home + step, at, long, level }));

const beat = (
  voice: Drum,
  times: readonly number[],
  level: number,
  midi = 45
): StingNote[] => times.map((at) => ({ voice, midi, at, long: 1, level }));

const goal =
  (steps: readonly number[]): Write =>
  (home) => [
    ...run(home, "harp", steps, 0.095, 0.8),
    ...run(home, "marimba", steps, 0.095, 0.55),
    ...chord(
      home,
      "kalimba",
      [12, 19, 24],
      steps.length * 0.095 + 0.04,
      1.4,
      0.5
    ),
    ...chord(home, "horn", [0, 7], steps.length * 0.095 + 0.04, 0.8, 0.28),
    {
      voice: "bass",
      midi: home - 24,
      at: steps.length * 0.095,
      long: 1,
      level: 0.5,
    },
  ];

/** A tune, a cymbal, and the whole band on the last chord. */
const triumph =
  (
    tune: readonly (readonly [step: number, at: number, long: number])[],
    end: number
  ): Write =>
  (home) => [
    ...run(home, "harp", [-12, -5, 0, 4, 7, 12, 16, 19, 24], 0.045, 0.5),
    ...tune.flatMap(([step, at, long]): StingNote[] => [
      { voice: "horn", midi: home + step, at, long, level: 0.75 },
      { voice: "marimba", midi: home + step + 12, at, long: 1, level: 0.5 },
      { voice: "piano", midi: home + step + 12, at, long: 1, level: 0.6 },
    ]),
    ...chord(home, "strings", [0, 4, 7, 12], end, 1.4, 0.36),
    ...chord(home, "piano", [-12, -5, 4, 7], end, 1.8, 0.5),
    ...run(home, "harp", [12, 16, 19, 24, 28, 31], 0.07, 0.55, end + 0.05),
    { voice: "bass", midi: home - 24, at: end, long: 1.5, level: 0.7 },
    ...beat("big", [0, end - 0.36, end - 0.18, end], 0.75),
    ...beat("crash", [end], 0.6),
  ];

const find =
  (steps: readonly number[]): Write =>
  (home) => [
    ...chord(home, "pad", [0, 7, 11], 0, 2.4, 0.7),
    ...run(home, "harp", steps, 0.13, 0.75),
    ...run(home, "kalimba", steps, 0.13, 0.4, 0.065),
    {
      voice: "whistle",
      midi: home + 14,
      at: steps.length * 0.13,
      long: 0.4,
      level: 0.35,
    },
    {
      voice: "whistle",
      midi: home + 19,
      at: steps.length * 0.13 + 0.38,
      long: 1.2,
      level: 0.45,
    },
    { voice: "swell", midi: 60, at: 0, long: 1.7, level: 0.16 },
  ];

const held =
  (steps: readonly number[]): Write =>
  (home) => {
    const times = [0, 0.16, 0.32, 0.56];
    return [
      ...times.flatMap((at, i): StingNote[] => {
        const long = i === 3 ? 0.9 : 0.13;
        return [
          ...chord(
            home,
            "horn",
            [steps[i], steps[i] + (i === 3 ? 4 : 5)],
            at,
            long,
            0.6
          ),
          {
            voice: "marimba",
            midi: home + steps[i] + 12,
            at,
            long: 1,
            level: 0.65,
          },
          {
            voice: "marimba",
            midi: home + steps[i] + 16,
            at,
            long: 1,
            level: 0.4,
          },
          { voice: "bass", midi: home - 24, at, long: 0.3, level: 0.6 },
        ];
      }),
      ...beat("big", [0, 0.32, 0.56], 0.7),
      ...beat("tamb", [0.56, 0.72, 0.88, 1.04, 1.2, 1.36], 0.5),
      ...beat("snare", [0.16, 0.56], 0.45),
      ...beat("crash", [0.56], 0.45),
      ...run(home, "harp", [12, 16, 19, 24, 28], 0.06, 0.5, 0.6),
    ];
  };

/** Down it goes, and then one last cheeky note: try again. */
const over =
  (steps: readonly number[], last: number): Write =>
  (home) => [
    ...steps.flatMap((step, i): StingNote[] => [
      {
        voice: "horn",
        midi: home - 12 + step,
        at: 0.5 + i * 0.24,
        long: i === steps.length - 1 ? 0.6 : 0.2,
        level: 0.55,
      },
      {
        voice: "pizz",
        midi: home + step,
        at: 0.5 + i * 0.24,
        long: 0.5,
        level: 0.7,
      },
    ]),
    { voice: "marimba", midi: home + 12 + last, at: 1.75, long: 1, level: 0.6 },
    { voice: "pizz", midi: home + last, at: 1.75, long: 0.5, level: 0.6 },
    ...beat("rim", [1.6, 1.75], 0.4),
  ];

/** Under the drops as they fall: warm, and out of their way. */
const won =
  (steps: readonly number[]): Write =>
  (home) => [
    ...chord(home, "strings", [-5, 0, 4], 0, 1.7, 0.4),
    ...run(home, "harp", steps, 0.11, 0.6, 0.02),
    ...chord(home, "horn", [0, 7], 0.44, 1, 0.3),
    { voice: "bass", midi: home - 24, at: 0, long: 1.4, level: 0.55 },
  ];

/**
 * The town is something it wasn't: the town band's own fanfare. One horn and a
 * drum for a hamlet; each rank brings a player more and a longer tune.
 */
const fanfare =
  (rank: 1 | 2 | 3 | 4 | 5): Write =>
  (home) => {
    const tune = (
      [
        [0, 0, 0.14],
        [0, 0.17, 0.14],
        [7, 0.34, 0.3],
        [4, 0.68, 0.14],
        [7, 0.85, 0.14],
        [9, 1.02, 0.14],
        [11, 1.19, 0.14],
      ] as const
    ).slice(0, rank < 3 ? 3 : rank < 5 ? 5 : 7);
    const [, last, long] = tune[tune.length - 1];
    const end = last + long + 0.04;
    const loud = 0.5 + 0.05 * rank;
    return [
      ...tune.flatMap(([step, at, holds]): StingNote[] => [
        { voice: "horn", midi: home + step, at, long: holds, level: loud },
        {
          voice: "marimba",
          midi: home + step + 12,
          at,
          long: 1,
          level: loud * 0.7,
        },
        ...(rank > 1
          ? [
              {
                voice: "horn" as const,
                midi: home + step - 5,
                at,
                long: holds,
                level: loud * 0.5,
              },
            ]
          : []),
      ]),
      ...chord(home, "horn", [4, 7, 12], end, 1.1, loud * 0.75),
      ...(rank > 1
        ? run(home, "harp", [12, 16, 19, 24, 28], 0.07, 0.5, end + 0.04)
        : []),
      ...(rank > 2
        ? chord(home, "strings", [0, 4, 7, 12], end, 1.3, 0.34)
        : []),
      ...(rank > 3
        ? chord(home, "piano", [-12, -5, 4, 7], end, 1.6, 0.45)
        : []),
      { voice: "bass", midi: home - 24, at: end, long: 1.2, level: 0.6 },
      ...beat("big", rank > 2 ? [0, last, end] : [0, end], 0.6),
      ...beat("snare", rank > 3 ? [end - 0.24, end - 0.12, end] : [end], 0.4),
      ...(rank > 2 ? beat("crash", [end], 0.35 + 0.05 * rank) : []),
      ...(rank > 4
        ? beat(
            "tamb",
            [0.2, 0.4, 0.6, 0.8, 1].map((one) => end + one),
            0.45
          )
        : []),
    ];
  };

/** What they asked for: a skip and a bow. */
const granted =
  (steps: readonly number[]): Write =>
  (home) => [
    ...run(home, "pizz", steps, 0.13, 0.7, 0, 0.4),
    ...run(home + 12, "marimba", steps, 0.13, 0.5),
    ...chord(home, "kalimba", [12, 16, 19], steps.length * 0.13, 1.3, 0.45),
    {
      voice: "whistle",
      midi: home + 19,
      at: steps.length * 0.13,
      long: 0.5,
      level: 0.35,
    },
    {
      voice: "bass",
      midi: home - 24,
      at: steps.length * 0.13,
      long: 0.8,
      level: 0.5,
    },
  ];

/** Two notes and a shrug. */
const lost =
  (first: number, then: number): Write =>
  (home) => [
    { voice: "pizz", midi: home + first, at: 0.02, long: 0.4, level: 0.5 },
    { voice: "pizz", midi: home + then, at: 0.27, long: 0.6, level: 0.5 },
    { voice: "marimba", midi: home + first, at: 0.02, long: 0.4, level: 0.25 },
    { voice: "marimba", midi: home + then, at: 0.27, long: 0.8, level: 0.3 },
    { voice: "bass", midi: home - 24 + then, at: 0.27, long: 0.7, level: 0.4 },
  ];

export const STINGS: Record<Sting, readonly Write[]> = {
  goal: [
    goal([0, 4, 7, 12]),
    goal([7, 4, 7, 9, 12]),
    goal([0, 7, 4, 12]),
    goal([4, 7, 9, 12]),
  ],
  awake: [
    triumph(
      [
        [0, 0.36, 0.16],
        [0, 0.54, 0.16],
        [4, 0.72, 0.34],
        [7, 1.08, 0.34],
        [9, 1.44, 0.16],
        [7, 1.62, 0.16],
        [12, 1.8, 1.4],
      ],
      1.8
    ),
    triumph(
      [
        [7, 0.36, 0.34],
        [4, 0.72, 0.16],
        [7, 0.9, 0.16],
        [12, 1.08, 0.5],
        [11, 1.62, 0.16],
        [12, 1.8, 1.4],
      ],
      1.8
    ),
  ],
  // A sharp fourth: that is what wonder sounds like.
  find: [
    find([0, 7, 11, 14, 18, 19]),
    find([0, 4, 11, 14, 16, 18]),
    find([-5, 2, 7, 11, 18, 23]),
  ],
  held: [held([0, 0, 4, 7]), held([7, 4, 7, 12]), held([4, 4, 7, 12])],
  over: [over([7, 5, 4, 0], 7), over([9, 7, 4, 2], 7), over([4, 7, 2, 0], 12)],
  best: [
    triumph(
      [
        [0, 0.3, 0.14],
        [4, 0.45, 0.14],
        [7, 0.6, 0.14],
        [12, 0.75, 0.4],
        [9, 1.2, 0.14],
        [12, 1.35, 0.14],
        [14, 1.5, 0.4],
        [16, 1.95, 1.4],
      ],
      1.95
    ),
  ],
  won: [won([0, 4, 7, 12, 16]), won([-5, 0, 7, 9, 12]), won([0, 7, 4, 9, 12])],
  lost: [lost(4, 1), lost(7, 3), lost(2, -1)],
  // One for each rank, hamlet first: not any of them, but the one.
  rank: [fanfare(1), fanfare(2), fanfare(3), fanfare(4), fanfare(5)],
  granted: [
    granted([0, 4, 7, 4, 9]),
    granted([7, 4, 0, 7]),
    granted([0, 2, 4, 7]),
  ],
};
export const isSting = (id: SoundId): id is Sting => id in STINGS;
