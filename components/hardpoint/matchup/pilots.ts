import type { SoundName } from "../audio/sound";
import { deal, loadSeen, nextSeen, saveSeen } from "../cinema/deal";

/**
 * How the two pilots are shown at the showdown (0.80.4), in front of their
 * Walkers: both the same way, so it reads as one standoff. A pilot is one
 * still painting, so the figure never moves (0.80.0's walk and drift read
 * as dolls): the drama is the light, the air and the camera. They are
 * already standing there in every one, and every one ends on the same
 * frame. None comes round again until you have seen them all. The timing
 * is the `hp-duo` block in globals.css.
 *
 * - `dark`: silhouettes against their Walkers' floodlights, then lit.
 * - `sweep`: a searchlight crosses the dark and finds each of them.
 * - `smoke`: a bank of smoke rolls back off them.
 * - `cut`: black, then a hard cut close in and low, pulling back.
 * - `storm`: the Warlord's. Lightning shows them, thunder, then the floods.
 *
 * 0.80.0's "walk" and "drift" are gone: a remembered one is dropped.
 */
export type PilotWay = "dark" | "sweep" | "smoke" | "cut" | "storm";

export const PILOT_WAYS: readonly PilotWay[] = [
  "dark",
  "sweep",
  "smoke",
  "cut",
  "storm",
];

/** Anyone but a Warlord. */
export const EVERYDAY_WAYS: readonly PilotWay[] = [
  "dark",
  "sweep",
  "smoke",
  "cut",
];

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
  // A Warlord gets the storm, never twice running: the hard cut between.
  if (isBoss) return seen[seen.length - 1] === "storm" ? "cut" : "storm";
  return deal({ all: PILOT_WAYS, from: EVERYDAY_WAYS, seed }, seen);
}

const KEY = "hardpoint:pilotWays";

export function dealPilotWay(isBoss: boolean): PilotWay {
  const seed = Math.floor(Math.random() * 1e6);
  return pickPilotWay({ isBoss, seed }, loadSeen(KEY, PILOT_WAYS));
}

/**
 * What has been seen after `way`: the everyday ways go round as a deal, and
 * the storm is only ever remembered as the last one (so the next Warlord
 * gets the cut), dropped again by the next everyday way.
 */
export function seenAfter(
  seen: readonly PilotWay[],
  way: PilotWay
): readonly PilotWay[] {
  const everyday = seen.filter((id) => id !== "storm");
  return way === "storm"
    ? [...everyday, way]
    : nextSeen(EVERYDAY_WAYS, everyday, way);
}

/** It is on: don't show it again for a while. */
export function rememberPilotWay(way: PilotWay): void {
  saveSeen(KEY, seenAfter(loadSeen(KEY, PILOT_WAYS), way));
}

/** A pilot way's sound, in seconds from when boarding starts. */
export interface PilotCue {
  at: number;
  sound: SoundName;
  weight?: number;
}

/**
 * What lands on a hit of light: the hard cut and the storm's strike. The
 * rest are carried by their Walkers' own sounds. Matches the keyframes.
 */
export function pilotCuesOf(way: PilotWay): PilotCue[] {
  switch (way) {
    case "cut":
      return [{ at: CUT_AT, sound: "stomp", weight: 3 }];
    case "storm":
      return [{ at: STRIKE_AT, sound: "boom" }];
    default:
      return [];
  }
}

/** When the black cuts to them (`hp-duo-black` in globals.css). */
export const CUT_AT = 0.6;
/** The storm's second, closer strike (`hp-duo-flash`). */
export const STRIKE_AT = 1.2;
