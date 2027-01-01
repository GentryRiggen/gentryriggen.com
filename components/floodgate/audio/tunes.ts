import type { ValleyId } from "@/lib/floodgate/types";
import type { Voice } from "./instruments";

/**
 * The tunes, written down: six pieces, each in its own key and colour, all for
 * the same small band. A bar is between two `|`; a note is `g5:2`, its name and
 * how many eighths it lasts (`-` is a rest). 6 or 8 eighths to a bar.
 */
export type PieceId = "title" | "build" | ValleyId;
export const PIECE_IDS: readonly PieceId[] = [
  "title",
  "build",
  "creek",
  "canyon",
  "volcano",
  "beach",
];

/** `turn`: how the accompaniment moves; `rest`: nobody has the tune. */
export type TuneId = "A" | "A2" | "B" | "C";
export interface Section {
  tune: TuneId | "rest";
  turn: number;
}

export interface Piece {
  /** Eighths a minute, and in a bar. */
  pace: number;
  bar: 6 | 8;
  /** 0 straight; how late the second of two eighths comes. */
  swing: number;
  tonic: number;
  isMinor: boolean;
  /** Who has the tune; they pass it on at each section. */
  leads: readonly Voice[];
  arp: Voice;
  chords: Record<TuneId, string>;
  notes: Record<TuneId, string>;
  form: readonly Section[];
}

const form = (plan: string): Section[] =>
  plan.split(" ").map((one, i) => ({
    tune: one === "r" ? "rest" : (one as TuneId),
    turn: i,
  }));

export const PIECES: Record<PieceId, Piece> = {
  // A curtain going up on a small world.
  title: {
    pace: 156,
    bar: 8,
    swing: 0,
    tonic: 62,
    isMinor: false,
    leads: ["piano", "whistle", "piano", "horn"],
    arp: "harp",
    chords: {
      A: "D A/C# Bm G D/F# G Em7 A",
      A2: "D A/C# Bm G D/F# G A D",
      B: "Bm G D A Bm C G A",
      C: "G D/F# Em Bm G A D A",
    },
    notes: {
      A: `f#5:3 e5:1 d5:2 a4:2 | c#5:3 d5:1 e5:4 | d5:3 c#5:1 b4:2 f#5:2 | b4:6 -:2 |
          a4:2 d5:2 f#5:3 g5:1 | b5:4 a5:2 g5:2 | f#5:2 e5:3 d5:1 b4:2 | e5:6 -:2`,
      A2: `f#5:3 e5:1 d5:2 a4:2 | c#5:3 d5:1 e5:4 | d5:3 c#5:1 b4:2 f#5:2 | b4:6 -:2 |
           a4:2 d5:2 f#5:3 a5:1 | b5:3 a5:1 g5:2 e5:2 | f#5:2 e5:4 c#5:2 | d5:6 -:2`,
      B: `d6:4 c#6:2 b5:2 | b5:3 a5:1 g5:4 | a5:3 g5:1 f#5:2 d5:2 | e5:6 -:2 |
          d6:4 c#6:2 d6:2 | e6:3 d6:1 c6:4 | b5:2 a5:2 g5:2 d6:2 | c#6:4 a5:4`,
      C: `b5:6 a5:2 | a5:4 f#5:4 | g5:6 f#5:2 | f#5:4 d5:4 |
          e5:2 g5:2 b5:4 | a5:2 c#6:2 e6:4 | d6:8 | a5:6 -:2`,
    },
    form: form("A A2 B A2 r C B A2"),
  },

  // Somebody thinking, on tiptoe, with a shovel.
  build: {
    pace: 204,
    bar: 8,
    swing: 0.12,
    tonic: 60,
    isMinor: false,
    leads: ["pizz", "marimba", "pizz", "whistle"],
    arp: "marimba",
    chords: {
      A: "C Am Dm G C F D7 G",
      A2: "C Am Dm G C F G C",
      B: "Am Em F C Dm Am D7 G",
      C: "F Em Dm C F Em D7 G",
    },
    notes: {
      A: `e5:1 -:1 g5:1 -:1 e5:1 c5:1 -:2 | a4:1 -:1 c5:1 -:1 e5:3 -:1 |
          f5:1 -:1 a5:1 -:1 f5:1 d5:1 -:2 | b4:1 -:1 d5:1 -:1 g5:3 -:1 |
          e5:1 -:1 g5:1 -:1 c6:2 b5:1 a5:1 | a5:1 -:1 f5:1 -:1 c5:3 -:1 |
          f#5:1 -:1 a5:1 -:1 c6:1 a5:1 f#5:2 | g5:2 -:2 g4:2 -:2`,
      A2: `e5:1 -:1 g5:1 -:1 e5:1 c5:1 -:2 | a4:1 -:1 c5:1 -:1 e5:3 -:1 |
           f5:1 -:1 a5:1 -:1 f5:1 d5:1 -:2 | b4:1 -:1 d5:1 -:1 g5:3 -:1 |
           e5:1 -:1 g5:1 -:1 c6:2 b5:1 a5:1 | a5:1 -:1 f5:1 g5:1 a5:3 -:1 |
           b5:1 -:1 g5:1 -:1 d5:1 e5:1 f5:1 b4:1 | c5:3 -:1 c5:1 -:3`,
      B: `c6:2 -:1 b5:1 a5:2 e5:2 | g5:2 -:1 f#5:1 e5:2 b4:2 |
          a5:2 -:1 g5:1 f5:2 c5:2 | e5:4 -:4 |
          f5:2 -:1 e5:1 d5:2 a5:2 | c5:2 e5:2 a5:2 c6:2 |
          c6:1 -:1 a5:1 -:1 f#5:1 a5:1 d5:2 | g5:4 -:4`,
      C: `a5:4 c6:4 | b5:4 g5:4 | a5:4 f5:4 | g5:6 -:2 |
          a5:4 c6:4 | b5:4 e5:4 | f#5:4 a5:4 | g5:6 -:2`,
    },
    form: form("A A2 B A2 r C B A2 r"),
  },

  // A jig that a brook might know.
  creek: {
    pace: 190,
    bar: 6,
    swing: 0,
    tonic: 67,
    isMinor: false,
    leads: ["piano", "guitar", "whistle", "piano", "marimba"],
    arp: "harp",
    chords: {
      A: "G D/F# Em C G/B C D G",
      A2: "G D/F# Em C G/B C D G",
      B: "Em C G D Em C Am D",
      C: "C G/B Am Em C G/B Am7 D",
    },
    notes: {
      A: `d5:1 g5:2 b5:1 a5:1 g5:1 | a5:3 d5:3 | e5:1 g5:2 a5:1 g5:1 e5:1 | e5:4 d5:1 e5:1 |
          g5:3 b5:2 a5:1 | g5:2 e5:1 c5:3 | d5:2 c5:1 a4:3 | g4:5 -:1`,
      A2: `d5:1 g5:2 b5:1 a5:1 g5:1 | a5:3 d5:3 | e5:1 g5:2 a5:1 g5:1 e5:1 | e5:4 d5:1 e5:1 |
           g5:3 b5:2 d6:1 | c6:2 b5:1 g5:3 | a5:1 b5:2 a5:1 g5:1 f#5:1 | g5:5 -:1`,
      B: `b5:3 g5:2 e5:1 | c6:3 b5:1 a5:1 g5:1 | b5:4 g5:1 b5:1 | a5:5 -:1 |
          b5:3 g5:2 b5:1 | e6:3 d6:1 c6:1 b5:1 | c6:2 b5:1 a5:2 g5:1 | a5:4 d5:2`,
      C: `e5:6 | d5:5 -:1 | c5:3 e5:3 | b4:5 -:1 |
          e5:3 g5:3 | d5:3 b5:3 | a5:4 g5:2 | a5:3 f#5:3`,
    },
    form: form("r A A2 B A2 C r B A2 r"),
  },

  // Long shadows, warm stone, a guitar with nobody else about.
  canyon: {
    pace: 176,
    bar: 8,
    swing: 0.06,
    tonic: 62,
    isMinor: true,
    leads: ["guitar", "whistle", "guitar", "horn"],
    arp: "guitar",
    chords: {
      A: "Dm C G/B Dm Dm F C Dm",
      A2: "Dm C G/B Dm Dm F C Dm",
      B: "Bb F C Dm Bb F Gm A",
      C: "Dm Dm G G Bb C Dm Am",
    },
    notes: {
      A: `a4:1 d5:2 e5:1 f5:2 e5:1 d5:1 | e5:3 c5:1 g4:4 | b4:1 d5:2 e5:1 f5:2 d5:1 b4:1 | a4:6 -:2 |
          a4:1 d5:2 e5:1 f5:2 g5:1 f5:1 | a5:3 f5:1 c5:4 | g5:2 e5:1 c5:1 d5:2 e5:2 | d5:6 -:2`,
      A2: `a4:1 d5:2 e5:1 f5:2 e5:1 d5:1 | e5:3 c5:1 g4:4 | b4:1 d5:2 e5:1 f5:2 g5:1 b5:1 | a5:6 -:2 |
           d6:3 c6:1 a5:2 f5:2 | a5:3 g5:1 f5:4 | e5:2 g5:1 e5:1 c5:2 e5:2 | d5:6 -:2`,
      B: `d5:3 f5:1 bb5:3 a5:1 | a5:2 g5:1 f5:1 c5:4 | e5:3 g5:1 c6:3 bb5:1 | a5:6 -:2 |
          d5:3 f5:1 bb5:3 c6:1 | c6:2 a5:1 f5:1 a5:4 | bb5:2 a5:1 g5:1 f5:2 d5:2 | e5:4 c#5:4`,
      C: `d5:8 | f5:4 e5:4 | d5:8 | b4:4 d5:4 | f5:6 d5:2 | e5:4 g5:4 | a5:8 | e5:4 -:4`,
    },
    form: form("r A A2 B A2 r C A B A2"),
  },

  // Nimble feet on hot rock.
  volcano: {
    pace: 214,
    bar: 8,
    swing: 0,
    tonic: 69,
    isMinor: true,
    leads: ["marimba", "kalimba", "horn", "marimba", "whistle"],
    arp: "kalimba",
    chords: {
      A: "Am F C G Am F Dm Am",
      A2: "Am F C G Am F E Am",
      B: "F G Em Am F G C E",
      C: "Am Am Dm Dm F G E E",
    },
    notes: {
      A: `a4:1 c5:1 e5:2 d5:1 c5:1 d5:2 | c5:3 a4:3 -:2 | g4:1 c5:1 e5:2 g5:1 e5:1 d5:2 | d5:3 b4:3 -:2 |
          a4:1 c5:1 e5:2 d5:1 c5:1 e5:2 | a5:3 g5:1 f5:2 c5:2 | d5:1 e5:1 f5:2 e5:1 d5:1 c5:2 | a4:5 -:3`,
      A2: `a4:1 c5:1 e5:2 d5:1 c5:1 d5:2 | c5:3 a4:3 -:2 | g4:1 c5:1 e5:2 g5:1 e5:1 d5:2 | d5:3 b4:3 -:2 |
           a5:1 g5:1 e5:2 d5:1 c5:1 e5:2 | f5:3 a5:3 c6:2 | b5:2 g#5:1 e5:1 g#5:2 b5:2 | a5:5 -:3`,
      B: `a5:3 g5:3 f5:2 | g5:3 d5:3 b4:2 | g5:3 e5:3 b4:2 | c5:2 d5:2 e5:4 |
          a5:3 c6:3 a5:2 | b5:3 g5:3 d5:2 | e5:1 g5:1 c6:4 b5:2 | g#5:4 e5:4`,
      C: `e5:6 -:2 | c5:2 b4:2 a4:4 | f5:6 -:2 | d5:2 c5:2 a4:4 |
          a4:2 c5:2 f5:4 | g5:4 d5:4 | e5:3 f5:1 e5:2 d5:2 | b4:6 -:2`,
    },
    form: form("r A A2 B A r C B A2 A2"),
  },

  // Nothing to do until the tide comes in.
  beach: {
    pace: 188,
    bar: 8,
    swing: 0.24,
    tonic: 65,
    isMinor: false,
    leads: ["guitar", "marimba", "whistle", "guitar"],
    arp: "guitar",
    chords: {
      A: "F Dm Bb C F Am Bb C",
      A2: "F Dm Bb C F Am C F",
      B: "Bb C Am Dm Gm C F C7",
      C: "Dm Am Bb F Dm Am Gm C",
    },
    notes: {
      A: `c5:1 f5:1 a5:3 g5:1 f5:2 | a5:2 f5:1 d5:5 | d5:1 f5:1 bb5:3 a5:1 f5:2 | g5:6 -:2 |
          c5:1 f5:1 a5:3 bb5:1 a5:2 | c6:3 a5:1 e5:4 | f5:2 d5:1 f5:1 bb5:4 | g5:6 -:2`,
      A2: `c5:1 f5:1 a5:3 g5:1 f5:2 | a5:2 f5:1 d5:5 | d5:1 f5:1 bb5:3 a5:1 f5:2 | g5:6 -:2 |
           c5:1 f5:1 a5:3 bb5:1 a5:2 | c6:3 a5:1 e5:4 | g5:2 e5:1 g5:1 bb5:2 e5:2 | f5:6 -:2`,
      B: `d6:3 c6:1 bb5:4 | c6:3 bb5:1 g5:4 | c6:2 a5:1 e5:3 a5:2 | f5:6 -:2 |
          bb5:3 a5:1 g5:2 d5:2 | e5:2 g5:2 bb5:4 | a5:2 g5:1 f5:5 | e5:4 -:4`,
      C: `a5:6 f5:2 | e5:6 -:2 | f5:3 g5:1 a5:2 f5:2 | c5:6 -:2 |
          a5:6 c6:2 | a5:4 e5:4 | g5:3 a5:1 bb5:4 | g5:6 -:2`,
    },
    form: form("r A A2 B A2 C r A B A2"),
  },
};
