import type { Drive, DriveEvent, DriveInput, Stats, Track } from "../drive";
import type { Play } from "../openplay";
import type { Dice } from "../math";

/**
 * Wonky cars: for a while the car is something else. Two controls as ever,
 * another way of moving. One file each beside this one (the rules, pure) and
 * one in components/tides-out/engine/wonk (how it looks). Append only.
 */
export const WONK_IDS = [
  "legs",
  "snail",
  "gnomes",
  "magnet",
  "carrot",
  "ball",
  "long",
  "carpet",
  "balloon",
  "pogo",
] as const;
export type WonkId = (typeof WONK_IDS)[number];

export interface WonkState {
  id: WonkId;
  /** Seconds since it began, and how many it lasts: Infinity, till told. */
  t: number;
  lasts: number;
  /** Whatever the rule wants to remember, and the picture to know. */
  n: Record<string, number>;
  list: number[];
}

/** Something to see or hear: `what` is the rule's own word for it. */
export interface WonkEvent {
  kind: "wonk";
  id: WonkId;
  what: string;
  x: number;
  y: number;
  z: number;
  hard: number;
}
export interface WonkStart {
  kind: "wonkon" | "wonkoff";
  id: WonkId;
}

export interface WonkScene {
  d: Drive;
  input: DriveInput;
  stats: Stats;
  track: Track;
  /** Toys and other drivers; null where there are none. */
  play: Play | null;
  level: number;
  roll: Dice;
}

export interface WonkRule {
  /** Shouted: "S-car-go!" */
  name: string;
  /** Said when it starts, one of them; and when it is over. Whole sentences,
   *  each recorded: no numbers or names put in. */
  on: readonly string[];
  off: readonly string[];
  /** One step. `drive` is the car's own (`stepDrive`), with other input,
   *  stats or track if wanted; or move `d` by yourself. */
  step(
    w: WonkScene,
    state: WonkState,
    drive: (input?: DriveInput, stats?: Stats, track?: Track) => DriveEvent[]
  ): (DriveEvent | WonkEvent)[];
  /** Standing in the garage, where nothing steps: as she will look. */
  show?(d: Drive, state: WonkState): void;
  /** Puts right what only this rule has upset. Being on the ground, inside
   *  the edge and out of the rocks is seen to for all of them (`putDown`). */
  end?(w: WonkScene, state: WonkState): void;
}
