/**
 * What the wire needs to know of a game. `step` and the two types are the
 * contract with the rules of it (docs/superpowers/specs/
 * 2027-01-01-tattletale-inside-design.md); the rest is what lets a device
 * draw it smoothly from what it is told.
 */

export type PlayerId = 0 | 1 | 2 | 3;
export const PLAYER_IDS: readonly PlayerId[] = [0, 1, 2, 3];

export interface Session<State, Input> {
  step(
    state: State,
    inputs: Readonly<Record<PlayerId, Input>>,
    dt: number
  ): void;
}

/** Plain JSON, and nothing else, goes over the wire. */
export type Json =
  null | boolean | number | string | Json[] | { [key: string]: Json };

/** A game as the wire plays it. */
export interface Netted<State, Input, View> extends Session<State, Input> {
  /** Who is in, and who seeks. */
  newState(players: readonly PlayerId[], seeker: PlayerId, seed: number): State;
  /**
   * All that a player's device may be told, and the only thing it is ever
   * sent. Worked out where the round is run: what a seeker remembers of what
   * is out of sight is in `state`, there alone. Where anybody looks from
   * (their own eyes, or the whole house) is not in it: that is the device's.
   */
  seenBy(state: State, player: PlayerId): View;
  /** Steps a second, on every device. */
  readonly ticks: number;
  /** Nobody is touching anything. */
  readonly idle: Input;
  /** The same, standing still and doing nothing: for when no word has come. */
  still(input: Input): Input;
  /**
   * One step that does for both, when there are too many to catch up with;
   * null if something done in `old` would be lost.
   */
  merge(old: Input, next: Input): Input | null;
  /** From another device, so anything at all: what to make of it, or null. */
  readInput(raw: Json): Input | null;
  /** Somebody else's word for how things are: is it one of ours? */
  isView(raw: Json): raw is Json & View;
  /** Moves `me` in what they see exactly as `step` would, and nothing else. */
  predict(view: View, me: PlayerId, input: Input, dt: number): void;
  /** How things were, `k` of the way from `a` to `b`. */
  blend(a: View, b: View, k: number): View;
  /** Puts `me` from one view in another, and answers how far apart they were. */
  carry(from: View, into: View, me: PlayerId): number;
  /** Who won it, once it is over. */
  isOver(view: View): boolean;
}
