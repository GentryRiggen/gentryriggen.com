import { FILM_S, filmOf, SHOTS, shotStart } from "./film";

/**
 * The film's music (1.82), written for it: a tune of our own, first alone in
 * the minor, then racing with the crowd, and at last in the major when the
 * boats come back for everybody. Plain notes, placed by the shots, so the
 * score moves with the cut; `scorePlayer.ts` is the orchestra.
 */

export type Voice =
  | "strings"
  | "pulse"
  | "cello"
  | "harp"
  | "whistle"
  | "choir"
  | "horn"
  | "timpani"
  | "cymbal"
  | "bell";

export interface Note {
  voice: Voice;
  /** Film seconds. */
  at: number;
  /** Seconds. */
  len: number;
  /** MIDI note (a drum's too). */
  midi: number;
  /** 0..1. */
  vel: number;
}

const NAMES: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

/** "F#5" to its MIDI number. */
export function midi(name: string): number {
  const [, n, sharp, octave] = /^([A-G])([#b]?)(\d)$/.exec(name)!;
  const bend = sharp === "#" ? 1 : sharp === "b" ? -1 : 0;
  return NAMES[n] + bend + 12 * (Number(octave) + 1);
}

/** A stretch of the film in so many bars, its beat stretched to fit. */
function section(from: number, to: number, bars: number, beats: number) {
  const beat = (to - from) / (bars * beats);
  const bar = beat * beats;
  const notes: Note[] = [];
  const put = (
    voice: Voice,
    at: number,
    len: number,
    note: string | number,
    vel: number
  ) =>
    notes.push({
      voice,
      at: from + at * beat,
      len: len * beat,
      midi: typeof note === "number" ? note : midi(note),
      vel,
    });
  return {
    notes,
    beats,
    beat,
    bar,
    put,
    /** "A4:1 D5:1.5 -:1" (a dash rests), from beat `at`. */
    line(voice: Voice, at: number, text: string, vel: number, up = 0) {
      let t = at;
      for (const word of text.trim().split(/\s+/)) {
        const [name, len] = word.split(":");
        if (name !== "-")
          put(voice, t, Number(len) * 1.04, midi(name) + up, vel);
        t += Number(len);
      }
    },
    /** A chord a bar, held: "D3 A3 D4 F4 | …". */
    chords(
      voice: Voice,
      bar0: number,
      text: string,
      vel: (i: number) => number
    ) {
      text.split("|").forEach((c, i) => {
        for (const n of c.trim().split(/\s+/))
          put(voice, (bar0 + i) * beats, beats * 1.08, n, vel(i));
      });
    },
    /** Each bar's notes over and over, `step` beats apart. */
    figure(
      voice: Voice,
      bar0: number,
      text: string,
      step: number,
      vel: (i: number) => number,
      len = step
    ) {
      text.split("|").forEach((c, i) => {
        const ns = c.trim().split(/\s+/);
        for (let k = 0; k * step < beats - 1e-6; k += 1)
          put(
            voice,
            (bar0 + i) * beats + k * step,
            len,
            ns[k % ns.length],
            vel(i + (k * step) / beats) * (k % 2 ? 0.8 : 1)
          );
      });
    },
  };
}

const ramp = (a: number, b: number, n: number) => (i: number) =>
  a + (b - a) * Math.min(1, i / n);
const flat = (v: number) => () => v;

/** Where each part of the music starts: a shot's first moment. */
export const CUES = {
  open: 0,
  boats: filmOf(3893).start,
  sea: filmOf(8330).start,
  run: filmOf(9090).start,
  funnel: filmOf(9219.4).at,
  breaks: filmOf(9234).start,
  snap: filmOf(9241.1).at,
  rises: filmOf(9254).start,
  onEnd: filmOf(9317).start,
  gone: filmOf(9352.2).at,
  calm: filmOf(9356).start,
  deep: filmOf(9377).start,
  rescue: shotStart(SHOTS.length - 1),
  end: FILM_S,
} as const;

function write(): Note[] {
  const all: Note[] = [];

  // I. Ice. The tune in the minor, alone over a low held fifth.
  {
    const s = section(CUES.open, CUES.boats, 9, 3);
    s.chords(
      "strings",
      0,
      "D3 A3 | D3 A3 | Bb2 F3 | G2 D3 | A2 E3 | Bb2 F3 | G2 D3 | A2 E3 | D3 A3",
      ramp(0.25, 0.45, 8)
    );
    s.figure(
      "harp",
      0,
      "D4 A4 F4 | D4 A4 F4 | Bb3 F4 D4 | G3 D4 Bb3 | A3 E4 C#4 | Bb3 F4 D4 | G3 D4 Bb3 | A3 E4 C#4 | D4 A4 F4",
      1,
      flat(0.32),
      2.5
    );
    s.line(
      "whistle",
      3,
      "A4:1 D5:1 F5:1 Bb5:2 A5:1 F5:1.5 G5:.5 D5:1 E5:3 A4:1 D5:1 F5:1 G5:2 F5:1 E5:1 F5:.5 E5:.5 C#5:1 D5:3",
      0.4
    );
    all.push(...s.notes);
  }

  // II. The boats go down: cellos sing it, the harp keeps rowing.
  {
    const s = section(CUES.boats, CUES.sea, 12, 3);
    const c =
      "F3 A3 C4 | Bb2 D3 F3 | F3 A3 C4 | C3 E3 G3 | D3 F3 A3 | Bb2 D3 F3 | G2 Bb2 D3 | A2 C#3 E3 | D3 F3 A3 | Bb2 D3 G3 | A2 D3 F3 | A2 C#3 E3";
    s.chords("strings", 0, c, ramp(0.3, 0.5, 11));
    s.figure(
      "harp",
      0,
      "F3 C4 F4 A4 F4 C4 | Bb2 F3 Bb3 D4 Bb3 F3 | F3 C4 F4 A4 F4 C4 | C3 G3 C4 E4 C4 G3 | D3 A3 D4 F4 D4 A3 | Bb2 F3 Bb3 D4 Bb3 F3 | G2 D3 G3 Bb3 G3 D3 | A2 E3 A3 C#4 A3 E3 | D3 A3 D4 F4 D4 A3 | Bb2 G3 Bb3 D4 Bb3 G3 | A2 F3 A3 D4 A3 F3 | A2 E3 A3 C#4 E4 G4",
      0.5,
      flat(0.34),
      1.6
    );
    s.line(
      "cello",
      0,
      "C4:1 F4:1 A4:1 D5:2 C5:1 A4:1.5 Bb4:.5 G4:1 E4:3 F4:1 A4:1 D5:1 F5:2 D5:1 Bb4:1 D5:1 C5:1 C#5:3",
      0.5
    );
    s.line(
      "whistle",
      24,
      "D5:1 F5:1 A5:1 D6:2 Bb5:1 A5:1.5 G5:.5 F5:1 E5:3",
      0.4
    );
    all.push(...s.notes);
  }

  // III. The sea climbs: a low pulse that won't stop, voices over it.
  {
    const s = section(CUES.sea, CUES.run, 16, 4);
    const roots =
      "D2 D3 | D2 D3 | Bb1 Bb2 | Bb1 Bb2 | G1 G2 | G1 G2 | A1 A2 | A1 A2 | D2 D3 | D2 D3 | Bb1 Bb2 | Bb1 Bb2 | C2 C3 | C2 C3 | A1 A2 | A1 A2";
    s.figure("pulse", 0, roots, 0.5, ramp(0.28, 0.62, 16), 0.45);
    s.chords(
      "strings",
      0,
      "D3 A3 | D3 F3 | D3 F3 | D3 Bb3 | D3 G3 | D3 Bb3 | E3 A3 | C#3 G3 | F3 A3 D4 | F3 A3 D4 | F3 Bb3 D4 | F3 Bb3 D4 | G3 C4 E4 | G3 C4 E4 | G3 A3 E4 | G3 A3 C#4",
      ramp(0.25, 0.6, 16)
    );
    s.line(
      "choir",
      8,
      "F4:4 D5:4 Bb4:6 D5:2 A4:4 C#5:4 D5:6 E5:2 F5:4 D5:4 E5:4 G5:4 E5:4 C#5:4",
      0.45
    );
    for (let i = 0; i < 16; i += 2)
      s.put("timpani", i * 4, 2, i % 4 ? "A2" : "D2", 0.3 + i * 0.022);
    s.put("cymbal", 58, 6, 60, 0.45);
    all.push(...s.notes);
  }

  // IV. Everybody runs, everybody jumps: the tune at a gallop.
  {
    const s = section(CUES.run, CUES.breaks, 24, 4);
    const four = (a: string, b: string, c: string, d: string) =>
      [a, a, b, b, c, c, d, d].join(" | ");
    const low = four(
      "D2 D2 D3 D2 F2 D2 A2 D2",
      "Bb1 Bb1 Bb2 Bb1 D2 Bb1 F2 Bb1",
      "G1 G1 G2 G1 Bb1 G1 D2 G1",
      "A1 A1 A2 A1 C#2 A1 E2 A1"
    );
    const high = four(
      "D4 F4 A4 F4",
      "D4 F4 Bb4 F4",
      "D4 G4 Bb4 G4",
      "C#4 E4 A4 E4"
    );
    for (let k = 0; k < 3; k += 1) {
      s.figure("pulse", k * 8, low, 0.5, flat(0.62 + 0.08 * k), 0.42);
      s.figure("pulse", k * 8, high, 0.5, flat(0.3 + 0.08 * k), 0.36);
      s.chords(
        "strings",
        k * 8,
        four("D4 F4 A4", "D4 F4 Bb4", "D4 G4 Bb4", "E4 A4 C#5"),
        flat(0.34 + 0.08 * k)
      );
    }
    const gallop =
      "A3:1 D4:1 F4:2 A4:3 G4:1 Bb4:3 A4:1 F4:4 G4:1 Bb4:1 D5:2 Bb4:2 G4:2 E4:3 F4:1 E4:2 C#4:2";
    s.line("horn", 0, gallop, 0.6);
    s.line("horn", 32, gallop, 0.68, 12);
    s.line("choir", 32, "A4:8 Bb4:8 Bb4:8 A4:4 C#5:4", 0.42);
    s.line("horn", 64, "D5:4 F5:4 Bb4:4 D5:4 G5:4 F5:4 E5:4 C#5:4", 0.7);
    s.line("choir", 64, "A5:8 F5:8 D5:8 E5:8", 0.5);
    for (let b = 0; b < 24; b += 1) {
      s.put(
        "timpani",
        b * 4,
        1.5,
        b % 8 > 5 ? "A2" : "D2",
        b % 2 ? 0.45 : 0.75
      );
      s.put("timpani", b * 4 + 3, 0.6, "A2", 0.32);
      if (b % 4 === 3) s.put("timpani", b * 4 + 3.5, 0.6, "D2", 0.4);
    }
    for (const b of [28, 60]) s.put("cymbal", b, 4, 60, 0.55);
    all.push(...s.notes);
    // The funnel comes down.
    all.push(...hit(CUES.funnel, 0.85));
  }

  // V. She breaks: a held breath, the blow, and a long fall.
  {
    const s = section(CUES.breaks, CUES.snap, 2, 4);
    for (let k = 0; k < 32; k += 1) {
      s.put("pulse", k / 4, 0.24, k % 2 ? "Eb4" : "D4", 0.25 + k * 0.016);
      s.put("pulse", k / 4, 0.24, k % 2 ? "A3" : "G#3", 0.2 + k * 0.014);
    }
    s.chords("strings", 0, "D2 A2 Eb3 | D2 G#2 Eb3 A3", ramp(0.4, 0.7, 1));
    s.put("cymbal", 3, 5, 60, 0.8);
    all.push(...s.notes, ...hit(CUES.snap, 1));
    const f = section(CUES.snap, CUES.rises, 5, 4);
    f.chords(
      "strings",
      0,
      "D2 A2 D3 F3 A3 | C2 A2 C3 F3 A3 | Bb1 F2 Bb2 F3 | A1 E2 A2 E3 | A1 E2 A2 E3",
      (i) => 0.75 - i * 0.1
    );
    f.line("choir", 0, "A5:3 G5:1 F5:3 E5:1 D5:4 C#5:4 E5:4", 0.6);
    f.put("timpani", 4, 3, "D2", 0.5);
    f.put("timpani", 8, 3, "D2", 0.4);
    all.push(...f.notes);
  }

  // VI. The stern goes up, and the music a step at a time with it.
  {
    const s = section(CUES.rises, CUES.onEnd, 16, 4);
    const steps = [
      ["D", "D3 F3 A3 D4", "A4:4 D5:4 F5:4 E5:4"],
      ["E", "E3 G3 B3 E4", "B4:4 E5:4 G5:4 F#5:4"],
      ["F", "F3 Ab3 C4 F4", "C5:4 F5:4 Ab5:4 G5:4"],
      ["G", "G3 Bb3 D4 G4", "D5:4 G5:4 Bb5:4 A5:4"],
    ] as const;
    steps.forEach(([root, chord, tune], k) => {
      const v = 0.42 + k * 0.12;
      const lift = [0, 2, 3, 5][k];
      s.chords(
        "strings",
        k * 4,
        Array.from({ length: 4 }, () => chord).join(" | "),
        flat(v)
      );
      s.figure(
        "pulse",
        k * 4,
        Array.from({ length: 4 }, () => `${root}2 ${root}2 ${root}3`).join(
          " | "
        ),
        0.5,
        flat(v),
        0.4
      );
      s.line("choir", k * 16, tune, v);
      s.line("horn", k * 16 + 8, "A3:1 D4:1 F4:2 A4:4", v, lift);
      s.put("timpani", k * 16, 2, `${root}2`, 0.6 + k * 0.1);
      for (let r = 0; r < 8; r += 1)
        s.put("timpani", k * 16 + 14 + r / 4, 0.4, "A2", 0.16 + r * 0.05);
      s.put("cymbal", k * 16 + 12, 4, 60, 0.35 + k * 0.12);
    });
    all.push(...s.notes);
  }

  // VII. On end: the whole orchestra has the tune, and then nothing.
  {
    const s = section(CUES.onEnd, CUES.gone, 11, 3);
    all.push(...hit(CUES.onEnd, 0.8));
    s.chords(
      "strings",
      0,
      "D3 A3 D4 F4 | Bb2 F3 Bb3 D4 | F3 A3 C4 F4 | A2 E3 A3 C#4 | G2 D3 G3 Bb3 | D3 A3 D4 F4 | G2 D3 Bb3 E4 | A2 E3 A3 C#4 | D3 A3 D4 F4 | Bb2 F3 Bb3 D4 | A2 E3 A3 D4",
      (i) => (i < 8 ? 0.72 : 0.72 - (i - 7) * 0.14)
    );
    const tune =
      "A4:1 D5:1 F5:1 Bb5:2 A5:1 F5:1.5 G5:.5 F5:1 E5:3 D5:1 G5:1 Bb5:1 A5:2 F5:1 G5:1 F5:1 E5:1 C#5:3 D5:3 F5:3 E5:2";
    s.line("choir", 0, tune, 0.62);
    s.line("horn", 0, tune, 0.6, -12);
    s.figure(
      "pulse",
      0,
      "D2 A2 D3 | Bb1 F2 Bb2 | F2 C3 F3 | A1 E2 A2 | G1 D2 G2 | D2 A2 D3 | G1 D2 G2 | A1 E2 A2",
      1,
      flat(0.5),
      0.9
    );
    for (let b = 0; b < 8; b += 1) s.put("timpani", b * 3, 2, "D2", 0.62);
    all.push(...s.notes);
  }

  // VIII. A flat calm: one high note, and the tune's first breath.
  {
    const s = section(CUES.calm, CUES.deep, 5, 3);
    s.put("strings", 0, 15, "A5", 0.16);
    s.put("strings", 0, 15, "D5", 0.14);
    s.line("whistle", 3, "A4:1 D5:1 F5:1 E5:5", 0.42);
    s.put("harp", 9, 4, "D3", 0.35);
    s.put("harp", 9.5, 4, "A3", 0.3);
    s.put("harp", 10, 4, "D4", 0.3);
    all.push(...s.notes);
  }

  // IX. The deep: a drone, and bells a long way off.
  {
    const s = section(CUES.deep, CUES.rescue, 6, 4);
    s.chords(
      "strings",
      0,
      "D2 A2 | D2 A2 | Bb1 F2 | Bb1 F2 | G1 D2 | A1 E2",
      flat(0.42)
    );
    s.line("choir", 0, "D4:8 F4:8 G4:4 E4:4", 0.3);
    s.line("bell", 1, "A5:3 D6:2 F5:3 -:1 Bb5:2 A5:3 -:2 G5:2 E5:4", 0.3);
    all.push(...s.notes);
  }

  // X. The boats come back for everybody: the tune in the major at last.
  {
    const s = section(CUES.rescue, CUES.end - 1.2, 14, 3);
    const c =
      "D3 A3 D4 F#4 | G2 D3 B3 D4 | B2 F#3 B3 D4 | A2 E3 A3 C#4 | G2 D3 G3 B3 | F#2 D3 F#3 A3 | E3 G3 B3 | A2 E3 G3 C#4 | D3 A3 D4 F#4 | G2 D3 B3 D4 | F#3 A3 D4 | A2 E3 G3 C#4 | D3 A3 D4 F#4 A4 | D3 A3 D4 F#4 A4";
    s.chords("strings", 0, c, (i) => (i < 8 ? 0.36 + i * 0.02 : 0.62));
    s.figure(
      "harp",
      0,
      "D3 A3 D4 F#4 D4 A3 | G2 D3 G3 B3 G3 D3 | B2 F#3 B3 D4 B3 F#3 | A2 E3 A3 C#4 A3 E3 | G2 D3 G3 B3 G3 D3 | F#2 D3 F#3 A3 F#3 D3 | E3 G3 B3 E4 B3 G3 | A2 E3 A3 C#4 E4 G4 | D3 A3 D4 F#4 D4 A3 | G2 D3 G3 B3 G3 D3 | F#2 D3 A3 D4 A3 D3 | A2 E3 A3 C#4 E4 G4 | D3 A3 D4 F#4 A4 D5",
      0.5,
      flat(0.36),
      1.8
    );
    const first =
      "A4:1 D5:1 F#5:1 B5:2 A5:1 F#5:1.5 G5:.5 F#5:1 E5:3 D5:1 E5:1 G5:1 F#5:2 D5:1 B4:1 E5:1 D5:1 C#5:3";
    const second =
      "D5:1 F#5:1 A5:1 D6:2 B5:1 A5:1.5 G5:.5 F#5:1 E5:1 G5:.5 F#5:.5 E5:1 D5:6";
    s.line("whistle", 0, first, 0.46);
    s.line("cello", 12, "B3:3 A3:3 G3:3 E3:3", 0.4);
    s.line("choir", 24, second, 0.52);
    s.line("horn", 24, second, 0.42, -12);
    s.line("whistle", 24, second, 0.36);
    s.put("cymbal", 21, 3, 60, 0.4);
    s.put("timpani", 24, 3, "D2", 0.55);
    s.put("timpani", 33, 3, "A2", 0.4);
    s.put("timpani", 36, 5, "D2", 0.5);
    s.line("bell", 36, "D6:1 A5:1 F#6:3", 0.28);
    all.push(...s.notes);
  }

  return all
    .filter((n) => n.at < FILM_S)
    .sort((a, b) => a.at - b.at || a.midi - b.midi);
}

/** A great blow: drums, the lowest strings, and a crash. */
function hit(at: number, vel: number): Note[] {
  const n = (voice: Voice, name: string, len: number, v: number): Note => ({
    voice,
    at,
    len,
    midi: midi(name),
    vel: v * vel,
  });
  return [
    n("timpani", "D2", 3, 1),
    n("timpani", "A1", 3, 0.8),
    n("horn", "D3", 2.2, 0.8),
    n("horn", "G#3", 2.2, 0.55),
    n("pulse", "D2", 1.4, 1),
    n("bell", "D4", 4, 0.3),
  ];
}

export const SCORE: readonly Note[] = write();

/** The longest note: how far back a player must look when it starts late. */
export const LONGEST_S = SCORE.reduce((m, n) => Math.max(m, n.len), 0);
