/** What the band's music is written in. Nothing here makes a sound. */

/** Who plays, as cut by scripts/tattletale-music/kit.mjs, and the clock. */
export type Voice =
  | "bass"
  | "vibes"
  | "horn"
  | "reed"
  | "reedShort"
  | "pizz"
  | "trem"
  | "xylo"
  | "glock"
  | "snap"
  | "clap"
  | "kick"
  | "brush"
  | "stir"
  | "hat"
  | "ride"
  | "splash"
  | "tom"
  | "wood"
  /** The tall clock in the hall: one of the house's own noises. */
  | "clock";

export interface Note {
  voice: Voice;
  /** Beats from the start of its bar. */
  at: number;
  /** A MIDI note; for drums, which of its sounds. */
  midi: number;
  /** In beats. */
  long: number;
  /** 0 to 1. */
  loud: number;
  /** Slides up into the note, or falls off its end, or opens like a mouth. */
  way?: "scoop" | "fall" | "wah";
}

/** A tune as it is written: [eighth in the bar, MIDI note, eighths long]. */
export type Written = readonly (readonly [number, number, number])[];
/** One line for each bar. */
export type Tune = readonly Written[];

/**
 * Where an eighth falls in the beat. Jazz isn't straight: the second of a pair
 * comes late, and less so the faster it goes.
 */
export function swung(eighth: number, swing: number): number {
  const pair = Math.floor(eighth / 2);
  const rest = eighth - pair * 2;
  return pair + (rest < 1 ? rest * swing : swing + (rest - 1) * (1 - swing));
}

export const swingAt = (bpm: number): number =>
  bpm < 120 ? 0.64 : bpm > 180 ? 0.57 : 0.64 - ((bpm - 120) / 60) * 0.07;

/** Written bars as notes for somebody. */
export function sing(
  bar: Written,
  voice: Voice,
  loud: number,
  swing: number,
  more: { up?: number; way?: Note["way"]; short?: number } = {}
): Note[] {
  return bar.map(([e, midi, long], i) => {
    const at = swung(e, swing);
    const end = swung(e + long, swing);
    return {
      voice,
      at,
      midi: midi + (more.up ?? 0),
      long: (end - at) * (more.short ?? (long === 1 ? 0.7 : 0.94)),
      // Off the beat leans in a little; so does the first of a phrase.
      loud: loud * (e % 2 ? 1.06 : 1) * (i === 0 ? 1.05 : 1),
      way: more.way && long >= 2 ? more.way : undefined,
    };
  });
}
