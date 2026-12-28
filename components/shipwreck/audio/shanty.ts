import { midi, type Note, type Voice } from "../next/score";
import type { MusicMood } from "./playMusic";

/**
 * Blackbeard's jig (1.91), our own tune, written for the Queen Anne's
 * Revenge: 6/8 in D, a tin whistle over a squeeze-box off the beat, a bass
 * and a foot stamping on deck. Four times eight bars, round and round,
 * played by the film's little orchestra (`scorePlayer.ts`).
 */

/** The moods it plays in; the jumping and the rescue keep the film's. */
export const SHANTY_MOODS: ReadonlySet<MusicMood> = new Set([
  "calm",
  "boats",
  "sea",
]);

/** One quaver (s): two swinging beats a bar at about 108 a minute. */
const Q = 0.185;
const BAR = 6;

const A = `
  D5:2 E5:1 F5:2 G5:1 | A5:3 D5:2 C5:1 | D5:2 F5:1 E5:2 C5:1 | A4:3 A4:2 C5:1 |
  D5:2 E5:1 F5:2 G5:1 | A5:2 B5:1 C6:2 A5:1 | G5:2 E5:1 F5:1 E5:1 C5:1 | D5:5 -:1`;
const B = `
  A5:2 A5:1 C6:2 A5:1 | G5:2 E5:1 C5:3 | F5:2 F5:1 A5:2 F5:1 | E5:2 C5:1 A4:3 |
  A5:2 A5:1 D6:2 C6:1 | B5:2 G5:1 A5:2 F5:1 | G5:1 F5:1 E5:1 C5:2 E5:1 | D5:5 -:1`;
/** Each bar's bass and its chord. */
const CHORDS_A = ["D", "D", "C", "A", "D", "F", "C", "D"] as const;
const CHORDS_B = ["F", "C", "F", "A", "D", "G", "C", "D"] as const;
const CHORD: Record<string, readonly [string, readonly string[]]> = {
  D: ["D3", ["D4", "F4", "A4"]],
  C: ["C3", ["C4", "E4", "G4"]],
  A: ["A2", ["C4", "E4", "A4"]],
  F: ["F3", ["C4", "F4", "A4"]],
  G: ["G2", ["B3", "D4", "G4"]],
};

function write(): Note[] {
  const all: Note[] = [];
  const put = (
    voice: Voice,
    at: number,
    len: number,
    note: number,
    vel: number
  ) => all.push({ voice, at: at * Q, len: len * Q, midi: note, vel });
  const line = (
    voice: Voice,
    bar: number,
    text: string,
    vel: number,
    up = 0,
    hold = 0.92
  ) => {
    let t = bar * BAR;
    for (const word of text.split(/[\s|]+/).filter(Boolean)) {
      const [name, n] = word.split(":");
      const len = Number(n);
      // A lilt: the beats a little louder than what is between them.
      const lift = (t - bar * BAR) % 3 === 0 ? 1 : 0.82;
      if (name !== "-") put(voice, t, len * hold, midi(name) + up, vel * lift);
      t += len;
    }
  };
  const under = (bar: number, chords: readonly string[], full: boolean) => {
    chords.forEach((c, i) => {
      const t = (bar + i) * BAR;
      const [bass, notes] = CHORD[c];
      const root = midi(bass);
      put("cello", t, 2, root, 0.75);
      put("cello", t + 3, 2, root + 7 > 57 ? root - 5 : root + 7, 0.6);
      for (const beat of [2, 5])
        for (const n of notes) put("pulse", t + beat, 0.7, midi(n), 0.42);
      put("timpani", t, 1, 38, 0.5);
      if (full) {
        put("timpani", t + 3, 1, 45, 0.32);
        for (const n of notes.slice(0, 2))
          put("strings", t, BAR * 0.98, midi(n) + 12, 0.38);
      }
    });
  };
  line("whistle", 0, A, 0.72);
  under(0, CHORDS_A, false);
  line("whistle", 8, A, 0.74);
  line("harp", 8, A, 0.6, -12, 1);
  under(8, CHORDS_A, true);
  line("whistle", 16, B, 0.76);
  under(16, CHORDS_B, true);
  line("whistle", 24, B, 0.76);
  line("horn", 24, B, 0.42, -12);
  line("harp", 24, B, 0.55, 0, 1);
  under(24, CHORDS_B, true);
  // The last note rings into the start again.
  put("bell", 31 * BAR, 4, midi("D5"), 0.5);
  return all.sort((a, b) => a.at - b.at);
}

export const SHANTY: readonly Note[] = write();
/** Its whole length (s). */
export const SHANTY_S = 32 * BAR * Q;
