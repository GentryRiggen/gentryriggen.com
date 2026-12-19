import { deal, loadSeen, nextSeen, saveSeen } from "../cinema/deal";

/**
 * How the two pilots come to the showdown (0.77.0), in front of their
 * Walkers: both the same way, so it reads as one standoff. They walk in
 * from the edges, drift in out of the haze, or are already there in the
 * dark when the lights come up. None comes round again until you have
 * seen them all. The timing is the `hp-duo` block in globals.css.
 */
export type PilotWay = "walk" | "drift" | "dark";

export const PILOT_WAYS: readonly PilotWay[] = ["walk", "drift", "dark"];

/** A Warlord's showdown: they walk out to meet you. */
const FOR_A_BOSS: readonly PilotWay[] = ["walk"];

/** Test hook: the next way, whoever they are. */
let forced: PilotWay | null = null;
export const forcePilotWay = (next: PilotWay | null): void => {
  forced = next;
};

export function pickPilotWay(
  { isBoss, seed }: { isBoss: boolean; seed: number },
  seen: readonly PilotWay[]
): PilotWay {
  if (forced) return forced;
  return deal({ all: PILOT_WAYS, fits: isBoss ? FOR_A_BOSS : [], seed }, seen);
}

const KEY = "hardpoint:pilotWays";

export function dealPilotWay(isBoss: boolean): PilotWay {
  const seed = Math.floor(Math.random() * 1e6);
  return pickPilotWay({ isBoss, seed }, loadSeen(KEY, PILOT_WAYS));
}

/** It is on: don't show it again for a while. */
export function rememberPilotWay(way: PilotWay): void {
  saveSeen(KEY, nextSeen(PILOT_WAYS, loadSeen(KEY, PILOT_WAYS), way));
}
