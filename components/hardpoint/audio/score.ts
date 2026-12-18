import type { FactionId } from "@/lib/hardpoint/battle/types";
import {
  majorOf,
  type Motif,
  motifBar,
  MOTIFS,
  type MotifVoice,
} from "./motifs";

/**
 * Hardpoint's score. 0.43.2 set the sound ("Getting her running": slow and
 * heavy, a low string that climbs, somebody fixing a Walker a long way
 * off); 0.64.0 gave it a shape. Pure data: what sounds in each bar of each
 * piece, and the short phrases the game cues. `conductor.ts` decides when,
 * `scorePlayer.ts` plays it.
 *
 * - The hangar (menu): its own slow piece in your faction's key, your
 *   theme on a music box, the anvil still going.
 * - An arrival: the commander's theme, then a held chord that waits for
 *   Fight, however long you watch.
 * - A battle: 32 bars in four sections. Their theme, then yours; the
 *   climbing tune; both themes again, higher; the tune's top half. It
 *   gains layers as a Walker breaks.
 * - A result: your theme turned major for a win, theirs slow and low for a
 *   loss.
 */
export type ScoreMood = "menu" | "battle" | "burning" | "desperate";

/** What is playing: each starts on its own bar line. */
export type Piece = "menu" | "arrival" | "battle" | "victory" | "defeat";

/** Who is hurting more, once a Walker is badly damaged. */
export type Edge = "you" | "them" | null;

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
  | "boom"
  | "timpani"
  | "heart"
  | "riser"
  | MotifVoice;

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
  /** Left (-1) to right (1); the middle if missing. */
  pan?: number;
}

/** Beats a minute. It leans forward as a battle heats up, and only a little. */
export const TEMPO: Record<ScoreMood, number> = {
  menu: 72,
  battle: 80,
  burning: 83,
  desperate: 86,
};
/** A result is played a little broader than the fight. */
export const RESULT_TEMPO = 76;
export const STEPS = 16;
/** A battle's loop: four sections of eight bars. */
export const LOOP_BARS = 32;
export const SECTION_BARS = 8;
export const MENU_BARS = 16;
/** An arrival's opening (their theme); then it waits, two bars at a time. */
export const ARRIVAL_INTRO = 2;
/** A result's length, with a bar of air at the end. */
export const RESULT_BARS = 5;

/** How long a sixteenth lasts at `tempo`. */
export function stepSeconds(tempo: number): number {
  return 60 / tempo / 4;
}

/** Each faction sets a key: a fight is in the opponent's, the hangar yours. */
export const KEY: Record<FactionId, number> = {
  brass: 38,
  rattlers: 40,
  quiet: 37,
  overwatch: 41,
};

export interface Chord {
  /** Semitones over the key. */
  root: number;
  third: 3 | 4;
}
const i: Chord = { root: 0, third: 3 };
const I: Chord = { root: 0, third: 4 };
const III: Chord = { root: 3, third: 4 };
const iv: Chord = { root: 5, third: 3 };
const IV: Chord = { root: 5, third: 4 };
const V: Chord = { root: 7, third: 4 };
const VI: Chord = { root: -4, third: 4 };
const VII: Chord = { root: -2, third: 4 };

/** The themes' sections: they sit on the home chord, and turn home on V. */
const THEMES: readonly Chord[] = [i, i, VI, VII, i, i, iv, V];
/** The tune's: it sinks, then climbs a little further each time. */
const TUNE_CHORDS: readonly Chord[] = [
  ...[i, i, VI, VI],
  ...[III, III, VII, VII],
  ...[iv, iv, VI, VI],
  ...[VII, VII, i, i],
];
const BATTLE_CHORDS: readonly Chord[] = [
  ...THEMES,
  ...TUNE_CHORDS.slice(0, 8),
  ...THEMES,
  ...TUNE_CHORDS.slice(8),
];
const MENU_CHORDS: readonly Chord[] = [
  ...[i, i, VI, VI, III, III, VII, VII],
  ...[i, i, iv, iv, VI, VI, V, V],
];
const VICTORY_CHORDS: readonly Chord[] = [I, I, IV, I, I];
const DEFEAT_CHORDS: readonly Chord[] = [i, VII, VI, V, i];

const wrap = (bar: number, length: number) =>
  ((bar % length) + length) % length;

/** The chord under bar `bar` of a piece (a cue is tuned to it). */
export function chordOf(piece: Piece, bar: number): Chord {
  switch (piece) {
    case "menu":
      return MENU_CHORDS[wrap(bar, MENU_BARS)];
    case "arrival":
      return bar < ARRIVAL_INTRO ? i : V;
    case "battle":
      return BATTLE_CHORDS[wrap(bar, LOOP_BARS)];
    case "victory":
      return VICTORY_CHORDS[Math.min(bar, RESULT_BARS - 1)];
    case "defeat":
      return DEFEAT_CHORDS[Math.min(bar, RESULT_BARS - 1)];
  }
}

export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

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
/** Under the second time through the themes: long notes, a counter-line. */
const COUNTER: readonly (readonly (readonly [number, number, number])[])[] = [
  [[0, 15, 16]],
  [[0, 14, 16]],
  [[0, 12, 16]],
  [[0, 14, 16]],
  [[0, 15, 16]],
  [[0, 19, 16]],
  [
    [0, 17, 8],
    [8, 20, 8],
  ],
  [[0, 14, 16]],
];
/** The hangar's string, in its second half. */
const MENU_LINE: readonly number[] = [15, 12, 17, 20, 20, 15, 14, 19];

type Mood = Exclude<ScoreMood, "menu">;

const FIGHT: readonly string[] = [
  "organ",
  "bass",
  "kick",
  "anvil",
  "cello",
  "theme",
  "boom",
];
/** What plays at each mood. "theme" stands for the themes' own voices. */
const LAYERS: Record<Mood, readonly string[]> = {
  battle: FIGHT,
  burning: [...FIGHT, "tom", "snare", "heart"],
  desperate: [...FIGHT, "tom", "snare", "heart", "hat", "arp"],
};

/** How hard the string is bowed. */
const BOW: Record<Mood, number> = {
  battle: 0.6,
  burning: 0.8,
  desperate: 1,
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

/** Where things sit, left to right. */
const PAN = {
  theirs: 0.3,
  yours: -0.3,
  anvil: 0.55,
  bell: 0.4,
};

/** What makes a bar. */
export interface BarContext {
  /** Whose key: the opponent's in a fight, yours off it. */
  key: FactionId;
  /** Your faction: your theme. */
  own: FactionId;
  /** The first bar of a harder mood: it lands with a boom. */
  isDrop?: boolean;
  edge?: Edge;
}

type Add = (
  instrument: Instrument,
  step: number,
  length: number,
  midi: number | null,
  level: number,
  pan?: number
) => void;

function collect(allowed: (instrument: Instrument) => boolean): {
  notes: ScoreNote[];
  add: Add;
} {
  const notes: ScoreNote[] = [];
  const add: Add = (instrument, step, length, midi, level, pan) => {
    if (!allowed(instrument)) return;
    const note: ScoreNote = {
      instrument,
      at: step,
      length,
      freq: midi === null ? 0 : hz(midi),
      level,
    };
    if (pan !== undefined) note.pan = pan;
    notes.push(note);
  };
  return { notes, add };
}

/** A theme's half-bar played into a bar: `lift` semitones up, made major. */
function addTheme(
  add: Add,
  motif: Motif,
  half: 0 | 1,
  key: number,
  {
    lift = 0,
    level = 1,
    pan = 0,
    isMajor = false,
    slow = 1,
    from = 0,
    voice = motif.voice as Instrument,
  } = {}
) {
  for (const [at, over, length] of motifBar(motif, half))
    add(
      voice,
      from + at * slow,
      length * slow,
      key + 24 + lift + (isMajor ? majorOf(over) : over),
      level,
      pan
    );
}

/** A chord held on the organ for the bar: its root, octave, third, fifth. */
function addOrgan(add: Add, root: number, chord: Chord, level: number) {
  for (const over of [0, 12, 12 + chord.third, 19, 24])
    add("organ", 0, STEPS, root + over, level);
}

/** A few notes falling through the dark, different on every other bar. */
function addBells(add: Add, at: number, root: number, chord: Chord) {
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
  bells.forEach(([step, over, level], n) =>
    add("bell", step, 8, root + over, level, n % 2 ? -PAN.bell : PAN.bell)
  );
}

/** One bar of a battle, at `mood`. */
export function battleBar(
  bar: number,
  mood: Mood,
  { key: keyFaction, own, isDrop = false, edge = null }: BarContext
): ScoreNote[] {
  const at = wrap(bar, LOOP_BARS);
  const cycle = Math.floor(bar / LOOP_BARS);
  const section = Math.floor(at / SECTION_BARS);
  const inSection = at % SECTION_BARS;
  const isThemes = section === 0 || section === 2;
  const key = KEY[keyFaction];
  const chord = BATTLE_CHORDS[at];
  const root = key + chord.root;
  const layers = LAYERS[mood];
  const isHurting = edge === "you" && mood !== "battle";
  const { notes, add } = collect((instrument) =>
    instrument in VOICE_OF_THEME
      ? layers.includes("theme")
      : instrument === "heart"
        ? isHurting
        : layers.includes(instrument)
  );

  addOrgan(add, root, chord, 0.7);
  // Someone is still working on her, a long way off.
  if (at % 2 === 1) add("anvil", 12, 2, root + 24, 1, PAN.anvil);
  if (at % 4 === 3) add("anvil", 14, 2, root + 24, 0.5, PAN.anvil);

  if (isThemes) {
    // Theirs, then yours: a conversation. The second time, a string under
    // them, and on every other loop the themes trade places.
    const isSecond = section === 2;
    const lift = isSecond ? 12 : 0;
    const [first, second] =
      cycle % 2 === 1 && isSecond ? [own, keyFaction] : [keyFaction, own];
    const isYoursAhead = edge === "them" && mood !== "battle";
    if (inSection < 2)
      addTheme(add, MOTIFS[first], inSection as 0 | 1, key, {
        lift: liftFor(MOTIFS[first], lift),
        level: 0.85,
        pan: first === own ? PAN.yours : PAN.theirs,
      });
    else if (inSection === 4 || inSection === 5)
      addTheme(add, MOTIFS[second], (inSection - 4) as 0 | 1, key, {
        lift: liftFor(MOTIFS[second], lift),
        // Winning: yours, louder.
        level: second === own && isYoursAhead ? 1 : 0.85,
        pan: second === own ? PAN.yours : PAN.theirs,
      });
    if (isSecond)
      for (const [step, over, length] of COUNTER[inSection])
        add("cello", step, length, key + over, BOW[mood] * 0.7);
  } else {
    const tune = TUNE[(section === 1 ? 0 : 8) + inSection];
    for (const [step, over, length] of tune)
      add("cello", step, length, key + over, BOW[mood]);
  }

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
      step % 4 === 0 ? 1 : 0.55,
      step % 4 === 0 ? -0.45 : 0.45
    );

  const groove = GROOVES[keyFaction];
  const kicks = new Set(
    mood === "desperate" ? [...groove.kick, 4, 12] : groove.kick
  );
  for (const step of kicks) add("kick", step, 2, null, step === 0 ? 1 : 0.9);
  const isFill = inSection === SECTION_BARS - 1 && mood !== "battle";
  add("snare", 8, 3, null, 0.6);
  if (isFill) {
    // The last bar of a section: the drums roll into the next.
    for (const [step, over] of [
      [12, 12],
      [13, 10],
      [14, 7],
      [15, 3],
    ] as const)
      add("tom", step, 2, root + over, 0.9, step % 2 ? 0.3 : -0.3);
    if (mood === "desperate") add("snare", 15, 1, null, 0.4);
  } else
    for (const step of groove.tom)
      add("tom", step, 3, root + (step > 12 ? 7 : 12), 1);
  for (const [step, level] of groove.hat) add("hat", step, 1, null, level, 0.2);
  // Its heart going, under everything, when it is your Walker falling apart.
  for (const [step, level] of [
    [4, 1],
    [6, 0.6],
    [12, 1],
    [14, 0.6],
  ] as const)
    add("heart", step, 2, null, level);
  // A drum the size of a Walker's foot: each section, or each four bars
  // once it burns.
  const boomEvery = mood === "battle" ? SECTION_BARS : 4;
  if (at % boomEvery === 0 || isDrop)
    add("boom", 0, 8, null, mood === "battle" && !isDrop ? 0.7 : 1);
  return notes;
}

/** Voices that may go an octave up without hurting: not the horn or the beeps. */
const CAN_LIFT: Record<MotifVoice, boolean> = {
  horn: false,
  rattle: true,
  glass: true,
  signal: false,
};
const liftFor = (motif: Motif, lift: number) =>
  CAN_LIFT[motif.voice] ? lift : 0;

/** Stands for the themes' voices in `LAYERS`. */
const VOICE_OF_THEME: Record<MotifVoice, true> = {
  horn: true,
  rattle: true,
  glass: true,
  signal: true,
};

/** The hangar: slow, in your key, with your theme on a music box. */
export function menuBar(bar: number, own: FactionId): ScoreNote[] {
  const at = wrap(bar, MENU_BARS);
  const key = KEY[own];
  const chord = MENU_CHORDS[at];
  const root = key + chord.root;
  const { notes, add } = collect(() => true);
  addOrgan(add, root, chord, 1);
  if (at === 0 || at === 1 || at === 8 || at === 9) {
    const motif = MOTIFS[own];
    for (const [step, over, length] of motifBar(motif, (at % 2) as 0 | 1))
      add("bell", step, Math.max(length, 4), key + 24 + over, 0.7, PAN.yours);
  } else addBells(add, at, root, chord);
  if (at % 2 === 1) add("anvil", 12, 2, root + 24, 1, PAN.anvil);
  if (at % 4 === 3) add("anvil", 14, 2, root + 24, 0.5, PAN.anvil);
  // Somebody gets a run of work done, now and then.
  if (at === 6 || at === 14)
    for (const step of [0, 3, 6])
      add("anvil", step, 2, root + 24, 0.55, PAN.anvil);
  add("bass", 0, STEPS, root, 0.15);
  if (at >= 8) add("cello", 0, STEPS, key + MENU_LINE[at - 8], 0.45);
  return notes;
}

/**
 * A commander arriving, in their key: their theme over the home chord,
 * then V held under a pulse and a swell, two bars at a time, until Fight.
 */
export function arrivalBar(bar: number, theirs: FactionId): ScoreNote[] {
  const key = KEY[theirs];
  const chord = chordOf("arrival", bar);
  const root = key + chord.root;
  const { notes, add } = collect(() => true);
  addOrgan(add, root, chord, bar < ARRIVAL_INTRO ? 0.75 : 0.55);
  if (bar < ARRIVAL_INTRO) {
    addTheme(add, MOTIFS[theirs], bar as 0 | 1, key, { pan: PAN.theirs });
    if (bar === 0) add("boom", 0, 8, null, 1);
    add("bass", 0, 12, root, 0.55);
    return notes;
  }
  // Waiting: a pulse in the floor, and something gathering.
  add("bass", 0, STEPS, root, 0.4);
  for (const step of [0, 4, 8, 12])
    add("timpani", step, 4, root, step === 0 ? 0.55 : 0.35);
  if (bar % 2 === 1) add("riser", 0, STEPS, null, 0.6);
  add("anvil", 12, 2, root + 24, 0.4, PAN.anvil);
  return notes;
}

/**
 * The end of a battle. A win: your theme, major, over a big chord, and the
 * string settling on the home note. A loss: their theme slow and low on
 * the string, and the bass going down a step at a time.
 */
export function resultBar(
  bar: number,
  isWin: boolean,
  { key: keyFaction, own }: BarContext
): ScoreNote[] {
  const piece = isWin ? "victory" : "defeat";
  if (bar >= RESULT_BARS - 1) return [];
  const key = KEY[isWin ? own : keyFaction];
  const chord = chordOf(piece, bar);
  const root = key + chord.root;
  const { notes, add } = collect(() => true);
  addOrgan(add, root, chord, isWin ? 0.85 : 0.6);
  add("bass", 0, STEPS, root, isWin ? 0.5 : 0.6);
  if (isWin) {
    if (bar === 0) {
      add("boom", 0, 8, null, 1);
      add("timpani", 0, 6, root, 1);
    }
    if (bar < 2)
      addTheme(add, MOTIFS[own], bar as 0 | 1, key, {
        isMajor: true,
        pan: PAN.yours,
      });
    if (bar === 2)
      for (const [step, over] of [
        [0, 24],
        [4, 28],
        [8, 31],
        [12, 36],
      ] as const)
        add(
          "bell",
          step,
          10,
          root + over,
          0.7,
          step % 8 ? -PAN.bell : PAN.bell
        );
    if (bar >= 2) add("cello", 0, STEPS, key + (bar === 2 ? 17 : 12), 0.7);
    if (bar === 3) add("bell", 0, 16, key + 28, 0.6, PAN.bell);
    return notes;
  }
  if (bar === 0) add("boom", 0, 8, null, 0.8);
  // Their theme, at half speed: a bar of theirs takes two.
  addTheme(add, MOTIFS[keyFaction], (bar >> 1) as 0 | 1, key, {
    lift: -12,
    level: 0.75,
    slow: 2,
    voice: "cello",
    from: bar % 2 === 0 ? 0 : -16,
  });
  // `from` moved half of the slowed bar out of this one: keep what is in.
  for (let n = notes.length - 1; n >= 0; n -= 1)
    if (notes[n].at < 0 || notes[n].at >= STEPS) notes.splice(n, 1);
  add("bell", 8, 8, root + 24, 0.35, PAN.bell);
  return notes;
}

/** Any bar of any piece. */
export function pieceBar(
  piece: Piece,
  bar: number,
  mood: ScoreMood,
  context: BarContext
): ScoreNote[] {
  switch (piece) {
    case "menu":
      return menuBar(bar, context.own);
    case "arrival":
      return arrivalBar(bar, context.key);
    case "battle":
      return battleBar(bar, mood === "menu" ? "battle" : mood, context);
    case "victory":
      return resultBar(bar, true, context);
    case "defeat":
      return resultBar(bar, false, context);
  }
}

/** How fast a piece goes at a mood. */
export function tempoOf(piece: Piece, mood: ScoreMood): number {
  switch (piece) {
    case "menu":
      return TEMPO.menu;
    case "arrival":
      return TEMPO.battle;
    case "battle":
      return TEMPO[mood === "menu" ? "battle" : mood];
    default:
      return RESULT_TEMPO;
  }
}

/** Notes from a cue, as steps from the beat it lands on. */
export type Phrase = ScoreNote[];

/**
 * An Overdrive: the side's theme, an octave up and all at once, on a
 * timpani and a boom. In the fight's key.
 */
export function overdrivePhrase(
  faction: FactionId,
  keyFaction: FactionId,
  chord: Chord
): Phrase {
  const key = KEY[keyFaction];
  const motif = MOTIFS[faction];
  const { notes, add } = collect(() => true);
  add("boom", 0, 8, null, 1);
  add("timpani", 0, 6, key + chord.root, 1);
  addTheme(add, motif, 0, key, {
    lift: liftFor(motif, 12),
    level: 1,
  });
  return notes;
}

/** A mech wrecked: a timpani on the chord's root, as hard as the blow. */
export function wreckPhrase(
  keyFaction: FactionId,
  chord: Chord,
  weight: number
): Phrase {
  const level = [0.45, 0.45, 0.65, 0.9][Math.max(0, Math.min(3, weight))];
  return [
    {
      instrument: "timpani",
      at: 0,
      length: 4,
      freq: hz(KEY[keyFaction] + chord.root),
      level,
    },
  ];
}

/**
 * A promotion: a horn up the major chord, held, with bells over it. A
 * crown (the top rank) goes up again, higher, on a boom.
 */
export function fanfarePhrase(own: FactionId, isCrown: boolean): Phrase {
  const key = KEY[own] + 24;
  const { notes, add } = collect(() => true);
  const call: readonly (readonly [number, number, number])[] = [
    [0, 0, 2],
    [2, 4, 2],
    [4, 7, 2],
    [6, 12, 10],
  ];
  for (const [step, over, length] of call)
    add("horn", step, length, key + over, 1);
  for (const [step, over] of [
    [6, 12],
    [8, 7],
    [10, 16],
  ] as const)
    add("bell", step, 10, key + over, 0.55, step % 4 ? -PAN.bell : PAN.bell);
  add("timpani", 0, 4, key - 24, 0.8);
  add("timpani", 6, 6, key - 24, 1);
  if (isCrown) {
    add("boom", 16, 8, null, 1);
    for (const [step, over, length] of call)
      add("horn", 16 + step, length + 4, key + 5 + over, 1);
    add("timpani", 16, 8, key - 19, 1);
  }
  return notes;
}
