import type { Gate, ValleyId } from "@/lib/floodgate/types";
import type { Cue } from "@/lib/floodgate/voice/lines";

export type { Cue } from "@/lib/floodgate/voice/lines";

export const MOODS = [
  "title",
  "calm",
  "river",
  "flood",
  "build",
  "off",
] as const;
export type Mood = (typeof MOODS)[number];

export const SOUND_IDS = [
  "dig",
  "pile",
  "stone",
  "boom",
  "plop",
  "burst",
  "steam",
  "goal",
  "awake",
  "find",
  "gate-up",
  "gate-down",
  "wave",
  "held",
  "over",
  "splash",
  "tap",
  "best",
  "gone",
  "no-earth",
  "quack",
  "piano",
  // The edit.
  "scratch",
  "undo",
  "pin",
  "stop",
  "drop-1",
  "drop-2",
  "drop-3",
  "won",
  "lost",
  "offer",
  "boon-cart",
  "boon-masons",
  "boon-sandbags",
  "boon-clay",
  "boon-pumps",
  "boon-spade",
  "surge",
  "sheep",
  "goat",
  "pig",
  "gull",
  // The town.
  "hammer",
  "folk",
  "arrive",
  "wish",
  "rank",
  "granted",
] as const;
export type SoundId = (typeof SOUND_IDS)[number];

/** How the valley is just now: tell it a few times a second. */
export interface World {
  /** How hard the water runs, 0 to 1. */
  readonly rush: number;
  readonly gate: Gate;
  readonly mood: Mood;
  readonly valley: ValleyId;
  /** How much lava is about, 0 to 1. */
  readonly lava: number;
  /** `session.tank`: it creaks as it fills. */
  readonly tank: number;
  /** `session.surge`: how much of a let-go tank is still coming. */
  readonly surge: number;
  /** How green it has got, 0 to 1: birds, and leaves in the wind. */
  readonly green: number;
}

export interface FloodSound {
  /** `n` is how big it is, 0 to 1. It may be called every frame. */
  play: (id: SoundId, n?: number) => void;
  world: (w: World) => void;
  /**
   * The narrator. Asked by the `Ear` only: `voice/when.ts` knows when. One
   * line at a time, none that was said minutes ago; `isBig` ones aren't pushed
   * out of the queue. `useCaption()` has the words while they are said.
   */
  say: (cue: Cue, isBig?: boolean) => void;
  hush: () => void;
}
