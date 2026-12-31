import { luckOf } from "./dsp";
import type { Drum, Voice } from "./instruments";
import { type PieceId, PIECES, type TuneId } from "./tunes";

/**
 * From a written tune to every note of a bar. All the parts are always
 * written; how many of them are heard is up to the river (`PART_AT`).
 */
export const PARTS = [
  "pad",
  "lead",
  "arp",
  "bass",
  "perc",
  "drums",
  "drive",
  "horn",
] as const;
export type Part = (typeof PARTS)[number];

/** Calm, a river, a flood. */
export type Force = 0 | 1 | 2;
export const PART_AT: Record<Part, readonly [number, number, number]> = {
  pad: [1, 0.85, 0.6],
  lead: [0.85, 1, 1],
  arp: [0.42, 1, 0.75],
  bass: [0, 1, 1],
  perc: [0, 1, 0.7],
  drums: [0, 0, 1],
  drive: [0, 0, 1],
  horn: [0, 0, 1],
};

export interface Note {
  part: Part;
  voice: Voice | Drum;
  midi: number;
  /** Eighths into the bar, and how many it lasts. */
  at: number;
  long: number;
  level: number;
}

const STEPS: Record<string, number> = {
  c: 0,
  d: 2,
  e: 4,
  f: 5,
  g: 7,
  a: 9,
  b: 11,
};
const pitchClass = (name: string): number =>
  STEPS[name[0].toLowerCase()] +
  (name[1] === "#" ? 1 : name[1] === "b" ? -1 : 0);

export function midiOf(name: string): number {
  const octave = Number(name[name.length - 1]);
  return 12 * (octave + 1) + pitchClass(name.slice(0, -1));
}

interface Chord {
  root: number;
  bass: number;
  /** Semitones over the root. */
  notes: readonly number[];
}

const QUALITIES: Record<string, readonly number[]> = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  "7": [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
};

function chordOf(name: string): Chord {
  const [head, under] = name.split("/");
  const parts = /^([A-G][#b]?)(.*)$/.exec(head);
  const notes = parts && QUALITIES[parts[2]];
  if (!parts || !notes) throw new Error(`No such chord: ${name}`);
  const root = pitchClass(parts[1]);
  return { root, bass: under ? pitchClass(under) : root, notes };
}

export interface Sung {
  midi: number;
  at: number;
  long: number;
}

export interface Tune {
  chords: Chord[];
  bars: Sung[][];
}

/** A tune's bars, checked: one that doesn't add up is a mistake in writing. */
export function tuneOf(id: PieceId, tune: TuneId): Tune {
  const piece = PIECES[id];
  const chords = piece.chords[tune].split(" ").map(chordOf);
  const bars = piece.notes[tune].split("|").map((bar) => {
    let at = 0;
    const sung: Sung[] = [];
    for (const word of bar.trim().split(/\s+/)) {
      const [name, much] = word.split(":");
      const long = Number(much);
      if (name !== "-") sung.push({ midi: midiOf(name), at, long });
      at += long;
    }
    if (at !== piece.bar) throw new Error(`${id} ${tune}: "${bar.trim()}"`);
    return sung;
  });
  if (bars.length !== chords.length) throw new Error(`${id} ${tune}: chords`);
  return { chords, bars };
}

const tunes = new Map<string, Tune>();
function read(id: PieceId, tune: TuneId): Tune {
  const key = id + tune;
  let had = tunes.get(key);
  if (!had) {
    had = tuneOf(id, tune);
    tunes.set(key, had);
  }
  return had;
}

/** Sections are eight bars, but for the four where nobody has the tune. */
export const barsOf = (id: PieceId): number =>
  PIECES[id].form.reduce((n, s) => n + (s.tune === "rest" ? 4 : 8), 0);

/** The nearest note of a pitch class at or over `from`. */
const over = (pc: number, from: number) =>
  from + ((((pc - from) % 12) + 12) % 12);

/** The chord's notes from `from` up, over two octaves and more. */
function ladder(chord: Chord, from: number): number[] {
  const out: number[] = [];
  for (let midi = from; midi < from + 30; midi += 1)
    if (chord.notes.some((n) => (chord.root + n - midi) % 12 === 0))
      out.push(midi);
  return out;
}

/** How the water goes up and down the ladder, in sixteenths. */
const RUNS: readonly (readonly number[])[] = [
  [0, 2, 4, 3, 5, 4, 2, 3],
  [0, 1, 2, 4, 5, 4, 2, 1],
  [4, 2, 3, 1, 2, 0, 3, 5],
  [0, 3, 2, 5, 4, 6, 5, 3],
  [5, 4, 2, 4, 3, 1, 2, 0],
];

type Hits = readonly (readonly [at: number, drum: Drum, level: number])[];

const PERC: Record<PieceId, readonly Hits[]> = {
  title: [
    [
      [0, "brush", 0.4],
      [2, "shaker", 0.4],
      [4, "brush", 0.55],
      [6, "shaker", 0.4],
      [7, "shaker", 0.25],
    ],
  ],
  build: [
    [
      [0, "rim", 0.55],
      [2, "shaker", 0.4],
      [3, "rim", 0.25],
      [4, "rim", 0.45],
      [6, "shaker", 0.4],
      [7, "shaker", 0.3],
    ],
    [
      [0, "rim", 0.55],
      [2, "shaker", 0.4],
      [4, "rim", 0.45],
      [5, "rim", 0.25],
      [6, "brush", 0.5],
    ],
  ],
  creek: [
    [
      [0, "brush", 0.5],
      [2, "shaker", 0.4],
      [3, "brush", 0.4],
      [4, "shaker", 0.3],
      [5, "shaker", 0.45],
    ],
    [
      [0, "shaker", 0.5],
      [1, "shaker", 0.25],
      [2, "shaker", 0.4],
      [3, "brush", 0.55],
      [5, "shaker", 0.45],
    ],
  ],
  canyon: [
    [
      [0, "tom", 0.34],
      [2, "tamb", 0.4],
      [3, "rim", 0.4],
      [4, "tom", 0.24],
      [6, "tamb", 0.45],
      [7, "rim", 0.25],
    ],
    [
      [0, "tom", 0.34],
      [1.5, "rim", 0.25],
      [3, "tom", 0.24],
      [4, "tamb", 0.45],
      [6, "rim", 0.4],
      [7, "tamb", 0.25],
    ],
  ],
  volcano: [
    [
      [0, "shaker", 0.5],
      [1, "shaker", 0.28],
      [2, "shaker", 0.42],
      [3, "rim", 0.5],
      [4, "shaker", 0.48],
      [5, "shaker", 0.28],
      [6, "rim", 0.45],
      [7, "shaker", 0.35],
    ],
    [
      [0, "rim", 0.45],
      [1, "shaker", 0.3],
      [2, "shaker", 0.42],
      [3, "rim", 0.5],
      [5, "shaker", 0.4],
      [6, "rim", 0.5],
      [7, "tom", 0.25],
    ],
  ],
  beach: [
    [
      [0, "shaker", 0.35],
      [1, "shaker", 0.25],
      [2, "brush", 0.5],
      [3, "shaker", 0.35],
      [4, "shaker", 0.35],
      [5, "shaker", 0.25],
      [6, "brush", 0.55],
      [7, "shaker", 0.35],
    ],
    [
      [0, "shaker", 0.35],
      [2, "brush", 0.5],
      [3, "rim", 0.3],
      [5, "shaker", 0.35],
      [6, "brush", 0.55],
      [7, "rim", 0.25],
    ],
  ],
};

const FLOOD: Record<6 | 8, { beats: readonly Hits[]; fill: Hits }> = {
  6: {
    beats: [
      [
        [0, "big", 1],
        [2, "tom", 0.45],
        [3, "snare", 0.5],
        [3, "big", 0.5],
        [5, "tom", 0.55],
      ],
      [
        [0, "big", 1],
        [1, "tom", 0.35],
        [2, "big", 0.55],
        [3, "snare", 0.55],
        [4, "tom", 0.4],
        [5, "tom", 0.55],
      ],
    ],
    fill: [
      [0, "big", 1],
      [1, "tom", 0.5],
      [2, "tom", 0.55],
      [3, "snare", 0.55],
      [4, "tom", 0.7],
      [4.5, "tom", 0.6],
      [5, "big", 0.8],
      [5.5, "snare", 0.6],
    ],
  },
  8: {
    beats: [
      [
        [0, "big", 1],
        [2, "snare", 0.35],
        [3, "big", 0.6],
        [4, "tom", 0.5],
        [5, "big", 0.55],
        [6, "snare", 0.6],
        [7, "tom", 0.45],
      ],
      [
        [0, "big", 1],
        [1.5, "tom", 0.35],
        [3, "big", 0.65],
        [4, "tom", 0.45],
        [6, "snare", 0.6],
        [7, "big", 0.5],
        [7.5, "tom", 0.4],
      ],
    ],
    fill: [
      [0, "big", 1],
      [2, "snare", 0.4],
      [3, "big", 0.6],
      [4, "tom", 0.5],
      [5, "tom", 0.6],
      [5.5, "tom", 0.5],
      [6, "snare", 0.6],
      [6.5, "snare", 0.5],
      [7, "big", 0.85],
      [7.5, "snare", 0.65],
    ],
  },
};

/** Toms go down as they roll. */
const TOM_AT = (at: number, size: number) => 52 - Math.round((7 * at) / size);

/** Every note of a piece's nth bar. The same bar is always the same. */
export function barNotes(id: PieceId, bar: number): Note[] {
  const piece = PIECES[id];
  const size = piece.bar;
  const all = barsOf(id);
  const pass = Math.floor(bar / all);
  let left = bar % all;
  let place = 0;
  while (left >= (piece.form[place].tune === "rest" ? 4 : 8)) {
    left -= piece.form[place].tune === "rest" ? 4 : 8;
    place += 1;
  }
  const section = piece.form[place];
  const tuneId = section.tune === "rest" ? "A" : section.tune;
  const { chords, bars } = read(id, tuneId);
  const chord = chords[left];
  const turn = section.turn + 2 * pass;
  const luck = luckOf(bar * 13 + size);
  const notes: Note[] = [];
  const put = (
    part: Part,
    voice: Voice | Drum,
    midi: number,
    at: number,
    long: number,
    level: number
  ) =>
    notes.push({
      part,
      voice,
      midi,
      at,
      long,
      level: level * (0.9 + 0.2 * luck()),
    });

  // The pad changes its notes as little as it can.
  const under = ladder(chord, 54);
  for (const midi of under.slice(0, 3))
    put("pad", "pad", midi, 0, size * 1.06, 0.55);

  // The second time round somebody else has the tune.
  const lead = piece.leads[(place + pass * 2) % piece.leads.length];
  if (section.tune !== "rest") {
    for (const { midi, at, long } of bars[left]) {
      const isStrong = at === 0 || at === size / 2;
      const down = lead === "horn" ? 12 : 0;
      put("lead", lead, midi - down, at, long, isStrong ? 0.95 : 0.78);
      if (long >= 2 && lead !== "horn")
        put("horn", "horn", midi - 12, at, long, isStrong ? 0.8 : 0.6);
    }
  }

  const rungs = ladder(chord, piece.arp === "guitar" ? 57 : 62);
  const run = RUNS[turn % RUNS.length];
  // Under a tune it leaves room; alone it runs on.
  const isAlone = section.tune === "rest";
  const every = tuneId === "C" ? 1 : 0.5;
  for (let at = 0, i = 0; at < size; at += every, i += 1) {
    if (!isAlone && every < 1 && i % 8 === 7) continue;
    const step = run[(i + (left % 2) * 3) % run.length];
    const swell = 0.75 + 0.25 * Math.sin((Math.PI * at) / size);
    put(
      "arp",
      piece.arp,
      rungs[Math.min(step, rungs.length - 1)] +
        (isAlone && i % 8 === 5 ? 12 : 0),
      at,
      piece.arp === "guitar" ? 1.6 : 3,
      (i % 4 === 0 ? 0.72 : 0.5) * swell * (isAlone ? 1.25 : 1)
    );
  }

  const root = over(chord.bass, 38);
  const fifth = over((chord.root + 7) % 12, 40);
  const next = over(chords[(left + 1) % chords.length].bass, 38);
  if (size === 6) {
    put("bass", "bass", root, 0, 2.7, 0.95);
    put("bass", "bass", left % 2 ? fifth : root, 3, 1.8, 0.7);
    if (left % 2)
      put("bass", "bass", next + (next > root ? -2 : 2), 5, 0.9, 0.55);
  } else if (id === "build") {
    [
      root,
      root + chord.notes[1],
      fifth,
      next > root ? next - 1 : next + 1,
    ].forEach((midi, i) => put("bass", "pizz", midi, i * 2, 1.2, i ? 0.8 : 1));
  } else {
    put("bass", "bass", root, 0, 2.6, 0.95);
    put("bass", "bass", id === "beach" ? fifth : root, 3, 1, 0.6);
    put("bass", "bass", fifth, 4, 2, 0.75);
    if (left % 2)
      put("bass", "bass", next + (next > root ? -2 : 2), 7, 0.9, 0.55);
  }

  const perc = PERC[id];
  for (const [at, drum, level] of perc[Math.floor(bar / 2) % perc.length])
    put("perc", drum, 57, at, 1, level);

  const { beats, fill } = FLOOD[size];
  const isTurn = left % 4 === 3;
  for (const [at, drum, level] of isTurn ? fill : beats[left % beats.length])
    put("drums", drum, TOM_AT(at, size), at, 1, level);
  if (left === 0) put("drums", "crash", 0, 0, 1, 0.7);

  // Bows, digging in.
  const low = over(chord.root, 52);
  const high = over((chord.root + 7) % 12, low);
  for (let at = 0, i = 0; at < size; at += 0.5, i += 1) {
    const isBig = size === 6 ? i % 6 === 0 : i % 8 === 0 || i % 8 === 6;
    if (!isBig && i % 2 && (i + left) % 3 === 0) continue;
    const top = low + chord.notes[1] + 12;
    const midi = isBig ? top : i % 4 === 2 ? high : low;
    put("drive", "strings", midi, at, 0.42, isBig ? 0.85 : 0.5);
  }
  return notes;
}

/** The roll into a flood: from `from` eighths to the end of the bar. */
export function rollFrom(size: number, from: number): Note[] {
  const out: Note[] = [];
  for (let at = Math.ceil(from * 2) / 2; at < size; at += 0.5) {
    const x = at / size;
    out.push({
      part: "drums",
      voice: at % 1 ? "tom" : "big",
      midi: TOM_AT(at, size),
      at,
      long: 1,
      level: 0.35 + 0.55 * x,
    });
  }
  return out;
}

/** A piece's whole run of bars, as the player would hear it. */
export const secondsOfBar = (id: PieceId): number =>
  (60 / PIECES[id].pace) * PIECES[id].bar;
