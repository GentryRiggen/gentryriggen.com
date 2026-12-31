import type { Gate, ValleyId } from "@/lib/floodgate/types";
import type { LineId } from "@/lib/floodgate/voice/lines";

export type { LineId } from "@/lib/floodgate/voice/lines";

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
}

export interface FloodSound {
  /** `n` is how big it is, 0 to 1. It may be called every frame. */
  play: (id: SoundId, n?: number) => void;
  world: (w: World) => void;
  /**
   * The narrator. It waits its turn, and says nothing that was said minutes
   * ago; `useCaption()` has the words while they are said.
   */
  say: (id: LineId) => void;
  hush: () => void;
}
