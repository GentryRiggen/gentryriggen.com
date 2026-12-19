import type { FactionId } from "@/lib/hardpoint/battle/types";
import {
  GROOVES,
  LEAN,
  type Level,
  MENU_GROOVE,
  type DrumBar,
} from "./grooves";
import type { DrumName } from "./kit";
import {
  majorOf,
  type Motif,
  motifBar,
  MOTIFS,
  type MotifVoice,
} from "./motifs";

/**
 * Hardpoint's score. 0.43.2 set the sound (slow and heavy, somebody fixing
 * a Walker a long way off); 0.64.0 gave it a shape; 0.80.0 gave it a beat.
 * Pure data: what sounds in each bar of each piece, and the short phrases
 * the game cues. `conductor.ts` decides when, `scorePlayer.ts` plays it,
 * `grooves.ts` holds each faction's beat and `kit.ts` its drums.
 *
 * Who you fly as is the groove: your faction's tempo, drums, bass and the
 * figure under it all (Brass a war film at 100, the Rattlers drum and bass
 * at 170, the Quiet dark techno at 124, Overwatch darksynth at 118). Who
 * you face is the key, their theme, and their arrival: the matchup plays
 * their beat, building, and Fight drops into yours.
 *
 * - The hangar (menu): a laid-back, swung beat in your key, your theme on
 *   a music box, the anvil still going.
 * - An arrival: their theme over their beat, then a held chord that builds
 *   two bars at a time until Fight, which lands as the drop.
 * - A battle: 32 bars in four sections. Their theme, then yours; the
 *   climbing tune on your faction's lead; both themes again, higher; the
 *   tune's top half. Three levels of the groove, one per mood: a fight,
 *   burning (either Walker badly hurt: busier drums, the figure underneath,
 *   fills, the filter opens), desperate (everything in). A harder mood
 *   rises into the bar line and drops on it.
 * - A result: your theme turned major over your beat for a win, theirs
 *   slow and low with no beat for a loss.
 */
export type ScoreMood = "menu" | "battle" | "burning" | "desperate";

/** What is playing: each starts on its own bar line. */
export type Piece = "menu" | "arrival" | "battle" | "victory" | "defeat";

/** Who is hurting more, once a Walker is badly damaged. */
export type Edge = "you" | "them" | null;

export type Instrument =
  | DrumName
  | "pad"
  | "bass"
  | "lead"
  | "ostinato"
  | "bell"
  | "anvil"
  | "cello"
  | "timpani"
  | "riser"
  | MotifVoice;

export interface ScoreNote {
  instrument: Instrument;
  /** Sixteenths from the start of the bar. */
  at: number;
  /** Length in sixteenths. */
  length: number;
  /** Hz; 0 for drums (a tom's is its pitch). */
  freq: number;
  /** 0 to 1, within its instrument. */
  level: number;
  /** Left (-1) to right (1); the middle if missing. */
  pan?: number;
  /** Whose sound: the drums and synths of that faction. */
  kit?: FactionId;
}

const DRUM_SET = new Set<string>([
  "kick",
  "snare",
  "clap",
  "hat",
  "open",
  "shaker",
  "rim",
  "tom",
  "taiko",
  "crash",
  "boom",
  "heart",
]);
export const isDrum = (instrument: Instrument): instrument is DrumName =>
  DRUM_SET.has(instrument);

/** How busy a fight's groove is at each mood. */
export const LEVEL_OF: Record<Exclude<ScoreMood, "menu">, Level> = {
  battle: 1,
  burning: 2,
  desperate: 3,
};

/** The hangar's tempo, and a loss's (broader, no beat). */
export const MENU_TEMPO = MENU_GROOVE.tempo;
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
 * The tune, as [step, semitones over the key, length]: it gets up,
 * settles, then gets up higher. The one you hum.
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

/** How hard the tune is played. */
const BOW: Record<Mood, number> = {
  battle: 0.7,
  burning: 0.85,
  desperate: 1,
};

/** Where things sit, left to right. */
const PAN = {
  theirs: 0.3,
  yours: -0.3,
  anvil: 0.55,
  bell: 0.4,
};
const DRUM_PAN: Partial<Record<DrumName, number>> = {
  hat: 0.22,
  open: 0.3,
  shaker: -0.35,
  rim: 0.25,
};

/** What makes a bar. */
export interface BarContext {
  /** Whose key: the opponent's in a fight, yours off it. */
  key: FactionId;
  /** Your faction: your theme and your groove. */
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

/** A bar's notes, played on `kit`; a drum hit twice at once keeps the louder. */
function collect(kit: FactionId): { notes: ScoreNote[]; add: Add } {
  const notes: ScoreNote[] = [];
  const add: Add = (instrument, step, length, midi, level, pan) => {
    if (isDrum(instrument)) {
      const same = notes.find(
        (n) => n.instrument === instrument && n.at === step
      );
      if (same) {
        same.level = Math.max(same.level, level);
        return;
      }
      pan ??= DRUM_PAN[instrument];
    }
    const note: ScoreNote = {
      instrument,
      at: step,
      length,
      freq: midi === null ? 0 : hz(midi),
      level,
      kit,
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

/**
 * A chord: held for the bar, or struck short at `stabs` (three notes, to
 * keep an old iPad's load down). A power chord has no third: the Rattlers.
 */
function addPad(
  add: Add,
  root: number,
  chord: Chord,
  level: number,
  stabs: readonly number[] | null = null,
  isPower = false
) {
  const third = 12 + chord.third;
  if (!stabs)
    for (const over of isPower ? [12, 19, 24] : [12, third, 19, 24])
      add("pad", 0, STEPS, root + over, level);
  else
    for (const step of stabs)
      for (const over of isPower ? [12, 19, 24] : [12, third, 19])
        add("pad", step, 2, root + over, level);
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

/** A bar of drums; a tom or taiko is tuned over `root`. */
function addDrums(
  add: Add,
  drums: DrumBar,
  root: number,
  { until = STEPS, keep = ["kick"] as readonly DrumName[], scale = 1 } = {}
) {
  for (const [name, hits] of Object.entries(drums) as [
    DrumName,
    readonly (readonly [number, number])[],
  ][])
    for (const [step, level] of hits)
      if (step < until || keep.includes(name))
        add(
          name,
          step,
          name === "open" ? 3 : 2,
          name === "tom" || name === "taiko" ? root + 12 : null,
          level * scale
        );
}

/** A bass line on `root`. */
function addBass(
  add: Add,
  line: readonly (readonly [number, number, number, number])[],
  root: number,
  scale = 1
) {
  for (const [step, over, level, length] of line)
    add("bass", step, length, root + over, level * scale);
}

/**
 * The rise into a drop, from `from` to the bar line: air rushing up and a
 * snare roll getting faster and louder.
 */
function addBuild(add: Add, from: number) {
  add("riser", from, STEPS - from, null, 0.8);
  for (let step = from; step < STEPS; step += 1)
    if (step >= 12 || step % 2 === 0)
      add(
        "snare",
        step,
        1,
        null,
        0.25 + (0.7 * (step - from + 1)) / (STEPS - from)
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
  const level = LEVEL_OF[mood];
  const groove = GROOVES[own];
  const key = KEY[keyFaction];
  const chord = BATTLE_CHORDS[at];
  const root = key + chord.root;
  const isHurting = edge === "you" && mood !== "battle";
  const { notes, add } = collect(own);

  // The drop: the top of the loop, a new section once it burns, a new mood.
  if (isDrop || at === 0) add("boom", 0, 8, null, isDrop ? 1 : 0.8);
  if (
    isDrop ||
    (level >= 2 && inSection === 0) ||
    (level === 3 && inSection === 4)
  )
    add("crash", 0, 8, null, isDrop ? 0.9 : 0.65);

  // The groove; its last bar of a section rolls into the next, and the
  // last bar of the loop rises into its top.
  const isBuild = at === LOOP_BARS - 1 && level >= 2;
  const isFill =
    !isBuild &&
    ((inSection === SECTION_BARS - 1 && (level >= 2 || section === 3)) ||
      (level === 3 && inSection === 3));
  const fillFrom = Math.min(...groove.fill.map(([, step]) => step));
  addDrums(add, groove.drums[level], root, {
    until: isBuild ? 8 : isFill ? fillFrom : STEPS,
    keep: isFill ? ["kick", "hat"] : ["kick"],
  });
  if (isFill)
    for (const [name, step, lv, over] of groove.fill)
      add(
        name,
        step,
        2,
        name === "tom" || name === "taiko" ? root + 12 + (over ?? 0) : null,
        lv
      );
  if (isBuild) addBuild(add, 8);

  addBass(add, groove.bass[level], root);
  addPad(
    add,
    root,
    chord,
    level === 1 ? 0.6 : 0.75,
    groove.stabs[level],
    own === "rattlers"
  );
  const ostinato = groove.ostinato[level];
  if (ostinato)
    ostinato.steps.forEach((step, n) =>
      add(
        "ostinato",
        step,
        ostinato.length,
        root + ostinato.shape[n % ostinato.shape.length],
        step % 4 === 0 ? 1 : 0.7,
        n % 2 ? 0.25 : -0.25
      )
    );

  if (isThemes) {
    // Theirs, then yours: a conversation. The second time, a string under
    // them, and on every other loop the themes trade places.
    const isSecond = section === 2;
    const lift = isSecond ? 12 : 0;
    const [first, second] =
      cycle % 2 === 1 && isSecond ? [own, keyFaction] : [keyFaction, own];
    const isYoursAhead = edge === "them" && mood !== "battle";
    const themeLevel = level === 1 ? 0.85 : 0.95;
    if (inSection < 2)
      addTheme(add, MOTIFS[first], inSection as 0 | 1, key, {
        lift: liftFor(MOTIFS[first], lift),
        level: themeLevel,
        pan: first === own ? PAN.yours : PAN.theirs,
      });
    else if (inSection === 4 || inSection === 5)
      addTheme(add, MOTIFS[second], (inSection - 4) as 0 | 1, key, {
        lift: liftFor(MOTIFS[second], lift),
        // Winning: yours, louder.
        level: second === own && isYoursAhead ? 1 : themeLevel,
        pan: second === own ? PAN.yours : PAN.theirs,
      });
    if (isSecond)
      for (const [step, over, length] of COUNTER[inSection])
        add("cello", step, length, key + over, BOW[mood] * 0.7);
  } else {
    const tune = TUNE[(section === 1 ? 0 : 8) + inSection];
    for (const [step, over, length] of tune)
      add("lead", step, length, key + 12 + over, BOW[mood]);
  }

  // Its heart going, under everything, when it is your Walker falling apart.
  if (isHurting) {
    add("heart", 4, 4, null, 1);
    add("heart", 12, 4, null, 0.85);
  }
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

/** The hangar: a laid-back beat in your key, your theme on a music box. */
export function menuBar(bar: number, own: FactionId): ScoreNote[] {
  const at = wrap(bar, MENU_BARS);
  const key = KEY[own];
  const chord = MENU_CHORDS[at];
  const root = key + chord.root;
  const { notes, add } = collect(own);
  addPad(add, root, chord, 0.7);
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
  // The top of the loop is only the music box; then the beat comes in.
  if (at >= 2) {
    addDrums(add, MENU_GROOVE.drums, root);
    addBass(add, MENU_GROOVE.bass, root, 0.8);
  } else add("bass", 0, STEPS, root, 0.4);
  if (at >= 8) add("cello", 0, STEPS, key + MENU_LINE[at - 8], 0.4);
  return notes;
}

/**
 * A commander arriving, in their key and on their beat: their theme, then
 * V held over a pulse that builds, two bars at a time, until Fight drops
 * into the battle.
 */
export function arrivalBar(bar: number, theirs: FactionId): ScoreNote[] {
  const key = KEY[theirs];
  const chord = chordOf("arrival", bar);
  const root = key + chord.root;
  const groove = GROOVES[theirs];
  const { notes, add } = collect(theirs);
  addPad(add, root, chord, bar < ARRIVAL_INTRO ? 0.7 : 0.55);
  if (bar < ARRIVAL_INTRO) {
    addTheme(add, MOTIFS[theirs], bar as 0 | 1, key, { pan: PAN.theirs });
    if (bar === 0) {
      add("boom", 0, 8, null, 1);
      add("crash", 0, 8, null, 0.7);
      add("kick", 0, 2, null, 1);
      add("bass", 0, 12, root, 0.7);
    } else {
      // A bar of their beat, so you know who is coming.
      addDrums(add, groove.drums[1], root, { scale: 0.85 });
      addBass(add, groove.bass[1], root, 0.85);
    }
    return notes;
  }
  // Waiting: a pulse in the floor, and something gathering.
  const isRising = bar % 2 === 1;
  for (const step of [0, 4, 8, 12]) add("kick", step, 2, null, 0.8);
  for (let step = 2; step < STEPS; step += 4) add("hat", step, 1, null, 0.45);
  for (let step = 0; step < STEPS; step += 2)
    add("bass", step, 1.5, root, step % 4 === 0 ? 0.8 : 0.55);
  if (isRising) addBuild(add, 8);
  add("anvil", 12, 2, root + 24, 0.35, PAN.anvil);
  return notes;
}

/**
 * The end of a battle. A win: your theme, major, over your beat and a big
 * chord, then one last hit left to ring. A loss: their theme slow and low
 * on the string, the bass going down a step at a time, no beat.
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
  const { notes, add } = collect(isWin ? own : keyFaction);
  if (isWin) {
    const groove = GROOVES[own];
    if (bar === 3) {
      // The last hit, left to ring.
      add("boom", 0, 8, null, 1);
      add("crash", 0, 8, null, 0.8);
      add("kick", 0, 2, null, 1);
      addPad(add, root, chord, 0.8);
      add("bass", 0, 12, root, 0.7);
      add("bell", 0, 16, key + 28, 0.6, PAN.bell);
      return notes;
    }
    addPad(add, root, chord, 0.85);
    if (bar === 0) {
      add("boom", 0, 8, null, 1);
      add("crash", 0, 8, null, 0.8);
    }
    addDrums(add, groove.drums[bar === 2 ? 3 : 2], root);
    addBass(add, groove.bass[2], root);
    if (bar < 2)
      addTheme(add, MOTIFS[own], bar as 0 | 1, key, {
        isMajor: true,
        pan: PAN.yours,
      });
    if (bar === 2) {
      add("crash", 0, 8, null, 0.7);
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
      add("lead", 0, STEPS, key + 29, 0.8);
    }
    return notes;
  }
  addPad(add, root, chord, 0.6);
  add("bass", 0, STEPS, root, 0.6);
  if (bar === 0) add("boom", 0, 8, null, 0.8);
  if (bar < 3) add("heart", 0, 4, null, 0.6 - bar * 0.15);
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

/** Whose groove a piece is on. */
interface Who {
  key: FactionId;
  own: FactionId;
}

/** How fast a piece goes at a mood: a fight leans forward as it burns. */
export function tempoOf(piece: Piece, mood: ScoreMood, who: Who): number {
  switch (piece) {
    case "menu":
      return MENU_TEMPO;
    case "arrival":
      return GROOVES[who.key].tempo;
    case "battle":
      return (
        GROOVES[who.own].tempo +
        LEAN[LEVEL_OF[mood === "menu" ? "battle" : mood]]
      );
    case "victory":
      return GROOVES[who.own].tempo;
    case "defeat":
      return RESULT_TEMPO;
  }
}

/** How late a piece's odd sixteenths come, as a share of a step. */
export function swingOf(piece: Piece, who: Who): number {
  switch (piece) {
    case "menu":
      return MENU_GROOVE.swing;
    case "arrival":
      return GROOVES[who.key].swing;
    case "defeat":
      return 0;
    default:
      return GROOVES[who.own].swing;
  }
}

/** Notes from a cue, as steps from the beat it lands on. */
export type Phrase = ScoreNote[];

/**
 * The rise into a harder mood, from step `from` to the bar line: the drop
 * itself is the next bar's.
 */
export function buildPhrase(from: number, own: FactionId): Phrase {
  const { notes, add } = collect(own);
  addBuild(add, from);
  return notes.map((note) => ({ ...note, at: note.at - from }));
}

/**
 * An Overdrive: the side's theme, an octave up and all at once, on a
 * timpani, a boom and a crash. In the fight's key.
 */
export function overdrivePhrase(
  faction: FactionId,
  keyFaction: FactionId,
  chord: Chord
): Phrase {
  const key = KEY[keyFaction];
  const motif = MOTIFS[faction];
  const { notes, add } = collect(faction);
  add("boom", 0, 8, null, 1);
  add("crash", 0, 8, null, 0.85);
  add("kick", 0, 2, null, 1);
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
  const { notes, add } = collect(own);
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
