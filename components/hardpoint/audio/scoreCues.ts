import type { ScoreCue } from "./conductor";
import type { SoundName, SoundOptions } from "./sound";

export type { ScoreCue } from "./conductor";

/**
 * The game's moments, for the music (0.64.0): a scene or the board says
 * what happened, and the score answers in time and in key. Nothing
 * listens while the music is off.
 */
type Listener = (cue: ScoreCue) => void;

const listeners = new Set<Listener>();

/** Tells the music something happened. */
export function cueScore(cue: ScoreCue): void {
  for (const listener of listeners) listener(cue);
}

/** Listens for cues; returns the function that stops listening. */
export function onScoreCue(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * The sound effects the music answers too, so the board needs no extra
 * calls: the last blow, a wreck, whose turn it is.
 */
export function cueOfSound(
  name: SoundName,
  { weight = 1 }: SoundOptions
): ScoreCue | null {
  switch (name) {
    case "finish":
      return { kind: "finish" };
    case "wreck":
      return { kind: "wreck", weight };
    case "turnYours":
      return { kind: "turn", isTheirs: false };
    case "turnTheirs":
      return { kind: "turn", isTheirs: true };
    default:
      return null;
  }
}
