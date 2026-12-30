import type { SeaId } from "@/lib/tides-out/ids";
import { DRUMS, type DrumName, type Voice } from "./samples";
import { type SectionName, type Theme, THEMES } from "./tunes";
import type { Mood } from "./types";

/**
 * The band's parts, a bar at a time: which notes, on what, how loud. Pure,
 * so the tests can read the music. Times are in sixteenths from the bar line.
 */

export const STEPS = 16;
/** Semitones and tempo the last ten seconds go up by. */
const HURRY_UP = 2;
const HURRY_TEMPO = 1.07;

export type Part =
  "lead" | "sig" | "rhythm" | "bass" | "drums" | "sea" | "riser";

export interface Note {
  part: Part;
  voice: Voice | DrumName | "swell" | "riser";
  /** When, in sixteenths; may sit between two. */
  step: number;
  length: number;
  midi: number;
  /** 0 to 1. */
  level: number;
  pan?: number;
  /** The whammy bar. */
  isShaken?: boolean;
  /** Semitones away it starts, sliding in. */
  slide?: number;
}

export type Song = Exclude<Mood, "off">;

const PITCH: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

function pitchClass(name: string): number {
  const sharp = name[1] === "#" ? 1 : name[1] === "b" ? -1 : 0;
  return PITCH[name[0]] + sharp;
}

export interface TuneNote {
  step: number;
  length: number;
  midi: number;
  how: "" | "~" | "=" | "v" | "/";
}

/** Reads one bar of a tune; throws on anything it can't. */
export function readBar(bar: string): TuneNote[] {
  const notes: TuneNote[] = [];
  let step = 0;
  for (const word of bar.split(" ")) {
    const m = /^(?:r|([A-G][#b]?)(\d)):(\d+)([~=v/]?)$/.exec(word);
    if (!m) throw new Error(`"${word}" is no note`);
    const length = Number(m[3]);
    if (m[1])
      notes.push({
        step,
        length,
        midi: pitchClass(m[1]) + 12 * (Number(m[2]) + 1),
        how: m[4] as TuneNote["how"],
      });
    step += length;
  }
  if (step !== STEPS) throw new Error(`"${bar}" lasts ${step}, not ${STEPS}`);
  return notes;
}

export interface Chord {
  root: number;
  third: number;
  fifth: number;
  seventh: number;
}

/** Semitones above C of a chord's four tones, the root 0 to 11. */
export function readChord(name: string): Chord {
  const m = /^([A-G][#b]?)(m?)(7?)$/.exec(name);
  if (!m) throw new Error(`"${name}" is no chord`);
  const root = pitchClass(m[1]);
  return {
    root,
    third: root + (m[2] ? 3 : 4),
    fifth: root + 7,
    seventh: root + 10,
  };
}

/** The nearest octave of a pitch class to `near`. */
function nearest(pc: number, near: number): number {
  return near + ((((pc - near) % 12) + 18) % 12) - 6;
}

/** Two scale steps up: where a second guitar sings along. */
export function harmony(theme: Theme, midi: number): number {
  let above = midi;
  for (let found = 0; found < 2;) {
    above += 1;
    const degree = (((above - theme.tonic) % 12) + 12) % 12;
    if (theme.scale.includes(degree)) found += 1;
  }
  return above;
}

/** The whole song, before it goes round again. */
export const FORM: readonly SectionName[] = [
  "intro",
  "A",
  "A2",
  "B",
  "A2",
  "S",
  "B",
  "A2",
  "D",
];

const sectionBars = (theme: Theme, name: SectionName) =>
  theme.sections[name].chords.length;

export function songBars(sea: SeaId): number {
  const theme = THEMES[sea];
  return FORM.reduce((sum, name) => sum + sectionBars(theme, name), 0);
}

export interface Place {
  section: SectionName;
  /** How many times this section has already gone by. */
  round: number;
  bar: number;
  bars: number;
}

export function placeOf(sea: SeaId, at: number): Place {
  const theme = THEMES[sea];
  let bar = at % songBars(sea);
  const seen: Partial<Record<SectionName, number>> = {};
  for (const section of FORM) {
    const bars = sectionBars(theme, section);
    const round = seen[section] ?? 0;
    if (bar < bars) return { section, round, bar, bars };
    bar -= bars;
    seen[section] = round + 1;
  }
  throw new Error("The song has no such bar");
}

/** Beats a minute. */
export function tempoOf(sea: SeaId, song: Song): number {
  const { bpm } = THEMES[sea];
  switch (song) {
    case "title":
      return Math.round(bpm * 0.2 + 48);
    case "free":
      return Math.round(bpm * 0.4 + 60);
    case "garage":
      return Math.round(bpm * 0.2 + 66);
    case "hurry":
      return Math.round(bpm * HURRY_TEMPO);
    default:
      return bpm;
  }
}

/** How late the odd sixteenths come, in sixteenths. */
export const swingOf = (song: Song): number =>
  song === "garage" ? 0.3 : song === "free" ? 0.12 : 0;

/** The same small unevenness every time. */
function wobble(n: number): number {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

/** A tune's notes as played: tremolo and double picking spelt out. */
function played(
  notes: readonly TuneNote[],
  part: Part,
  voice: Voice,
  picks: number,
  level: number,
  up = 0
): Note[] {
  const out: Note[] = [];
  for (const n of notes) {
    const midi = n.midi + up;
    if (n.how === "~" || n.how === "=") {
      const gap = n.how === "=" ? 1 : 4 / picks;
      const count = Math.round(n.length / gap);
      for (let i = 0; i < count; i += 1)
        out.push({
          part,
          voice,
          midi,
          step: n.step + i * gap,
          // The last one rings.
          length: i === count - 1 ? gap * 1.6 : gap,
          // Down strokes lean, and a long roll swells.
          level:
            level *
            (i % 2 ? 0.74 : 0.92) *
            (0.86 + 0.18 * (i / count)) *
            (1 + 0.05 * wobble(i + n.step * 7 + midi)),
        });
      continue;
    }
    out.push({
      part,
      voice,
      midi,
      step: n.step,
      length: n.length,
      level: level * (n.step % 4 === 0 ? 1 : 0.9),
      ...(n.how === "v" ? { isShaken: true } : {}),
      ...(n.how === "/" ? { slide: -2 } : {}),
    });
  }
  return out;
}

const HIT: Record<string, number> = { X: 1, x: 0.82, o: 0.4 };
const TOMS = { high: 55, mid: 50, low: 45, floor: 40 };

function beatNotes(beat: Theme["beat"], level: number, seed: number): Note[] {
  const out: Note[] = [];
  for (const name of DRUMS) {
    const steps = beat[name];
    if (!steps) continue;
    for (let step = 0; step < STEPS; step += 1) {
      const hit = HIT[steps[step]];
      if (!hit) continue;
      out.push(
        drum(
          name,
          step,
          hit * level * (1 + 0.08 * wobble(step * 3 + seed)),
          TOMS.floor
        )
      );
    }
  }
  return out;
}

function drum(name: DrumName, step: number, level: number, midi = 0): Note {
  return { part: "drums", voice: name, step, length: 1, midi, level };
}

/** Rolls round the kit, never the same one twice running. */
function fill(kind: number, from: number): Note[] {
  const out: Note[] = [];
  const steps = STEPS - from;
  const order = [TOMS.high, TOMS.mid, TOMS.low, TOMS.floor];
  for (let i = 0; i < steps; i += 1) {
    const step = from + i;
    const level = 0.6 + 0.35 * (i / steps);
    const lean = i % 4 === 0 ? 1 : 0.8;
    if (kind % 3 === 0) {
      // Round the kit, top to bottom.
      const tom = order[Math.floor((i / steps) * 4)];
      out.push(drum("tom", step, level * lean, tom));
    } else if (kind % 3 === 1) {
      // The snare rolls up, the floor tom answers.
      out.push(
        i % 4 === 3
          ? drum("tom", step, level, TOMS.floor)
          : drum("snare", step, level * lean * 0.85)
      );
    } else if (i % 4 !== 3) {
      // Triplets that trip over the bar.
      out.push(drum("tom", step, level * lean, order[i % 3 === 0 ? 0 : 2]));
      if (i % 4 === 0) out.push(drum("snare", step, level * 0.8));
    }
  }
  return out;
}

const BASS_AT = 40;
const CHORD_AT = 58;

function bassNotes(
  walk: string,
  chord: Chord,
  next: Chord,
  level: number,
  low = BASS_AT
): Note[] {
  const root = nearest(chord.root, low);
  const tones: Record<string, number> = {
    "1": root,
    "3": root + chord.third - chord.root,
    "5": root + 7,
    "6": root + 9,
    "7": root + 10,
    "8": root + 12,
  };
  const words = walk.split(" ");
  const out: Note[] = [];
  words.forEach((word, i) => {
    if (word === ".") return;
    let length = 2;
    while (words[i + length / 2] === ".") length += 2;
    let midi = tones[word];
    // The last note leans on the next chord's door.
    if (i === words.length - 1 && next.root !== chord.root)
      midi = nearest(next.root, low) - 1;
    out.push({
      part: "bass",
      voice: "bass",
      step: i * 2,
      length,
      midi,
      level: level * (i % 4 === 0 ? 1 : i % 2 ? 0.8 : 0.88),
    });
  });
  return out;
}

const voicing = (chord: Chord) =>
  [chord.root, chord.third, chord.fifth].map((pc) => nearest(pc, CHORD_AT));

/** The rhythm guitar: chugs on two strings, and chords let ring. */
function chugNotes(pattern: string, chord: Chord, level: number): Note[] {
  const out: Note[] = [];
  const tones = voicing(chord);
  const low = nearest(chord.root, 50);
  for (let step = 0; step < STEPS; step += 1) {
    const mark = pattern[step];
    if (mark === "x") {
      const lean = step % 4 === 2 ? 1 : 0.78;
      for (const midi of [low, low + 7])
        out.push({
          part: "rhythm",
          voice: "chug",
          step,
          length: 1.5,
          midi,
          level: level * lean,
        });
    } else if (mark === "X") out.push(...strum(tones, step, 8, level));
  }
  return out;
}

/** A chord, low string to high, or all at once. */
function strum(
  tones: readonly number[],
  step: number,
  length: number,
  level: number,
  gap = 0.12,
  part: Part = "rhythm",
  voice: Voice = "strum"
): Note[] {
  return [...tones]
    .sort((a, b) => a - b)
    .map((midi, i) => ({
      part,
      voice,
      step: step + i * gap,
      length: length - i * gap,
      midi,
      level,
    }));
}

/** Chops between the beats: short, high and out of the way. */
const chops = (chord: Chord, level: number, at = [4, 12]): Note[] =>
  at.flatMap((step) => strum(voicing(chord), step, 1.2, level, 0.05));

function pads(
  chord: Chord,
  voice: Voice,
  level: number,
  length = STEPS
): Note[] {
  return voicing(chord).map((midi) => ({
    part: "sig",
    voice,
    step: 0,
    length,
    midi: midi + 12,
    level,
  }));
}

function chordsAt(theme: Theme, section: SectionName, bar: number) {
  const { chords } = theme.sections[section];
  return {
    chord: readChord(chords[bar]),
    next: readChord(chords[(bar + 1) % chords.length]),
  };
}

/** The full band, wherever the song is. */
function jobBar(sea: SeaId, at: number, isHurry: boolean): Note[] {
  const theme = THEMES[sea];
  const { section, round, bar, bars } = placeOf(sea, at);
  const { chord, next } = chordsAt(theme, section, bar);
  const { guitar, signature, picks } = theme;
  const tune = readBar(theme.sections[section].tune[bar]);
  const isBridge = section === "B";
  const isLast = bar === bars - 1;
  const isBreak = section === "D";
  const isSolo = section === "S";
  const sings = isSolo || (theme.isSignatureLed && section[0] === "A");
  const out: Note[] = [];

  // The tune.
  if (sings) {
    out.push(...played(tune, "sig", signature, picks, 1));
    // The guitar answers in the gaps.
    if (!isSolo && bar % 2 === 1) {
      const root = nearest(chord.root, 50);
      [0, 7, chord.third - chord.root + 12, 7].forEach((k, i) =>
        out.push({
          part: "lead",
          voice: guitar,
          step: 8 + i * 2,
          length: i === 3 ? 4 : 2,
          midi: root + k,
          level: 0.62,
        })
      );
    }
  } else out.push(...played(tune, "lead", guitar, picks, 1));
  // Later rounds have more going on.
  if (section === "A2" && round >= 1 && !sings)
    out.push(
      ...played(tune, "sig", guitar, picks, 0.5).map((n) => ({
        ...n,
        midi: harmony(theme, n.midi),
        pan: 0.45,
      }))
    );
  if (sea === "ice" && section[0] === "A")
    out.push(...played(tune, "sig", "bells", picks, 0.5, 12));
  if (section === "A2" && round % 2 === 0 && !sings && sea !== "ice")
    out.push(...pads(chord, "organ", 0.2));
  if (isBridge) out.push(...pads(chord, "organ", round ? 0.3 : 0.22));

  // The engine room.
  if (!isBreak) {
    const walk = isBridge ? theme.bridgeWalk : theme.walk;
    out.push(...bassNotes(walk, chord, next, 0.9));
    if (section === "intro" && bar < 2) out.push(...chops(chord, 0.4));
    else if (isBridge) out.push(...chugNotes("X.....X.X.......", chord, 0.42));
    else if (isSolo) out.push(...chops(chord, 0.55, [4, 6, 12]));
    else out.push(...chugNotes(theme.chug, chord, 0.62));
  } else {
    // Stop, and let the drums have it.
    const hits = tune.filter((n) => n.length <= 2 && bar < 3);
    for (const n of hits) {
      out.push(...strum(voicing(chord), n.step, 3, 0.7, 0.05));
      out.push({
        part: "bass",
        voice: "bass",
        step: n.step,
        length: 2,
        midi: nearest(chord.root, BASS_AT),
        level: 1,
      });
      out.push(drum("crash", n.step, 0.5));
    }
  }

  if (isBreak) out.push(...soloDrums(bar));
  else {
    const beat = isBridge ? theme.bridgeBeat : theme.beat;
    let notes = beatNotes(beat, 1, bar);
    const from = isLast ? (bars > 4 ? 8 : 4) : bar % 4 === 3 ? 12 : STEPS;
    if (from < STEPS) {
      notes = notes.filter(
        (n) => n.step < from || (n.voice !== "snare" && n.voice !== "tom")
      );
      notes.push(...fill(at + bar, from));
    }
    out.push(...notes);
    if (bar === 0) out.push(drum("crash", 0, 0.85));
  }
  // Claps when the song comes round, and when time is short.
  if ((section === "A2" && round >= 1) || isHurry)
    out.push(drum("clap", 4, 0.6), drum("clap", 12, 0.6));
  if (!isHurry) return out;
  for (let step = 0; step < STEPS; step += 1) {
    if (step % 4 === 0) continue;
    out.push(drum("tom", step, step % 4 === 2 ? 0.52 : 0.36, TOMS.floor));
  }
  return out.map((n) => (n.midi ? { ...n, midi: n.midi + HURRY_UP } : n));
}

/** Four bars all the drummer's own: a gallop, with accents that wander. */
function soloDrums(bar: number): Note[] {
  const out: Note[] = [];
  const accents = [
    [4, 7, 10, 13],
    [6, 8, 11, 14],
    [3, 6, 9, 12, 14],
    [0, 3, 6, 8, 10, 12, 14],
  ][bar % 4];
  const toms = [TOMS.low, TOMS.high, TOMS.mid, TOMS.high];
  for (let step = bar === 1 ? 4 : bar === 3 ? 0 : 2; step < STEPS; step += 1) {
    const isAccent = accents.includes(step);
    out.push(
      isAccent
        ? drum("snare", step, 0.85)
        : drum("tom", step, step % 2 ? 0.42 : 0.62, toms[(bar + step) % 4])
    );
    if (isAccent) out.push(drum("tom", step, 0.8, toms[bar % 4]));
  }
  for (const step of [0, 4, 8, 12]) out.push(drum("kick", step, 0.7));
  return out;
}

const brushes = (level: number, seed: number): Note[] =>
  beatNotes(
    {
      brush: "x...X.o.x...X..o",
      kick: "x.......x.o.....",
      rim: "......o.......o.",
    },
    level,
    seed
  );

export const FREE_BARS = 32;

/**
 * Just driving: bass and brushes, a phrase now and then, and at the end of
 * each half minute a long breath with nearly nothing in it.
 */
function freeBar(sea: SeaId, at: number): Note[] {
  const theme = THEMES[sea];
  const bar = at % FREE_BARS;
  const half = Math.floor(bar / 8);
  const section: SectionName = half === 1 ? "B" : "A";
  const { chord, next } = chordsAt(theme, section, bar % 8);
  const isRest = half === 3;
  const out: Note[] = [];
  const phrase = (from: SectionName, index: number, level = 0.72) =>
    out.push(
      ...played(
        readBar(theme.sections[from].tune[index]),
        "lead",
        theme.guitar,
        theme.picks,
        level
      )
    );
  if (isRest) {
    if (bar % 8 < 4)
      out.push(
        ...bassNotes("1 . . . 5 . . .", chord, next, 0.6),
        ...brushes(0.5, bar)
      );
    else if (bar % 8 === 4)
      out.push(
        ...strum(voicing(chord), 0, 16, 0.4, 0.6, "lead", theme.guitar).map(
          (n) => ({ ...n, isShaken: true })
        )
      );
    else if (bar % 8 === 7) out.push(...fill(1, 12));
    return out;
  }
  out.push(...bassNotes("1 . 5 . 8 . 5 .", chord, next, 0.78));
  out.push(...brushes(0.72, bar));
  if (half > 0) out.push(...chops(chord, 0.3, half === 2 ? [6, 14] : [4, 12]));
  if (bar === 2 || bar === 3) phrase("A", bar - 2);
  if (bar === 6 || bar === 7) phrase("A2", bar);
  if (bar === 18 || bar === 19) phrase("A", bar - 16);
  if (bar === 22 || bar === 23) phrase("A2", bar - 16);
  if (bar === 13 || bar === 14 || bar === 15)
    out.push(...pads(chord, "organ", 0.2));
  if (bar === 12 || bar === 13) {
    // The signature hums the bridge from a long way off.
    const tune = readBar(theme.sections.B.tune[bar - 8]);
    out.push(
      ...tune.map((n) => ({
        part: "sig" as const,
        voice: theme.signature,
        step: n.step,
        length: n.length,
        midi: n.midi,
        level: 0.42,
      }))
    );
  }
  return out;
}

export const TITLE_BARS = 12;

/** The full sea: swells, and one slack guitar with all the time there is. */
function titleBar(sea: SeaId, at: number): Note[] {
  const theme = THEMES[sea];
  const bar = at % TITLE_BARS;
  const out: Note[] = [
    {
      part: "sea",
      voice: "swell",
      step: bar % 2 ? 6 : 0,
      length: 22,
      midi: 0,
      level: bar % 2 ? 0.6 : 0.9,
    },
  ];
  if (bar >= 8) {
    if (bar === 8)
      out.push(
        ...strum(
          voicing(readChord(theme.sections.A2.chords[7])),
          0,
          32,
          0.6,
          1,
          "lead",
          "slack"
        ).map((n) => ({ ...n, isShaken: true }))
      );
    return out;
  }
  const { chord } = chordsAt(theme, "A2", bar);
  const [root, third, fifth] = voicing(chord);
  const low = nearest(chord.root, 45);
  // Thumb, then fingers.
  [low, fifth, root, third].forEach((midi, i) =>
    out.push({
      part: "rhythm",
      voice: "slack",
      step: i * 4 + 0.15 * wobble(bar * 5 + i),
      length: 8,
      midi,
      level: i ? 0.34 : 0.55,
    })
  );
  // The tune, with the small notes left out.
  for (const n of readBar(theme.sections.A2.tune[bar]))
    if (n.step % 4 === 0 || n.length >= 4)
      out.push({
        part: "lead",
        voice: "slack",
        step: n.step,
        length: Math.max(6, n.length),
        midi: n.midi < 60 ? n.midi + 12 : n.midi,
        level: 0.8,
        ...(n.length >= 4 ? { isShaken: true, slide: -2 } : {}),
      });
  return out;
}

/** The workshop radio: the same song, feet up. */
function garageBar(sea: SeaId, at: number): Note[] {
  const theme = THEMES[sea];
  const bar = at % 20;
  const section: SectionName =
    bar < 8 ? "A" : bar < 16 ? "B" : ("A2" as SectionName);
  const index = bar < 16 ? bar % 8 : 4 + (bar % 4);
  const { chord, next } = chordsAt(theme, section, index);
  const out: Note[] = [
    ...bassNotes("1 . . 5 6 . 5 .", chord, next, 0.8).map((n) =>
      n.midi === nearest(chord.root, BASS_AT) + 9 && theme.isMinor
        ? { ...n, midi: n.midi + 1 }
        : n
    ),
    ...beatNotes(
      { kick: "x.....x...o.....", rim: "........x......." },
      0.8,
      bar
    ),
    ...beatNotes({ brush: "x..ox..ox..ox..o" }, 0.55, bar),
    ...chops(chord, 0.4, [4, 12]),
  ];
  if (bar >= 16) return [...out, ...pads(chord, "organ", 0.2, 12)];
  const tune = readBar(theme.sections[section].tune[index]);
  const isTune = section === "A";
  out.push(
    ...tune.map((n) => ({
      part: isTune ? ("lead" as const) : ("sig" as const),
      voice: isTune ? ("slack" as const) : theme.signature,
      step: n.step,
      length: n.length,
      midi: isTune && n.midi < 55 ? n.midi + 12 : n.midi,
      level: isTune ? 0.85 : 0.5,
      ...(n.length >= 4 ? { isShaken: true } : {}),
    }))
  );
  return out;
}

/** Bars before the roll is as big as it gets; then it stays there. */
export const DRAIN_TOP = 6;

/**
 * The plug is out: everything climbs, until the next mood lands on it (the
 * player cuts to that one's first downbeat at once).
 */
function drainBar(sea: SeaId, at: number): Note[] {
  const theme = THEMES[sea];
  const climb = Math.min(1, at / DRAIN_TOP);
  const out: Note[] = [];
  const ladder: number[] = [];
  for (let midi = theme.tonic - 12; ladder.length < 16; midi += 1)
    if (theme.scale.includes((((midi - theme.tonic) % 12) + 12) % 12))
      ladder.push(midi);
  // At the top it rocks between the last two rungs.
  const rung = (half: number) => {
    const n = at * 2 + half;
    return ladder[n < 14 ? n : 12 + (n % 2)];
  };
  for (const half of [0, 1])
    out.push(
      ...played(
        [{ step: half * 8, length: 8, midi: rung(half), how: "~" }],
        "lead",
        theme.guitar === "twang" ? "lead" : theme.guitar,
        theme.picks,
        0.5 + 0.45 * climb
      )
    );
  for (let step = 0; step < STEPS; step += 1) {
    const lean = step % 4 === 0 ? 1 : 0.7;
    out.push(
      drum(
        "tom",
        step,
        lean * (0.35 + 0.5 * climb),
        TOMS.floor + Math.round(10 * climb) + (step % 4 === 2 ? 3 : 0)
      )
    );
    if (at >= 3)
      out.push(drum("snare", step, lean * (0.15 + 0.55 * climb) * 0.8));
  }
  for (const step of [0, 4, 8, 12])
    out.push(drum("kick", step, 0.5 + 0.4 * climb));
  for (let step = 0; step < STEPS; step += 2)
    out.push({
      part: "bass",
      voice: "bass",
      step,
      length: 2,
      midi: nearest(theme.tonic + 7, BASS_AT),
      level: 0.55 + 0.4 * climb,
    });
  out.push({
    part: "riser",
    voice: "riser",
    step: 0,
    length: STEPS,
    midi: 0,
    level: 0.2 + 0.8 * climb,
  });
  return out;
}

export function barNotes(sea: SeaId, song: Song, at: number): Note[] {
  switch (song) {
    case "title":
      return titleBar(sea, at);
    case "drain":
      return drainBar(sea, at);
    case "free":
      return freeBar(sea, at);
    case "garage":
      return garageBar(sea, at);
    default:
      return jobBar(sea, at, song === "hurry");
  }
}

/** The drummer hears a bigger mood coming, and rolls into it. */
export const pickup = (): Note[] => fill(1, 12);

/** What the roll was for: everybody at once, on the one. */
export function landing(sea: SeaId): Note[] {
  const { tonic, isMinor, guitar } = THEMES[sea];
  const root = nearest(tonic, 52);
  return [
    drum("crash", 0, 2),
    drum("kick", 0, 1.3),
    drum("snare", 0, 1.2),
    drum("tom", 0, 1.3, TOMS.floor),
    ...strum(
      [root, root + 7, root + 12, root + (isMinor ? 15 : 16)],
      0,
      16,
      1.1,
      0.06,
      "lead",
      guitar
    ).map((n) => ({ ...n, isShaken: true })),
  ];
}

export type Tag = "win" | "nearly";

/** Tags have their own tempo, near the song's. */
export const tagTempo = (sea: SeaId, kind: Tag): number =>
  kind === "win" ? Math.max(138, THEMES[sea].bpm) : 112;

/** The end of a job, in the sea's own key and sound. Bars of notes. */
export function tagBars(sea: SeaId, kind: Tag): Note[][] {
  const theme = THEMES[sea];
  const { signature, isMinor } = theme;
  const guitar = theme.guitar;
  // Around E4, so a win always climbs to somewhere bright.
  const tonic = nearest(theme.tonic, 62);
  const lead = (
    step: number,
    length: number,
    up: number,
    level: number,
    more: Partial<Note> = {}
  ): Note => ({
    part: "lead",
    voice: guitar,
    step,
    length,
    midi: tonic + up,
    level,
    ...more,
  });
  const bass = (step: number, up: number, level = 0.9, length = 2): Note => ({
    part: "bass",
    voice: "bass",
    step,
    length,
    midi: nearest(tonic, BASS_AT) + up,
    level,
  });
  if (kind === "win") {
    // Up the ladder (major, whatever the sea), ba-ba, BAAA, and a last lick.
    const run = [0, 4, 7, 9, 12, 16, 19, 21];
    const chord = [0, 4, 7, 12].map((k) => tonic - 12 + k);
    const hit = (step: number, length: number, level: number) => [
      ...strum(chord, step, length, level, 0.05, "rhythm"),
      drum("kick", step, 1),
      drum("snare", step, 0.8),
      bass(step, 0, 1, length),
    ];
    return [
      [
        ...run.map((k, i) => lead(i * 2, 2, k, 0.75 + 0.03 * i)),
        ...fill(1, 0),
        ...[0, 4, 8, 12].map((step) => bass(step, [0, 4, 7, 9][step / 4])),
      ],
      [
        ...hit(0, 2, 0.9),
        ...hit(6, 2, 0.9),
        ...hit(12, 4, 1),
        lead(0, 3, 24, 0.9),
        lead(6, 3, 21, 0.9),
        ...played(
          [{ step: 12, length: 4, midi: tonic + 24, how: "~" }],
          "lead",
          guitar,
          theme.picks,
          0.9
        ),
        {
          part: "sig",
          voice: signature,
          step: 12,
          length: 14,
          midi: tonic + 16,
          level: 0.8,
          slide: -5,
        },
        drum("crash", 12, 1),
        ...fill(0, 13).map((n) => ({ ...n, level: n.level * 0.6 })),
      ],
      [
        lead(8, 2, 7, 0.6),
        lead(10, 2, 9, 0.65),
        lead(12, 4, 12, 0.8, { isShaken: true }),
      ],
      [
        ...strum(chord, 0, 16, 0.75, 0.3, "lead", guitar).map((n) => ({
          ...n,
          isShaken: true,
        })),
        drum("crash", 0, 0.6),
        drum("kick", 0, 0.8),
        bass(0, 0, 0.9, 12),
      ],
    ];
  }
  // Wah, wah... and then a wink: next time.
  const third = isMinor ? 3 : 4;
  const sag = (step: number, length: number, up: number): Note => ({
    part: "sig",
    voice: signature,
    step,
    length,
    midi: tonic + up,
    level: 0.75,
    slide: 1,
    isShaken: true,
  });
  return [
    [
      sag(0, 3, 9),
      sag(4, 3, 8),
      sag(8, 7, 7),
      bass(0, 5),
      bass(4, 4),
      bass(8, 3, 0.9, 6),
      drum("snare", 0, 0.4),
      drum("snare", 4, 0.4),
      drum("tom", 8, 0.6, TOMS.floor),
    ],
    [
      lead(2, 2, third, 0.6),
      lead(4, 2, 5, 0.65),
      lead(6, 2, 7, 0.7),
      lead(8, 8, 12, 0.85, { isShaken: true, slide: -2 }),
      ...strum(
        [tonic - 12, tonic - 5, tonic + third - 12],
        8,
        12,
        0.45,
        0.1,
        "rhythm"
      ),
      bass(8, 0, 0.8, 8),
      drum("rim", 2, 0.5),
      drum("rim", 6, 0.5),
      drum("kick", 8, 0.7),
      drum("brush", 8, 0.7),
    ],
  ];
}
