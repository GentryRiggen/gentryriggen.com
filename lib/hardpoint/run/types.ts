/**
 * Hardpoint run model: six battles against computer commanders, your Walker's
 * damage carried between them, and a reward after each win. Plain JSON, so a
 * run (with the battle in progress) saves and resumes exactly.
 */

import type { BattleState, CardId, CardSpec, Track } from "../battle/types";
import type { ModuleId } from "./modules";

export type { Track };

/** A card in your run deck. `id` is stable for the whole run. */
export interface DeckCard extends CardSpec {
  id: number;
}

export type Reward =
  | { kind: "upgrade"; cardId: number; track: Track }
  /**
   * Add one of these cards to the deck (the player picks). Mechs, and
   * sometimes an order (0.9.0; the field kept its name for older saves).
   */
  | { kind: "recruit"; units: CardId[] }
  | { kind: "repair"; amount: number };

/** Which offer was taken, and for a recruit, which unit. */
export interface RewardPick {
  index: number;
  unit?: CardId;
}

/**
 * - `ladder`: between battles, the commander map.
 * - `battle`: a battle is in progress (`battle` holds it).
 * - `reward`: just won, picking a reward (`rewards` holds the offers).
 * - `module`: picking a module (`moduleOffer` holds the offers): at the
 *   start of a run, and after the reward for an elite win (0.10.0).
 * - `over`: won or lost (`result`).
 */
export type RunPhase = "ladder" | "battle" | "reward" | "module" | "over";

export interface RunStats {
  battlesWon: number;
  /** Enemy mechs destroyed over the run. */
  mechsDestroyed: number;
  /** Your mechs destroyed over the run. */
  mechsLost: number;
}

export interface RunState {
  seed: number;
  /** The battle being fought or up next, 0-based; RUN.battles once all won. */
  stage: number;
  phase: RunPhase;
  walker: number;
  walkerMax: number;
  deck: DeckCard[];
  nextCardId: number;
  stats: RunStats;
  battle: BattleState | null;
  rewards: Reward[] | null;
  result: "won" | "lost" | null;
  /** Modules fitted this run, oldest first (0.10.0). */
  modules: ModuleId[];
  /** The module pick on offer (phase `module`), else null. */
  moduleOffer: ModuleId[] | null;
}

/** A finished run, kept as the best (and shown on the summary). */
export interface RunRecord {
  won: boolean;
  battlesWon: number;
  mechsDestroyed: number;
}
