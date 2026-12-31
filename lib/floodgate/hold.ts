/**
 * Hold it!: a set amount of earth, a town to keep dry, and floods that grow until
 * one gets there. All the time in the world before the first; a breather between.
 */
import { waterAt } from "./sim";
import type { Field, Hold, SessionEvent, Valley } from "./types";

/** Seconds a flood runs, and then dies down. */
export const RUNS = 14;
export const FALLS = 6;
/** After a flood: a moment to cheer, then the next is announced and comes. */
const CHEER = 1.5;
export const BREATHER = 6;
/** Water this deep round a house for this long, and the town is wet. */
const WET = 0.35;
const WET_FOR = 1;
/** Of the first earth: a gift after each flood, and what a blast costs. */
const GIFT = 0.12;
const BLAST = 0.05;
/** What digging in the valley's own ground can add, all told. */
const FROM_THE_LAND = 0.5;
export const STONE_COSTS = 3;

export interface HoldRun {
  readonly hold: Hold;
  readonly valley: Valley;
  readonly homes: readonly { x: number; z: number }[];
  wetFor: number;
  /** Earth that may still be dug out of the valley's own ground. */
  landLeft: number;
}

const empty = (valley: Valley): Hold => ({
  stage: "build",
  earthLeft: valley.hold.earth,
  flood: 0,
  held: 0,
  left: 0,
});

export function newHold(valley: Valley): HoldRun {
  const { town, earth } = valley.hold;
  return {
    hold: empty(valley),
    valley,
    homes: valley.things.filter(
      (put) =>
        put.kind === "house" &&
        Math.hypot(put.x - town.x, put.z - town.z) <= town.r
    ),
    wetFor: 0,
    landLeft: earth * FROM_THE_LAND,
  };
}

export function holdAgain(run: HoldRun): void {
  Object.assign(run.hold, empty(run.valley));
  run.wetFor = 0;
  run.landLeft = run.valley.hold.earth * FROM_THE_LAND;
}

/** Now: the first flood, or the next one before its time. */
export function startFlood(run: HoldRun): SessionEvent[] {
  const { hold } = run;
  if (hold.stage !== "build") return [];
  const isNews = hold.held === 0 || hold.left > BREATHER;
  hold.flood = hold.held + 1;
  hold.stage = "flood";
  hold.left = RUNS + FALLS;
  return isNews ? [{ kind: "flood", n: hold.flood }] : [];
}

/** How hard the river should run now, in gates. */
export function floodFlow({ hold, valley }: HoldRun): number {
  if (hold.stage !== "flood") return 0;
  const full = 1 + hold.flood * valley.hold.step;
  return full * Math.min(1, hold.left / FALLS);
}

function isTownWet({ homes }: HoldRun, field: Field): boolean {
  return homes.some(({ x, z }) => {
    const deep =
      waterAt(field, x, z) * 2 +
      waterAt(field, x + 1.5, z) +
      waterAt(field, x - 1.5, z) +
      waterAt(field, x, z + 1.5) +
      waterAt(field, x, z - 1.5);
    return deep / 6 > WET;
  });
}

export function stepHold(
  run: HoldRun,
  field: Field,
  dt: number
): SessionEvent[] {
  const { hold, valley } = run;
  if (hold.stage === "over" || (hold.stage === "build" && hold.held === 0)) {
    return [];
  }
  run.wetFor = isTownWet(run, field) ? run.wetFor + dt : 0;
  if (run.wetFor > WET_FOR) {
    hold.stage = "over";
    hold.left = 0;
    return [{ kind: "hold-over", held: hold.held }];
  }
  const before = hold.left;
  hold.left = Math.max(0, before - dt);
  if (hold.stage === "flood") {
    if (hold.left > 0) return [];
    hold.held = hold.flood;
    hold.flood++;
    hold.stage = "build";
    hold.left = CHEER + BREATHER;
    hold.earthLeft += valley.hold.earth * GIFT;
    return [{ kind: "held", n: hold.held }];
  }
  if (hold.left <= 0) return startFlood(run);
  if (before > BREATHER && hold.left <= BREATHER) {
    return [{ kind: "flood", n: hold.flood }];
  }
  return [];
}

export function canBlast(run: HoldRun): boolean {
  const cost = run.valley.hold.earth * BLAST;
  if (run.hold.earthLeft < cost) return false;
  run.hold.earthLeft -= cost;
  return true;
}

export function pay(run: HoldRun, earth: number): void {
  run.hold.earthLeft = Math.max(0, run.hold.earthLeft - earth);
}

/**
 * Dug earth goes back in the bucket. What was piled comes back whole; the
 * valley's own ground gives only so much, or the hill would be a dam for free.
 */
export function gather(run: HoldRun, earth: number, isHeap: boolean): void {
  const got = isHeap ? earth : Math.min(earth, run.landLeft);
  if (!isHeap) run.landLeft -= got;
  run.hold.earthLeft += got;
}
