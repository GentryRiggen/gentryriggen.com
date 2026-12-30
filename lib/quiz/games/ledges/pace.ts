import { accuracy, expectedMs, isKnown, type Climber } from "./climber";

// How long a ledge lasts. It goes by how long this child takes, and there is
// less of it to spare the higher he is: that is what ends a climb.

/** About how long a climb should be, if nothing goes wrong. */
const CLIMB_MS = 112_000;
/** From one ledge to the next, once it is tapped. */
export const HOP_MS = 550;
/** How many times as long as they need: on the first ledge, and at the top. */
const AT_FIRST = 3.4;
const AT_TOP = 0.8;
/** From here on it is time to come down. */
const LATE_MS = 75_000;
const SHORTEST_MS = 900;
/** Slower and more often right, or quicker: this is what it aims at. */
export const AIM = 0.85;

/** How many ledges make a climb for this child. */
export function usualClimb(climber: Climber): number {
  // Half by what they know, and half by how quick they are at all: sums that
  // are harder must not leave his line out of reach.
  const known = Object.keys(climber.facts).filter((id) => isKnown(climber, id));
  const usual = climber.pace * 1.35;
  const own = known.length
    ? known.reduce((sum, id) => sum + expectedMs(climber, id), 0) / known.length
    : usual;
  return Math.min(
    60,
    Math.max(12, CLIMB_MS / (Math.sqrt(usual * own) + HOP_MS))
  );
}

/** How many times as long as they need a ledge lasts. */
export function slack(height: number, usual: number, playedMs: number) {
  const up = AT_FIRST * (AT_TOP / AT_FIRST) ** (height / usual);
  const late = Math.max(0, playedMs - LATE_MS) / 20_000;
  return up * 0.5 ** late;
}

/**
 * How long the ink lasts under him for this sum. null: for ever, because it is
 * one they are still learning.
 */
export function inkFor(
  climber: Climber,
  id: string,
  at: { height: number; usual: number; playedMs: number }
): number | null {
  // Nothing runs out from under him on the ground.
  if (!climber.isFound || at.height === 0 || !isKnown(climber, id)) return null;
  const kinder = 1 + (AIM - (accuracy(climber) ?? AIM)) * 1.5;
  return Math.max(
    SHORTEST_MS,
    expectedMs(climber, id) *
      slack(at.height, at.usual, at.playedMs) *
      Math.min(1.35, Math.max(0.9, kinder))
  );
}
