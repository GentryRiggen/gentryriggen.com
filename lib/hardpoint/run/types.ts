/**
 * Hardpoint run model: a map of six rows (0.11.0) climbing to the boss,
 * battles against computer commanders, depots, caches and events on the
 * way, your Walker's damage carried between them, and a reward after each
 * win. Plain JSON, so a run (with the battle in progress) saves and resumes
 * exactly.
 */

import type { BattleState, CardId, CardSpec, Track } from "../battle/types";
import type { EventId, EventOutcome } from "./events";
import type { RunMap } from "./map";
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
 * - `map`: between stops, picking the next node (0.11.0; `ladder` before).
 * - `battle`: a battle is in progress (`battle` holds it).
 * - `reward`: picking a reward (`rewards` holds the offers): after a win,
 *   or at a supply cache.
 * - `module`: picking a module (`moduleOffer` holds the offers): at the
 *   start of a run, after the reward for an elite win (0.10.0), or from an
 *   event.
 * - `event`: at an event node (`event` holds it).
 * - `depot`: at a depot node, choosing repair, upgrade or removal.
 * - `over`: won or lost (`result`).
 */
export type RunPhase =
  "map" | "battle" | "reward" | "module" | "event" | "depot" | "over";

/** An event in progress: its choice's outcome, once made. */
export interface EventState {
  id: EventId;
  outcome: EventOutcome | null;
}

/** What a depot visit does (one of the three). */
export type DepotChoice =
  | { kind: "repair" }
  | { kind: "upgrade"; cardId: number; track: Track }
  | { kind: "remove"; cardId: number };

export interface RunStats {
  battlesWon: number;
  /** Enemy mechs destroyed over the run. */
  mechsDestroyed: number;
  /** Your mechs destroyed over the run. */
  mechsLost: number;
}

export interface RunState {
  seed: number;
  /**
   * Map rows done, 0-based: the row being played or picked from next;
   * RUN.rows once the boss is beaten. (Before 0.11.0: battles won.)
   */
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
  /** The run's map (0.11.0). */
  map: RunMap;
  /** The node taken in each row so far, bottom up (indices into the row). */
  path: number[];
  /** The event in progress (phase `event`), else null. */
  event: EventState | null;
}

/** A finished run, kept as the best (and shown on the summary). */
export interface RunRecord {
  won: boolean;
  battlesWon: number;
  mechsDestroyed: number;
  /**
   * Map rows cleared (0.11.0). An older record reads its battles won (the
   * ladder had one battle a row).
   */
  rows: number;
}
