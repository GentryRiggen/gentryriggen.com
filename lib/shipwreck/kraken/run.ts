import { defaultWreckOf, getShip, specFor } from "../ships";
import { REVENGE_HOLD } from "../ships/revenge";
import { storyIdOf, type Opening, type ShipSpec } from "../ships/types";
import { krakenShipOf } from "./ships";

/**
 * "The kraken", a sailors' tale of ours: a ship lying becalmed out in deep
 * water, and the monster that comes up round her (`ships.ts`: which ships,
 * and how each fights back). Two runs, one after the other in the same spot:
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

/** Shown seconds of the fight's run. */
export const KRAKEN_TIMES = {
  /** Every arm is round her by now: the time waits here. */
  hold: 22,
  /** She is away, and the card comes. */
  end: 36,
} as const;

/** What it tears open as it drags the Queen Anne's Revenge under (ours):
 *  all along her. */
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

/** How much wider open her upper works are than her hull: the sea reaches
 *  them late, and has less push. */
const UPPER_WIDER = 4;

/** The same for any other ship: every main space of hers, one side then the
 *  other, by how long it is, so she goes down on an even keel. */
function tearsOf(spec: ShipSpec, areaM2: number): readonly Opening[] {
  const main = spec.compartments;
  const long = main.reduce((a, c) => a + c.toX - c.fromX, 0);
  const hull = main.flatMap((c) => {
    // (One long space: a hole every few metres of it, or she'd tip.)
    const n = Math.max(1, Math.round((c.toX - c.fromX) / (long / 4)));
    return Array.from({ length: n }, (_, i): Opening => {
      const x = c.fromX + ((c.toX - c.fromX) * (i + 0.5)) / n;
      return {
        compartmentId: c.id,
        areaM2: (areaM2 * (c.toX - c.fromX)) / long / n,
        zLow: spec.draught * 0.2,
        zHigh: spec.draught * 1.35,
        x,
        // (Her side tanks on their own side.)
        side:
          c.span && c.span.side !== "centre"
            ? c.span.side
            : (main.indexOf(c) + i) % 2 === 0
              ? "port"
              : "starboard",
      };
    });
  });
  // Her upper works too, both sides alike, low down in each: with their air
  // in, a tall ship would hang there from them.
  const upper = spec.superstructure.flatMap((b): Opening[] => {
    if (!b.id) return [];
    const foot = b.baseZ ?? spec.sheerZ((b.fromX + b.toX) / 2);
    // (By the room in it, against the hull's: they fill in about as long.)
    const room = (b.toX - b.fromX) * (b.topZ - foot);
    const m2 = (areaM2 * UPPER_WIDER * room) / (long * spec.draught);
    return [0.2, 0.5, 0.8].flatMap((f) =>
      (["port", "starboard"] as const).map((side) => ({
        compartmentId: b.id!,
        areaM2: m2 / 6,
        zLow: foot + 0.5,
        zHigh: b.topZ - 0.5,
        x: b.fromX + (b.toX - b.fromX) * f,
        side,
      }))
    );
  });
  return [...hull, ...upper];
}

/** The weight of it hanging on her, as she fills: heavier and heavier, low
 *  down and all along her (`CargoOff`, with the sign turned). */
function pullOf(spec: ShipSpec, share: number): ShipSpec["cargoOff"] {
  const steps = 32;
  return Array.from({ length: steps }, (_, i) => ({
    t: 14 + i,
    what: "the kraken's pull",
    massT: (-share * spec.displacementT) / steps,
    x: [0.24, -0.24, 0.08, -0.08][i % 4] * spec.lbp,
    z: spec.draught * 0.6,
  }));
}

/** Her decks as it leaves them: the sea finds its way down through them
 *  (a wooden warship's gun decks would hold her up for minutes). */
function openDecks(spec: ShipSpec): ShipSpec["compartments"] {
  return spec.compartments.map((c) =>
    c.tweenDeck ? { ...c, tweenDeck: { ...c.tweenDeck, downM2PerM: 1 } } : c
  );
}

/** The holes it makes in her. */
export function krakenOpenings(spec: ShipSpec): readonly Opening[] {
  const m2 = krakenShipOf(spec.id)?.tearsM2;
  return m2 === undefined ? KRAKEN_OPENINGS : tearsOf(spec, m2);
}

/** A ship with an entry in `KRAKEN_SHIPS` meets it, in her own story (or,
 *  with none of her own, the one she plays by default). */
export function canMeetKraken(spec: Pick<ShipSpec, "id" | "story">): boolean {
  return (
    krakenShipOf(spec.id) !== null &&
    (!spec.story ||
      spec.story === spec.id ||
      spec.story === defaultWreckOf(spec.id))
  );
}

/** Can the player dive to where a run left her? Not to a ship whose real
 *  wreck the tale is kept away from. */
export function offersDive(spec: Pick<ShipSpec, "id" | "kraken">): boolean {
  return !spec.kraken || !krakenShipOf(spec.id)?.noDive;
}

/** Her boats as the kraken takes her: every one she has, a few seconds
 *  apart. */
function boatsOf(spec: ShipSpec): ShipSpec["scripted"] {
  const own = getShip(spec.id);
  const boats = (own.crossoverBoats ?? own.scripted).filter(
    (e) => e.kind === "boat-lowered"
  );
  // (A sailing ship carries two little ones.)
  if (boats.length === 0)
    return [2, 5].map((t, index) => ({
      t,
      kind: "boat-lowered" as const,
      index,
    }));
  return boats.map((e, i) => ({
    ...e,
    t: Math.round(20 + (180 * i) / boats.length) / 10,
  }));
}

/** Her spec in one of its two runs (cached: the same object each time). */
export function krakenSpec(spec: ShipSpec, run: KrakenRun): ShipSpec {
  let both = specs.get(spec);
  const it = krakenShipOf(spec.id);
  if (!it) return spec;
  if (!both) {
    // Every ship meets it in the same sea, the Queen Anne's Revenge's:
    // nothing of another ship's own story comes along (her place, her
    // clock, her words, her iceberg).
    const there =
      storyIdOf(spec) === "revenge" ? spec : specFor(spec.id, "revenge");
    const base: ShipSpec = {
      ...there,
      seaDepthM: it.seaDepthM,
      // The open sea: no bar, no beach, no way on her, not a breath of wind.
      seabed: undefined,
      aground: undefined,
      headway: undefined,
      heel: undefined,
      // (It is let out of her as it squeezes: no air holds her up.)
      trappedAir: undefined,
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
        compartments:
          it.tearsM2 === undefined ? there.compartments : openDecks(there),
        realNight: krakenOpenings(there),
        scripted: boatsOf(there),
        cargoOff: it.pull ? pullOf(there, it.pull) : undefined,
      },
    };
    specs.set(spec, both);
  }
  return both[run];
}
