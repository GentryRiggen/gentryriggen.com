import { REVENGE_HOLD } from "../ships/revenge";
import type { Opening, ShipSpec } from "../ships/types";

/**
 * "The kraken" (the Queen Anne's Revenge), a sailors' tale of ours: her
 * ship lying becalmed out in deep water, and the monster that comes up
 * round her. Two runs, one after the other in the same spot:
 *
 * - `fight`: she floats whole. The time plays to `KRAKEN_TIMES.hold` and
 *   waits there while the fight is on (`fight.ts`, the player's cannons
 *   decide it), then on to `end`, once it has let go: she got away.
 * - `lost`: it has dragged her down. An ordinary sinking from the first
 *   moment, so her end card, her people's rescue and the dive are the ones
 *   every run has.
 *
 * Her own evening (the sandbar) is left as it is.
 */
export type KrakenRun = "fight" | "lost";

/** The sea here (m, ours): deep enough to cover her mastheads. */
export const KRAKEN_SEA_M = 44;

/** Shown seconds of the fight's run. */
export const KRAKEN_TIMES = {
  /** Every arm is round her by now: the time waits here. */
  hold: 22,
  /** She is away, and the card comes. */
  end: 36,
} as const;

/** What it tears open as it drags her under (ours): all along her. */
export const KRAKEN_OPENINGS: readonly Opening[] = (
  [
    [8, "port"],
    [2, "starboard"],
    [-3, "port"],
    [-9, "starboard"],
  ] as const
).map(([x, side], i) => ({
  compartmentId: REVENGE_HOLD,
  areaM2: 1.6,
  zLow: 0.4,
  zHigh: 2.2,
  x,
  side,
  ...(i > 0 ? { t: i * 1.5 } : {}),
}));

const specs = new WeakMap<ShipSpec, Record<KrakenRun, ShipSpec>>();

/** Only she, in her own story, meets it. */
export function canMeetKraken(spec: Pick<ShipSpec, "id" | "story">): boolean {
  return spec.id === "revenge" && (!spec.story || spec.story === "revenge");
}

/** Her spec in one of its two runs (cached: the same object each time). */
export function krakenSpec(spec: ShipSpec, run: KrakenRun): ShipSpec {
  let both = specs.get(spec);
  if (!both) {
    const base: ShipSpec = {
      ...spec,
      seaDepthM: KRAKEN_SEA_M,
      // The open sea: no bar, no beach, no way on her, not a breath of wind.
      seabed: undefined,
      aground: undefined,
      headway: undefined,
      heel: undefined,
      preRollS: 0,
      realNight: [],
      scripted: [],
    };
    both = {
      fight: {
        ...base,
        kraken: "fight",
        endS: KRAKEN_TIMES.end + 4,
        shelter: { t: KRAKEN_TIMES.end, name: "The kraken is gone" },
      },
      lost: {
        ...base,
        kraken: "lost",
        realNight: KRAKEN_OPENINGS,
        scripted: [2, 5].map((t, index) => ({
          t,
          kind: "boat-lowered" as const,
          index,
        })),
      },
    };
    specs.set(spec, both);
  }
  return both[run];
}
