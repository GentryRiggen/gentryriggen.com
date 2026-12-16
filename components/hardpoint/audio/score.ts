import type { FactionId } from "@/lib/hardpoint/battle/types";

/**
 * Hardpoint's score (0.43.2, "Getting her running"): slow and heavy, with a
 * low string that climbs. Somebody is fixing a Walker, and she is getting
 * better. One loop of sixteen bars that gains layers as a battle turns
 * ugly. Pure data: `barOf` says what sounds in a bar, `scorePlayer.ts`
 * plays it. The layers share a clock, so moving between moods never
 * restarts the music.
 */
export type ScoreMood = "menu" | "battle" | "burning" | "desperate";

export type Instrument =
  | "organ"
  | "bell"
  | "anvil"
  | "cello"
  | "bass"
  | "arp"
  | "kick"
  | "snare"
  | "tom"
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

/** Beats a minute. It leans forward as a battle heats up, and only a little. */
export const TEMPO: Record<ScoreMood, number> = {
  menu: 80,
  battle: 80,
  burning: 83,
  desperate: 86,
};
export const STEPS = 16;
export const LOOP_BARS = 16;

/** How long a sixteenth lasts at `tempo`. */
export function stepSeconds(tempo: number): number {
  return 60 / tempo / 4;
}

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
const III: Chord = { root: 3, third: 4 };
const iv: Chord = { root: 5, third: 3 };
const VI: Chord = { root: -4, third: 4 };
const VII: Chord = { root: -2, third: 4 };

/** Two bars each: it sinks, then climbs a little further each time. */
const CHORDS: readonly Chord[] = [
  ...[i, i, VI, VI],
  ...[III, III, VII, VII],
  ...[iv, iv, VI, VI],
  ...[VII, VII, i, i],
];

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

const FIGHT: readonly Instrument[] = [
  "organ",
  "bass",
  "kick",
  "anvil",
  "cello",
];
const LAYERS: Record<ScoreMood, readonly Instrument[]> = {
  menu: ["organ", "bell", "anvil"],
  battle: FIGHT,
  burning: [...FIGHT, "boom", "tom", "snare"],
  desperate: [...FIGHT, "boom", "tom", "snare", "hat", "arp"],
};

interface Groove {
  kick: readonly number[];
  /** Hats, as [step, level]. */
  hat: readonly (readonly [number, number])[];
  tom: readonly number[];
}

const quarters = [0, 4, 8, 12].map(
  (step) => [step, step === 8 ? 1 : 0.6] as const
);
const eighths = [0, 2, 4, 6, 8, 10, 12, 14].map(
  (step) => [step, step % 4 === 2 ? 1 : 0.5] as const
);

/** Every faction has its own beat, as well as its own key: all half time. */
const GROOVES: Record<FactionId, Groove> = {
  // A machine that will not stop: a piston, down and up.
  brass: { kick: [0, 8], hat: quarters, tom: [12, 14] },
  // It stumbles and catches itself.
  rattlers: { kick: [0, 6, 10], hat: quarters, tom: [3, 14] },
  // Almost nothing there.
  quiet: { kick: [0, 11], hat: [[14, 0.7]], tom: [7] },
  // A clock.
  overwatch: { kick: [0, 7, 8], hat: eighths, tom: [13] },
};

/** A bass line, as [step, semitones over the root, level, length]. */
type BassLine = readonly (readonly [number, number, number, number])[];
/** The bass trudges: one heavy step, then a drag. */
const TRUDGE: BassLine = [
  [0, 0, 1, 5],
  [6, 0, 0.6, 1.5],
  [8, 0, 0.85, 5],
  [14, -2, 0.5, 1.6],
];
/** Four steady steps: pushing on, never running. */
const WALK: BassLine = [
  [0, 0, 1, 3],
  [4, 0, 0.6, 2.5],
  [8, 0, 0.85, 3],
  [12, 0, 0.6, 2],
  [14, -2, 0.4, 1.5],
];

/**
 * The tune, on the low string, as [step, semitones over the key, length]:
 * it gets up, settles, then gets up higher. The one you hum.
 */
const TUNE: readonly (readonly (readonly [number, number, number])[])[] = [
  [
    [0, 12, 12],
    [12, 14, 4],
  ],
  [[0, 15, 16]],
  [
    [0, 15, 8],
    [8, 12, 8],
  ],
  [[0, 12, 16]],
  [
    [0, 15, 8],
    [8, 17, 8],
  ],
  [[0, 19, 16]],
  [
    [0, 17, 12],
    [12, 15, 4],
  ],
  [[0, 14, 16]],
  [
    [0, 17, 8],
    [8, 20, 8],
  ],
  [[0, 20, 16]],
  [
    [0, 20, 12],
    [12, 19, 4],
  ],
  [[0, 15, 16]],
  [
    [0, 17, 8],
    [8, 19, 8],
  ],
  [[0, 22, 16]],
  [[0, 19, 16]],
  [
    [0, 19, 8],
    [8, 12, 8],
  ],
];
/** How hard the string is bowed. */
const BOW: Record<ScoreMood, number> = {
  menu: 0,
  battle: 0.6,
  burning: 0.8,
  desperate: 1,
};

export interface BarOptions {
  /** The first bar of a harder mood: it lands with a boom. */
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
  const bells: readonly (readonly [number, number, number])[] =
    at % 2 === 0
      ? [
          [0, 24, 0.8],
          [6, 19, 0.45],
          [12, 12 + chord.third, 0.45],
        ]
      : [
          [4, 24 + chord.third, 0.8],
          [10, 19, 0.45],
        ];
  for (const [step, over, level] of bells)
    add("bell", step, 8, root + over, level);
  // Someone is still working on her, a long way off.
  if (at % 2 === 1) add("anvil", 12, 2, root + 24, 1);
  if (at % 4 === 3) add("anvil", 14, 2, root + 24, 0.5);
  for (const [step, over, length] of TUNE[at])
    add("cello", step, length, key + over, BOW[mood]);

  for (const [step, over, level, length] of mood === "desperate"
    ? WALK
    : TRUDGE)
    add("bass", step, length, root + over, level);
  const shape = [12, 19, 24, 12 + chord.third];
  for (let step = 0; step < STEPS; step += 2)
    add(
      "arp",
      step,
      0.9,
      root + shape[(step + at * 4) % shape.length],
      step % 4 === 0 ? 1 : 0.55
    );

  const groove = GROOVES[faction];
  const kicks = new Set(
    mood === "desperate" ? [...groove.kick, 4, 12] : groove.kick
  );
  for (const step of kicks) add("kick", step, 2, null, step === 0 ? 1 : 0.9);
  add("snare", 8, 3, null, 0.6);
  for (const [step, level] of groove.hat) add("hat", step, 1, null, level);
  for (const step of groove.tom)
    add("tom", step, 3, root + (step > 12 ? 7 : 12), 1);
  // A drum the size of a Walker's foot every fourth bar.
  if (at % 4 === 0 || isDrop) add("boom", 0, 8, null, 1);
  return notes;
}
