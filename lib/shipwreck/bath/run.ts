import { crossover } from "../ships/crossover";
import { getShip } from "../ships";
import { leaksEverywhere } from "../ships/quarry";
import type { Opening, ShipId, ShipSpec, WreckId } from "../ships/types";
import { createSimRunner, type SimRunner } from "../sim/run";
import { createStoryReplayRunner } from "../sim/storyReplay";

/**
 * Bath time (1.70): any ship as a 3D-printed toy in a bathtub. The toy is
 * the real ship in every number (metres, tonnes) in water as deep as she
 * is long, so the sinking is the game's own sim; the scene draws her as a
 * 30 cm print (`tub.ts`) and `pace.ts` plays the hours as a minute.
 */

/** What happens to her in the bath. */
export const TROUBLES = ["ice", "duck", "splash", "holes"] as const;
export type Trouble = (typeof TROUBLES)[number];

/**
 * Whose story each trouble is. The first three copy that ship's own
 * sinking move for move (`createStoryReplayRunner`), so every ship goes
 * down the way the trouble promises; the holes are the player's and run on
 * her own physics, stripped bare like the $1 Yacht's guests.
 */
export const TROUBLE_STORY: Record<Trouble, WreckId> = {
  // An ice cube down her side: her bow fills and she snaps in two.
  ice: "titanic",
  // The rubber duck rams her: she rolls over onto her side.
  duck: "empress",
  // The duck's cannonball: the wave turns her upside down.
  splash: "poseidon",
  holes: "winterhaven",
};

/** A hole poked in her, where the player tapped (ship frame, m). */
export interface Poke {
  x: number;
  /** + to port. */
  y: number;
  /** Over the keel. */
  z: number;
}

/** A poked hole's radius, as a share of her length (a 30 cm print's 4.5 mm). */
export const POKE_RADIUS_SHARE = 0.015;
/** A holed ship still up after this long (shown s) is one that floats. */
export const HOLES_END_S = 3600;
/** This many and there is no saving any ship: a sieve. */
export const SIEVE_POKES = 8;
/** The most holes at once. */
export const MAX_POKES = 12;

/** The water is as deep as she is long: a 30 cm print in 30 cm of bath. */
export function bathDepth(ship: Pick<ShipSpec, "loa">): number {
  return Math.round(ship.loa * 10) / 10;
}

/** A ship put in the bath: still water, no way on, a flat floor. */
function inBath(spec: ShipSpec): ShipSpec {
  return {
    ...spec,
    seaDepthM: bathDepth(spec),
    seabed: undefined,
    headway: undefined,
    shelter: undefined,
    moored: undefined,
    smallCraft: undefined,
  };
}

/** The spec a bath run uses: her, in the trouble's story, in the tub. */
export function bathSpec(ship: ShipId, trouble: Trouble): ShipSpec {
  const story = TROUBLE_STORY[trouble];
  const own = getShip(ship);
  return inBath(story === ship ? own : crossover(own, getShip(story)));
}

/** The holes as the sim takes them: in the room each was poked into. */
export function pokeOpenings(
  spec: ShipSpec,
  pokes: readonly Poke[]
): Opening[] {
  const r = spec.loa * POKE_RADIUS_SHARE;
  const out: Opening[] = [];
  for (const p of pokes.slice(0, MAX_POKES)) {
    const side = p.y >= 0 ? "port" : "starboard";
    const near = (c: { fromX: number; toX: number }) =>
      Math.max(c.fromX - p.x, p.x - c.toX, 0);
    let room = null as ShipSpec["compartments"][number] | null;
    for (const c of spec.compartments) {
      // A wing room on the other side is not the one poked.
      if (c.span && c.span.side !== "centre" && c.span.side !== side) continue;
      if (room === null || near(c) < near(room)) room = c;
    }
    if (!room) continue;
    const x = Math.min(room.toX, Math.max(room.fromX, p.x));
    const top = spec.sheerZ(x);
    const z = Math.min(top - r, Math.max(r, p.z));
    out.push({
      compartmentId: room.id,
      areaM2: Math.PI * r * r,
      zLow: Math.max(0, z - r),
      zHigh: Math.min(top, z + r),
      x,
      side,
    });
  }
  return out;
}

/**
 * Her own openings high up (doors and windows a print has no glass in):
 * dry while she floats well, they let the bath in once enough holes have
 * brought her down to them. Without them a tall liner full of holes would
 * hang on for hours on her upper decks' air.
 */
function printedWindows(spec: ShipSpec, holes: readonly Opening[]): Opening[] {
  if (holes.length === 0) return [];
  const areaM2 = holes.reduce((sum, o) => sum + o.areaM2, 0);
  // Its leaks low in the rooms no hole is in are left out (they are dry),
  // until she is a sieve: a big liner's dry wing rooms on the side away from
  // the player would hold her up however many holes she had.
  const isSieve = holes.length >= SIEVE_POKES;
  // A sieve leaks low in the holed rooms too: holes poked over the water
  // are dry, and rooms with nothing else would keep her up for good.
  const LOW = { areaM2, zLow: 0, zHigh: isSieve ? 1 : 0 };
  const wet = isSieve ? [] : holes;
  return leaksEverywhere(spec, wet, LOW)
    .slice(wet.length)
    .filter((o) => o.zHigh > 0);
}

/** The sim of `ship` in the bath with `trouble` (and the poked holes). */
export function createBathRunner(
  ship: ShipId,
  trouble: Trouble,
  pokes: readonly Poke[] = []
): SimRunner {
  const spec = bathSpec(ship, trouble);
  if (trouble === "holes") {
    const holes = pokeOpenings(spec, pokes);
    return createSimRunner(spec, [...holes, ...printedWindows(spec, holes)], {
      endT: HOLES_END_S,
    });
  }
  const story = inBath(getShip(TROUBLE_STORY[trouble]));
  return ship === story.id
    ? createSimRunner(story, story.realNight, { portholesOpen: true })
    : createStoryReplayRunner(spec, story, createSimRunner);
}
