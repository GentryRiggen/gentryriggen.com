import type { Opening, ShipSpec } from "./types";

/**
 * A melt (`cause: "melt"`, the Ice Cream Ship's hot day, or a ship in it):
 * nothing hits her. The sun melts what is on top of her, the drips soak
 * into her waffle, and the soggy places let the sea in. Stated rules (ours)
 * for what a What if changes; the sim does the rest with the physics every
 * ship has.
 *
 * - A cloudy day: everything takes `CLOUDY_SLOWER` times as long, and the
 *   soggy places are `CLOUDY_SHARE` as big.
 * - A giant umbrella: she never melts.
 * - Dipped in chocolate: the top melts, but no water gets through. (Real
 *   cones have a chocolate lining for just this.)
 */

/** What a What if changes (`SimOptions`, the snag's own three switches):
 *  each false on the hot day of the story. */
export interface MeltChoice {
  /** A cloudy day. */
  slowIn?: boolean;
  /** The giant umbrella. */
  steerClear?: boolean;
  /** Dipped in chocolate. */
  doorsClosed?: boolean;
}

export const CLOUDY_SLOWER = 1.8;
const CLOUDY_SHARE = 0.45;

/** Shown seconds of the story after the first drip. */
export const MELT_TIMES = {
  /** Her waffle goes soft. */
  soggy: 40,
  /** The cherry rolls off. */
  cherry: 84,
  /** The first penguin jumps in; the others follow. */
  hop: 150,
  /** The mint scoop slides over the side. */
  slide: 190,
  /** All of her top is a puddle. */
  puddle: 400,
  /** Where a run she lives through ends. */
  safe: 260,
} as const;

/** How many times slower she melts than on the hot day; 0: she doesn't. */
export function meltPace(choice: MeltChoice = {}): number {
  if (choice.steerClear) return 0;
  return choice.slowIn ? 1 / CLOUDY_SLOWER : 1;
}

/** How far her top has melted at t: 0 frozen to 1 a puddle. */
export function meltAt(t: number, choice: MeltChoice = {}): number {
  const u = Math.max(0, t) * meltPace(choice);
  return Math.min(1, u / MELT_TIMES.puddle);
}

/** When something of hers happens in this run (null: never). */
export function meltTime(
  what: keyof typeof MELT_TIMES,
  choice: MeltChoice = {}
): number | null {
  const pace = meltPace(choice);
  return pace > 0 ? MELT_TIMES[what] / pace : null;
}

/**
 * A melt story's run as the What if chooses it (`SimOptions` `slowIn`,
 * `steerClear`, `doorsClosed`). Any other ship: as she is.
 */
export function meltRun<O extends object>(
  spec: ShipSpec,
  openings: readonly O[],
  choice: MeltChoice
): { spec: ShipSpec; openings: readonly O[] } {
  if (
    spec.cause !== "melt" ||
    (!choice.slowIn && !choice.steerClear && !choice.doorsClosed)
  )
    return { spec, openings };
  const isDry = choice.steerClear === true || choice.doorsClosed === true;
  const open = <T extends object>(list: readonly T[]): readonly T[] =>
    isDry
      ? []
      : list.map((o) => {
          if (!("areaM2" in o)) return o;
          const hole = o as unknown as Opening;
          return {
            ...o,
            areaM2: hole.areaM2 * CLOUDY_SHARE,
            ...(hole.t ? { t: hole.t * CLOUDY_SLOWER } : {}),
          };
        });
  return {
    spec: {
      ...spec,
      realNight: open(spec.realNight) as readonly Opening[],
      // Nobody has to leave a ship that stays dry.
      scripted: isDry ? [] : spec.scripted,
      shelter: isDry
        ? {
            t: MELT_TIMES.safe,
            name: choice.steerClear ? "Cool in the shade" : "Safe in chocolate",
          }
        : undefined,
    },
    openings: open(openings),
  };
}
