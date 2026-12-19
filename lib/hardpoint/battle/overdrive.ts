/**
 * Overdrive (0.30.0): once a battle, on its own turn and for no power, a
 * side whose Walker is at half hull or less may use its faction's big move.
 * Both sides have one and both can see whose is ready. Each wants its own
 * order: weaken a lane before Hammerfall, fire before Redline, vanish last,
 * look first. The engine resolves them (./engine.ts); this file holds the
 * words, the numbers and who may use one.
 */

import type { FactionId, SideState } from "./types";

/** The tunable numbers. */
export const OVERDRIVE_RULES = {
  /** Ready at this share of the Walker's full hull, or less. */
  readyShare: 0.5,
  /**
   * Hammerfall: damage to each mech in the lane. 3 in the design: it swept
   * Overwatch's 2 and 3 hull mechs off the board, and Brass won 62 to 67%
   * against the faction that is meant to beat it.
   */
  hammerDamage: 2,
  /** Hammerfall: damage to the Walker when the lane ends up empty. */
  hammerWalker: 1,
} as const;

export interface OverdriveDef {
  name: string;
  /** What it does, in plain words: two lines on a phone, its name included. */
  rule: string;
  /** Hammerfall picks a lane; the others take no target. */
  aim: "enemyLane" | "none";
}

export const OVERDRIVES: Readonly<Record<FactionId, OverdriveDef>> = {
  brass: {
    name: "Hammerfall",
    rule: `${OVERDRIVE_RULES.hammerDamage} damage to every enemy mech in a lane, even unseen. Lane empty after? ${OVERDRIVE_RULES.hammerWalker} to their Walker.`,
    aim: "enemyLane",
  },
  rattlers: {
    name: "Redline",
    rule: "Each of your mechs may fire again, just-deployed ones too.",
    aim: "none",
  },
  quiet: {
    name: "Lights Out",
    rule: "Your mechs go unseen until your next turn. Firing or being hit shows one.",
    aim: "none",
  },
  overwatch: {
    name: "All Eyes",
    rule: "Reveals every enemy mech, and none can hit back this turn.",
    aim: "none",
  },
};

/**
 * - off: this side has none (no faction, or a drill).
 * - waiting: its Walker is above half hull.
 * - ready: it may be used on its side's turn.
 * - used: spent for this battle.
 */
export type OverdriveStatus = "off" | "waiting" | "ready" | "used";

/** Is a Walker low enough for its Overdrive? */
export function isOverdriveHull(walker: number, walkerMax: number): boolean {
  return walker > 0 && walker <= walkerMax * OVERDRIVE_RULES.readyShare;
}

/** The highest hull at which a Walker's Overdrive is ready. */
export function overdriveHullOf(walkerMax: number): number {
  return Math.floor(walkerMax * OVERDRIVE_RULES.readyShare);
}

/** Where a side's Overdrive stands. Public to both sides. */
export function overdriveStatus(
  side: Pick<
    SideState,
    "faction" | "walker" | "walkerMax" | "overdriveOff" | "overdriveUsed"
  >
): OverdriveStatus {
  if (!side.faction || side.overdriveOff) return "off";
  if (side.overdriveUsed) return "used";
  return isOverdriveHull(side.walker, side.walkerMax) ? "ready" : "waiting";
}
