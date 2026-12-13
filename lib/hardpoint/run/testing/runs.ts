import { newRun } from "../run";
import type { RunState } from "../types";

/**
 * A new run already on its ladder, its starter module pick skipped (for
 * tests about anything but modules).
 */
export function ladderRun(seed: number): RunState {
  return { ...newRun(seed), phase: "ladder", moduleOffer: null };
}
