import { isFight, legacyMap, reachableNodes } from "../map";
import { chooseNode, newRun } from "../run";
import type { RunState } from "../types";

/**
 * A new run already on its map, its starter module pick skipped (for tests
 * about anything but modules).
 */
export function mapRun(seed: number): RunState {
  return { ...newRun(seed), phase: "map", moduleOffer: null };
}

/**
 * A new run on the 0.10.0 ladder (one fight a row: Brix, elite Okoro,
 * Rook, elite Harrow, Varga, Kessra), its starter module pick skipped: for
 * tests that walk the commanders in order.
 */
export function ladderRun(seed: number): RunState {
  return { ...mapRun(seed), map: legacyMap() };
}

/** On the map, takes the first next stop that is a fight. */
export function enterFight(run: RunState): RunState {
  const row = run.map.rows[run.path.length];
  const index = reachableNodes(run.map, run.path).find(
    (i) => row && isFight(row[i].kind)
  );
  return index === undefined ? run : chooseNode(run, index);
}
