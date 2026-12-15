import type { FactionId } from "@/lib/hardpoint/battle/types";

/**
 * Hardpoint's score (0.34.0): dark synthwave with a gothic edge. One loop of
 * sixteen bars that gains layers as a battle turns ugly. Pure data: `barOf`
 * says what sounds in a bar, `scorePlayer.ts` plays it. The layers share a
 * clock, so moving between moods never restarts the music.
 */
export type ScoreMood = "menu" | "battle" | "burning" | "desperate";

export type Instrument =
  | "organ"
  | "bell"
  | "bass"
  | "arp"
  | "stab"
  | "lead"
  | "kick"
  | "snare"
  | "clap"
  | "ghost"
  | "tom"
  | "hat"
  | "open"
  | "crash"
  | "boom";

export interface ScoreNote {
  instrument: Instrument;
  /** Sixteenths from the start of the bar; a roll falls between them. */
  at: number;
  /** Length in sixteenths. */
  length: number;
  /** Hz; 0 for drums. */
  freq: number;
  /** 0 to 1, within its instrument. */
  level: number;
}

export const TEMPO = 116;
export const STEPS = 16;
export const LOOP_BARS = 16;
export const STEP_SECONDS = 60 / TEMPO / 4;

/** Each commander's faction sets the key, so every fight has its own. */
const KEY: Record<FactionId, number> = {
  brass: 38,
  rattlers: 40,
  quiet: 37,
  overwatch: 41,
};

interface Chord {
  /** Semitones over the key. */
  root: number;
  third: 3 | 4;
}
const i: Chord = { root: 0, third: 3 };
const VI: Chord = { root: -4, third: 4 };
const VII: Chord = { root: -2, third: 4 };
const iv: Chord = { root: 5, third: 3 };
/** One semitone over home: the horror chord. */
const bII: Chord = { root: 1, third: 4 };
const V: Chord = { root: -5, third: 4 };

const CHORDS: readonly Chord[] = [
  ...[i, i, VI, VII],
  ...[i, i, bII, V],
  ...[i, i, VI, VII],
  ...[iv, VI, bII, V],
];

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

const FIGHT: readonly Instrument[] = [
  "organ",
  "bass",
  "kick",
  "snare",
  "hat",
  "crash",
  "boom",
];
const LAYERS: Record<ScoreMood, readonly Instrument[]> = {
  menu: ["organ", "bell"],
  battle: FIGHT,
  burning: [...FIGHT, "clap", "ghost", "open", "tom", "arp", "stab"],
  desperate: [...FIGHT, "clap", "ghost", "open", "tom", "arp", "stab", "lead"],
};

interface Groove {
  kick: readonly number[];
  snare: readonly number[];
  /** Quiet snares between the beats: what makes it swing. */
  ghost: readonly number[];
  /** Closed hats, as [step, level]. */
  hat: readonly (readonly [number, number])[];
  open: readonly number[];
  tom: readonly number[];
}

const eighths = [0, 2, 4, 6, 8, 10, 12, 14].map(
  (step) => [step, step % 4 === 2 ? 1 : 0.5] as const
);
const sixteenths = Array.from(
  { length: STEPS },
  (_, step) => [step, step % 4 === 2 ? 1 : step % 2 === 0 ? 0.6 : 0.35] as const
);

/** Every faction has its own beat, as well as its own key. */
const GROOVES: Record<FactionId, Groove> = {
  // A war machine marching: four on the floor, and toms.
  brass: {
    kick: [0, 4, 8, 12],
    snare: [4, 12],
    ghost: [15],
    hat: eighths,
    open: [2, 6, 10, 14],
    tom: [3, 7, 11, 14, 15],
  },
  // A breakbeat, always falling forwards.
  rattlers: {
    kick: [0, 2, 10, 11],
    snare: [4, 12],
    ghost: [7, 9, 15],
    hat: eighths,
    open: [14],
    tom: [],
  },
  // Half time, with hats that skitter: something moving in the dark.
  quiet: {
    kick: [0, 3, 10],
    snare: [8],
    ghost: [13],
    hat: [
      ...sixteenths.slice(0, 13),
      [13, 0.5],
      [13.5, 0.4],
      [14, 0.7],
      [14.33, 0.5],
      [14.67, 0.5],
      [15, 0.8],
      [15.5, 0.6],
    ],
    open: [6],
    tom: [],
  },
  // Electro: cold, exact, syncopated.
  overwatch: {
    kick: [0, 3, 6, 10],
    snare: [4, 12],
    ghost: [],
    hat: sixteenths,
    open: [2, 10],
    tom: [13, 14],
  },
};

/** The stabs: the whole band hitting one chord, short. */
const STABS: readonly (readonly number[])[] = [
  [0, 3, 6],
  [],
  [0, 3, 6],
  [0, 3, 6, 10, 12],
];

/** The bass gallops: an octave jump where the bar turns over. */
const BASS: readonly (readonly [step: number, over: number, level: number])[] =
  [
    [0, 0, 1],
    [2, 0, 0.7],
    [3, 0, 0.6],
    [4, 0, 0.85],
    [6, 0, 0.7],
    [7, 0, 0.6],
    [8, 0, 1],
    [10, 0, 0.7],
    [11, 0, 0.6],
    [12, 12, 0.85],
    [14, 0, 0.7],
    [15, 7, 0.7],
  ];

/**
 * The theme, as [step, semitones over the key (two octaves up), length].
 * It climbs, falls back, then climbs further: the one you hum.
 */
const THEME: readonly (readonly (readonly [number, number, number])[])[] = [
  [
    [0, 24, 6],
    [6, 27, 2],
    [8, 31, 8],
  ],
  [
    [0, 30, 4],
    [4, 31, 4],
    [8, 27, 8],
  ],
  [
    [0, 24, 6],
    [6, 27, 2],
    [8, 32, 8],
  ],
  [
    [0, 31, 4],
    [4, 29, 4],
    [8, 26, 8],
  ],
  [
    [0, 24, 6],
    [6, 27, 2],
    [8, 31, 8],
  ],
  [
    [0, 34, 6],
    [6, 32, 2],
    [8, 31, 8],
  ],
  [
    [0, 29, 8],
    [8, 32, 8],
  ],
  [
    [0, 31, 10],
    [12, 35, 4],
  ],
];

export interface BarOptions {
  /** The first bar of a harder mood: it lands with a crash. */
  isDrop?: boolean;
}

/** Everything that sounds in bar `bar` of the loop, in this mood and key. */
export function barOf(
  bar: number,
  mood: ScoreMood,
  faction: FactionId,
  { isDrop = false }: BarOptions = {}
): ScoreNote[] {
  const at = ((bar % LOOP_BARS) + LOOP_BARS) % LOOP_BARS;
  const key = KEY[faction];
  const chord = CHORDS[at];
  const root = key + chord.root;
  const layers = LAYERS[mood];
  const notes: ScoreNote[] = [];
  const add = (
    instrument: Instrument,
    step: number,
    length: number,
    midi: number | null,
    level: number
  ) => {
    if (layers.includes(instrument))
      notes.push({
        instrument,
        at: step,
        length,
        freq: midi === null ? 0 : hz(midi),
        level,
      });
  };

  for (const over of [0, 12, 12 + chord.third, 19, 24])
    add("organ", 0, STEPS, root + over, mood === "menu" ? 1 : 0.7);
  // A few notes falling through the dark, different on every other bar.
  const bells: readonly (readonly [number, number])[] =
    at % 2 === 0
      ? [
          [0, 36],
          [6, 31],
          [12, 24 + chord.third],
        ]
      : [
          [4, 36 + chord.third],
          [10, 31],
        ];
  for (const [step, over] of bells) add("bell", step, 6, root + over, 1);

  for (const [step, over, level] of BASS)
    add("bass", step, 0.95, root + over, level);
  const shape = [24, 31, 36, 24 + chord.third, 31, 36 + chord.third];
  for (let step = 0; step < STEPS; step += 1)
    add(
      "arp",
      step,
      0.9,
      root + shape[(step + at * 4) % shape.length],
      step % 4 === 0 ? 1 : 0.55
    );
  for (const step of STABS[at % STABS.length])
    for (const over of [12, 12 + chord.third, 19, 24])
      add("stab", step, 1.4, root + over, step === 0 ? 1 : 0.8);

  const groove = GROOVES[faction];
  const isLast = mood === "desperate";
  // At the end every beat gets a kick, on top of the faction's own.
  const kicks = isLast
    ? new Set([...groove.kick, 0, 4, 8, 12])
    : new Set(groove.kick);
  for (const step of kicks) add("kick", step, 2, null, step === 0 ? 1 : 0.9);
  for (const step of groove.snare) {
    add("snare", step, 3, null, 1);
    add("clap", step, 2, null, 1);
  }
  for (const step of groove.ghost) add("ghost", step, 1, null, 1);
  for (const [step, level] of groove.hat) add("hat", step, 1, null, level);
  if (isLast)
    for (const step of [1, 5, 9, 13])
      if (!groove.hat.some(([on]) => on === step))
        add("hat", step, 1, null, 0.35);
  for (const step of groove.open) add("open", step, 2, null, 1);
  for (const step of groove.tom)
    add("tom", step, 3, root + (step > 12 ? 7 : 12), 1);
  // A drum the size of a Walker's foot every fourth bar.
  if (at % 4 === 0 || isDrop) add("boom", 0, 8, null, 1);
  if (at % 8 === 0 || isDrop) add("crash", 0, 12, null, isDrop ? 1 : 0.6);
  // The fill: a roll that climbs into every eighth bar.
  if (at % 8 === 7)
    for (const [n, step] of [12.5, 13, 13.5, 14, 14.5, 15, 15.5].entries())
      add("snare", step, 1, null, 0.3 + n * 0.1);
  for (const [step, over, length] of THEME[at % THEME.length])
    add("lead", step, length, key + over, 1);
  return notes;
}
