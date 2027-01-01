/**
 * Hold it!: a set amount of earth, a town to keep dry, and floods that grow
 * until one gets there. No clock between them: after each one held the town
 * offers help, and the next comes when it is let come.
 */
import {
  CART,
  dryUpTo,
  hasBoon,
  layClay,
  offerOf,
  OPENS_UP,
  wetAfter,
} from "./boons";
import { underOf, waterAt } from "./sim";
import { crest } from "./tank";
import type { BoonId, Field, Hold, SessionEvent, Valley } from "./types";

/** Seconds a flood runs, and then dies down and goes by. */
export const RUNS = 10;
export const FALLS = 6;
/** The gate is shut this long before it counts as held: the wave is still on
 * its way through the town when the last of it has left the gate. */
const GOES_BY = 2;
/** It comes as a wave, this much higher than what follows, for so long. */
const WAVE = 0.7;
const WAVE_FOR = 3;
/** The first is this much of what it would be: it shows where water comes. */
const FIRST = 0.75;
/** Each flood grows by more than the one before did: nobody holds for ever. */
const GROWS = 0.03;
/** How fast the first flood wears walls; the second four times that, the third
 * nine. */
const FURY = 0.018;
/** Of the first earth: a gift after each flood, and what a blast costs. */
const GIFT = 0.18;
const BLAST = 0.05;
/** What digging in the valley's own ground can add, all told. */
const FROM_THE_LAND = 0.5;
export const STONE_COSTS = 3;

export interface HoldRun {
  readonly hold: Hold;
  readonly valley: Valley;
  readonly homes: readonly { x: number; z: number }[];
  readonly dice: () => number;
  wetFor: number;
  /** Earth that may still be dug out of the valley's own ground. */
  landLeft: number;
  /** What was offered the last time. */
  offered: readonly BoonId[];
}

const empty = (valley: Valley): Hold => ({
  stage: "build",
  earthLeft: valley.hold.earth,
  flood: 0,
  held: 0,
  left: 0,
  offer: null,
  boons: [],
});

/** The houses of the town that a flood mustn't get to. */
export function homesIn(valley: Valley): readonly { x: number; z: number }[] {
  const { town } = valley.hold;
  return valley.things.filter(
    (put) =>
      put.kind === "house" &&
      Math.hypot(put.x - town.x, put.z - town.z) <= town.r
  );
}

export function newHold(valley: Valley, dice: () => number): HoldRun {
  const { earth } = valley.hold;
  return {
    hold: empty(valley),
    valley,
    homes: homesIn(valley),
    dice,
    wetFor: 0,
    landLeft: earth * FROM_THE_LAND,
    offered: [],
  };
}

/** The field has been put back, so what the town did to it is gone too. */
export function holdAgain(run: HoldRun): void {
  Object.assign(run.hold, empty(run.valley));
  run.wetFor = 0;
  run.landLeft = run.valley.hold.earth * FROM_THE_LAND;
  run.offered = [];
}

/** The player lets the next flood come, once any help is picked. */
export function startFlood(run: HoldRun, field: Field): SessionEvent[] {
  const { hold } = run;
  if (hold.stage !== "build" || hold.offer) return [];
  hold.flood = hold.held + 1;
  hold.stage = "flood";
  hold.left = RUNS + FALLS;
  run.wetFor = 0;
  underOf(field).fury = FURY * hold.flood ** 2 * (run.valley.hold.wear ?? 1);
  return [
    { kind: "flood", n: hold.flood },
    { kind: "surge", size: Math.min(1, 0.4 + hold.flood * 0.1) },
  ];
}

/** How hard the river should run now, in gates. */
export function floodFlow({ hold, valley }: HoldRun): number {
  if (hold.stage !== "flood") return 0;
  const since = RUNS + FALLS - hold.left;
  const n = hold.flood;
  const grown = 1 + (n + GROWS * n ** 3) * valley.hold.step;
  const full = n === 1 ? grown * FIRST : grown;
  const dying = Math.max(0, (hold.left - GOES_BY) / (FALLS - GOES_BY));
  const wave = crest(since, Math.max(0, 1 - since / WAVE_FOR));
  return full * (1 + WAVE * wave) * Math.min(1, dying);
}

/** More water than `most` stands at one of these doors. */
export function isAnyWet(
  homes: HoldRun["homes"],
  field: Field,
  most: number
): boolean {
  return homes.some(({ x, z }) => {
    const deep =
      waterAt(field, x, z) * 2 +
      waterAt(field, x + 1.5, z) +
      waterAt(field, x - 1.5, z) +
      waterAt(field, x, z + 1.5) +
      waterAt(field, x, z - 1.5);
    return deep / 6 > most;
  });
}

export function stepHold(
  run: HoldRun,
  field: Field,
  dt: number
): SessionEvent[] {
  const { hold, valley } = run;
  if (hold.stage !== "flood") return [];
  const isWet = isAnyWet(run.homes, field, dryUpTo(hold));
  run.wetFor = isWet ? run.wetFor + dt : 0;
  if (run.wetFor > wetAfter(hold)) {
    hold.stage = "over";
    hold.left = 0;
    return [{ kind: "hold-over", held: hold.held }];
  }
  hold.left = Math.max(0, hold.left - dt);
  if (hold.left > 0) return [];
  hold.held = hold.flood;
  hold.flood++;
  hold.stage = "build";
  hold.earthLeft += valley.hold.earth * GIFT;
  const offer = offerOf(hold, run.offered, run.dice);
  hold.offer = run.offered = offer;
  return [
    { kind: "held", n: hold.held },
    { kind: "offer", boons: offer },
  ];
}

export function pickBoon(run: HoldRun, field: Field, id: BoonId): void {
  const { hold, valley } = run;
  if (!hold.offer?.includes(id)) return;
  hold.boons.push(id);
  hold.offer = null;
  if (id === "cart") hold.earthLeft += valley.hold.earth * CART;
  if (id === "spade") run.landLeft += valley.hold.earth * OPENS_UP;
  if (id === "clay") layClay(field);
}

/** While the town asks which help you want, and once it is over. */
export const isBusy = ({ hold }: HoldRun): boolean =>
  hold.offer !== null || hold.stage === "over";

/** Pays for a blast, less for a small one; null if there isn't earth enough. */
export function payBlast(run: HoldRun, size: number): number | null {
  const cost = run.valley.hold.earth * BLAST * size;
  if (run.hold.earthLeft < cost) return null;
  run.hold.earthLeft -= cost;
  return cost;
}

/** Gives back what it cost. */
export function pay(run: HoldRun, earth: number, isStone: boolean): number {
  const { hold } = run;
  const dear = isStone && !hasBoon(hold, "masons") ? STONE_COSTS : 1;
  const cost = Math.min(hold.earthLeft, earth * dear);
  hold.earthLeft -= cost;
  return cost;
}

/**
 * Dug earth goes back in the bucket. What was piled comes back whole; the
 * valley's own ground gives only so much, or the hill would be a dam for free.
 */
export function gather(
  run: HoldRun,
  earth: number,
  isHeap: boolean
): { got: number; fromLand: number } {
  const most = earth * (hasBoon(run.hold, "spade") ? 2 : 1);
  const got = isHeap ? earth : Math.min(most, run.landLeft);
  if (!isHeap) run.landLeft -= got;
  run.hold.earthLeft += got;
  return { got, fromLand: isHeap ? 0 : got };
}

/** A swipe is taken back: so is what it cost, and what it brought. */
export function refund(run: HoldRun, spent: number, dugOut: number): void {
  run.hold.earthLeft = Math.max(0, run.hold.earthLeft + spent);
  run.landLeft += dugOut;
}
