import { FELICITY_DECK_Z, felicityClock } from "../ships/felicity";
import type { ShipSpec } from "../ships/types";

/**
 * The Felicity Ace's fire over her story clock (her R4): a look, not the
 * sim's. One pure function feeds the scene, the "cars toasted" counter,
 * the alarms and the captions, so they always agree.
 *
 * The days are sourced (her design's timeline): a fire on the morning of
 * 16 February, burning for days, dying down about the 22nd, no flames but
 * still very hot midships on the 24th and 25th. Which deck it started in,
 * how fast it spread and every hour here are ours.
 *
 * Clock seconds count from 06:00 on Day 1 (`storyClockS(spec, t)` gives
 * them from shown seconds).
 */

/** Her car decks, bottom first: index 0 is deck 1. */
export const FIRE_DECKS = FELICITY_DECK_Z.length;
/** Where it starts (ours: a middle deck, forward of midships). */
export const FIRE_START = { deck: 6, x: 24 } as const;

const HOUR = 3600;
/** One deck up every 1.5 hours: fire climbs (ours). */
const UP_S = 1.5 * HOUR;
/** One deck down every 2¾ hours (ours). */
const DOWN_S = 2.75 * HOUR;
/** A deck's heat comes up over this long once the fire reaches it (ours). */
const CATCH_S = 1.5 * HOUR;
/** A deck's cars are all burnt this long after the fire reaches it (ours:
 *  she burned hard for days, so the last go on Day 6). Most go early. */
const BURN_OUT_S = 110 * HOUR;

/** [clock s, 0–1] how hard what has caught is burning: flat out to the end
 *  of Day 6, dying down through Day 7, then only hot until the tow. */
const HEAT: readonly (readonly [number, number])[] = [
  [felicityClock(7, 0), 1],
  [felicityClock(7, 18), 0.4],
  [felicityClock(9, 12), 0.3],
  [felicityClock(10, 6), 0],
];
/** [clock s, 0–1] the open flames' share: gone by the evening of Day 7. */
const FLAMES: readonly (readonly [number, number])[] = [
  [felicityClock(7, 0), 1],
  [felicityClock(7, 18), 0],
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function lerpTable(
  table: readonly (readonly [number, number])[],
  t: number
): number {
  if (t <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i += 1) {
    const [t1, v1] = table[i];
    if (t > t1) continue;
    const [t0, v0] = table[i - 1];
    return v0 + ((t - t0) * (v1 - v0)) / (t1 - t0);
  }
  return table[table.length - 1][1];
}

/** When the fire reaches car deck `deck` (0 the bottom one), clock s. */
export function deckCatchesAt(deck: number): number {
  const d = deck - FIRE_START.deck;
  return d >= 0 ? d * UP_S : -d * DOWN_S;
}

export interface FireState {
  /** Each car deck's heat now, 0–1, bottom deck first. */
  decks: readonly number[];
  /** Each car deck's share of cars burnt so far, 0–1 (never goes back). */
  burnt: readonly number[];
  /** The whole ship's open flames now, 0–1. */
  flames: number;
}

const NO_FIRE: FireState = {
  decks: new Array<number>(FIRE_DECKS).fill(0),
  burnt: new Array<number>(FIRE_DECKS).fill(0),
  flames: 0,
};

/** Does this spec's story have the fire (hers, or a ship in her place; not
 *  the What if "The fire never starts")? */
export function hasCarFire(
  ship: Pick<ShipSpec, "cause" | "fireNeverStarts">
): boolean {
  return ship.cause === "carfire" && ship.fireNeverStarts !== true;
}

/** The fire at clock `clockS`; nothing burning before it starts, in her
 *  What if with no fire, or in any other story. */
export function fireState(
  clockS: number,
  ship: Pick<ShipSpec, "cause" | "fireNeverStarts">
): FireState {
  if (!hasCarFire(ship) || !(clockS > 0)) return NO_FIRE;
  const hard = lerpTable(HEAT, clockS);
  const decks: number[] = [];
  const burnt: number[] = [];
  let caught = 0;
  for (let i = 0; i < FIRE_DECKS; i += 1) {
    const since = clockS - deckCatchesAt(i);
    const c = clamp01(since / CATCH_S);
    caught += c;
    decks.push(c * hard);
    const left = 1 - clamp01(since / BURN_OUT_S);
    burnt.push(1 - left * left);
  }
  return {
    decks,
    burnt,
    flames: (caught / FIRE_DECKS) * lerpTable(FLAMES, clockS),
  };
}

/** [clock s, 0–1] how many car alarms are going (her R8, a joke and ours):
 *  a chorus as the heat climbs through her decks, thinning out as the cars
 *  go quiet, the last sad bleeps on Day 7. */
const ALARMS: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.2 * HOUR, 0.35],
  [8 * HOUR, 1],
  [felicityClock(3, 0), 0.9],
  [felicityClock(6, 0), 0.25],
  [felicityClock(7, 12), 0.08],
  [felicityClock(7, 18), 0],
];

/** How loud the car-alarm chorus is at `clockS`, 0–1: none with no fire,
 *  nor on another ship in her story (she carries no cars, R12). */
export function alarmLevel(
  clockS: number,
  ship: Pick<ShipSpec, "id" | "cause" | "fireNeverStarts">
): number {
  if (ship.id !== "felicity" || !hasCarFire(ship) || clockS <= 0) return 0;
  return lerpTable(ALARMS, clockS);
}
