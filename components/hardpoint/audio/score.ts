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
  | "lead"
  | "kick"
  | "snare"
  | "hat"
  | "boom";

export interface ScoreNote {
  instrument: Instrument;
  /** Sixteenths from the start of the bar. */
  at: number;
  /** Length in sixteenths. */
  length: number;
  /** Hz; 0 for drums. */
  freq: number;
  /** 0 to 1, within its instrument. */
  level: number;
}

export const TEMPO = 108;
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

const LAYERS: Record<ScoreMood, readonly Instrument[]> = {
  menu: ["organ", "bell"],
  battle: ["organ", "bass", "hat", "boom"],
  burning: ["organ", "bass", "hat", "boom", "kick", "snare", "arp"],
  desperate: ["organ", "bass", "hat", "boom", "kick", "snare", "arp", "lead"],
};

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

/** Everything that sounds in bar `bar` of the loop, in this mood and key. */
export function barOf(
  bar: number,
  mood: ScoreMood,
  faction: FactionId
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
  for (const step of [0, 4, 8, 12]) add("kick", step, 2, null, 1);
  for (const step of [4, 12]) add("snare", step, 3, null, 1);
  for (let step = 0; step < STEPS; step += 2)
    add("hat", step, 1, null, step % 4 === 2 ? 1 : 0.4);
  // A drum the size of a Walker's foot, and a fill into every eighth bar.
  if (at % 4 === 0) add("boom", 0, 8, null, 1);
  if (at % 8 === 7)
    for (const step of [13, 14, 15])
      add("snare", step, 1, null, 0.45 + (step - 13) * 0.2);
  for (const [step, over, length] of THEME[at % THEME.length])
    add("lead", step, length, key + over, 1);
  return notes;
}
