import type { FactionId } from "@/lib/hardpoint/battle/types";

/**
 * Each faction's theme (0.64.0): two bars anyone could hum, played by the
 * faction's own instrument. A fight states the opponent's theme, then
 * answers with yours; a commander arrives on theirs; a win turns yours
 * major. Pure data, in semitones over the key, so any theme can be played
 * in any fight's key.
 */
export type MotifVoice = "horn" | "rattle" | "glass" | "signal";

/** A theme's note: [sixteenth from its start (0-31), semitones, length]. */
export type MotifNote = readonly [number, number, number];

export interface Motif {
  voice: MotifVoice;
  notes: readonly MotifNote[];
}

export const MOTIFS: Record<FactionId, Motif> = {
  // A horn call on the march: da-da DUM, da-da DUM, then up and home.
  brass: {
    voice: "horn",
    notes: [
      [0, 0, 3],
      [3, 0, 1],
      [4, 7, 4],
      [8, 7, 3],
      [11, 8, 1],
      [12, 7, 4],
      [16, 3, 3],
      [19, 5, 1],
      [20, 7, 8],
      [28, 0, 4],
    ],
  },
  // Scrap metal with a bad attitude: it trips over the flat fifth.
  rattlers: {
    voice: "rattle",
    notes: [
      [0, 0, 1],
      [2, 0, 1],
      [3, 3, 2],
      [6, 5, 1],
      [7, 6, 2],
      [10, 5, 1],
      [12, 3, 2],
      [14, 0, 2],
      [16, 0, 1],
      [18, 0, 1],
      [19, 3, 2],
      [22, 7, 2],
      [24, 6, 1],
      [25, 5, 1],
      [26, 3, 2],
      [28, 0, 4],
    ],
  },
  // Four notes, a long way apart, and gone.
  quiet: {
    voice: "glass",
    notes: [
      [0, 7, 7],
      [8, 14, 8],
      [16, 15, 5],
      [22, 10, 10],
    ],
  },
  // A radar sweep: steady, exact, always back where it started.
  overwatch: {
    voice: "signal",
    notes: [
      [0, 0, 1],
      [2, 7, 1],
      [4, 12, 1],
      [6, 7, 1],
      [8, 0, 1],
      [10, 7, 1],
      [12, 14, 1],
      [14, 7, 1],
      [16, 0, 1],
      [18, 7, 1],
      [20, 15, 1],
      [22, 7, 1],
      [24, 0, 1],
      [26, 7, 1],
      [28, 12, 2],
      [30, 10, 2],
    ],
  },
};

/** A theme turned major for a win: its minor notes lifted a semitone. */
export function majorOf(semitones: number): number {
  const degree = ((semitones % 12) + 12) % 12;
  return degree === 3 || degree === 8 || degree === 10
    ? semitones + 1
    : semitones;
}

/** The notes of a theme inside bar `half` (0 or 1), with steps in that bar. */
export function motifBar(motif: Motif, half: 0 | 1): readonly MotifNote[] {
  return motif.notes
    .filter(([at]) => Math.floor(at / 16) === half)
    .map(([at, over, length]) => [at - half * 16, over, length] as const);
}
