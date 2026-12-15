import {
  FELICITY_DECK_Z,
  FELICITY_TOP_Z,
  FELICITY_VENTS,
} from "@/lib/shipwreck/ships/felicity";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  CARS_ABOARD,
  CAR_MAKES,
  CARS_TOTAL,
  type CarMake,
} from "@/lib/shipwreck/felicity/carsToasted";
import { createHullSurface } from "../model/hullSurface";
import { BLUE_TOP_Z, felicityShell } from "../model/felicityShape";

/**
 * Where the Felicity Ace's fire shows and where her cars are parked (her
 * spec's R8; README "The Felicity Ace's burning cars"). Pure. Ship frame:
 * x forward, y to port, z up from the keel.
 */

/** A hole in her side (or a hatch on her top deck) the fire shows at. */
export interface Vent {
  x: number;
  y: number;
  z: number;
  /** The way out of it across her: 1 port, −1 starboard, 0 up. */
  out: -1 | 0 | 1;
  /** The car deck behind it (0 the bottom one). */
  deck: number;
}

/** A steady pseudo-random 0–1 for `i`. */
export function rand(i: number, salt = 0): number {
  const v = Math.sin(i * 127.1 + salt * 311.7 + 74.7) * 43758.5453;
  return v - Math.floor(v);
}

/** The car deck a height is on (0 the bottom one). */
export function deckAt(z: number): number {
  let d = 0;
  for (let i = 0; i < FELICITY_DECK_Z.length; i += 1)
    if (z >= FELICITY_DECK_Z[i]) d = i;
  return d;
}

/** Her vents, mooring openings and top hatches; on another ship in her
 *  story, spots along her sides and over her top. */
export function fireVents(spec: ShipSpec): Vent[] {
  const out: Vent[] = [];
  if (spec.id === "felicity") {
    const shell = felicityShell(createHullSurface(spec), spec.beam);
    const side = (x: number, z: number, s: 1 | -1) =>
      out.push({
        x,
        y: s * (shell.halfBreadth(x, z) + 0.3),
        z,
        out: s,
        deck: deckAt(z),
      });
    for (const v of FELICITY_VENTS)
      side(v.x ?? 0, (v.zLow + v.zHigh) / 2, v.side === "port" ? 1 : -1);
    for (const s of [1, -1] as const) {
      for (const x of [-92, 72, 82, 92]) side(x, BLUE_TOP_Z + 1.6, s);
      side(-38, 16.5, s);
      side(-61.5, 16.2, s);
    }
    for (const x of [-72, -48, -24, 0, 24, 40])
      out.push({
        x,
        y: (rand(x) - 0.5) * 16,
        z: FELICITY_TOP_Z,
        out: 0,
        deck: 11,
      });
    return out;
  }
  const xs = spec.stations.map((s) => s.x);
  const stern = Math.min(...xs);
  const length = Math.max(...xs) - stern;
  for (let k = 0; k < 14; k += 1) {
    const s = k % 2 === 0 ? 1 : -1;
    const up = k % 3 === 0;
    out.push({
      x: stern + length * (0.14 + (0.72 * k) / 13),
      y: up ? 0 : (s * spec.beam) / 2,
      z: up ? spec.depth + 1 : spec.depth * 0.85,
      out: up ? 0 : s,
      deck: Math.round((k / 13) * 11),
    });
  }
  return out;
}

export interface ParkedCar {
  x: number;
  y: number;
  z: number;
  deck: number;
  make: CarMake;
  /** 0–1: when in its deck's burning it goes. */
  order: number;
}

const CAR_STEP_X = 5;
const CAR_STEP_Y = 2.25;

/**
 * All 3,965 of her cars, parked nose to tail across her twelve decks. How
 * they were stowed is not published: the rows, and which make stands
 * where, are ours; how many of each is sourced (`CARS_ABOARD`).
 */
export function parkedCars(spec: ShipSpec): ParkedCar[] {
  const hull = createHullSurface(spec);
  const shell = felicityShell(hull, spec.beam);
  const slots: { x: number; y: number; z: number; deck: number }[] = [];
  FELICITY_DECK_Z.forEach((z, deck) => {
    for (let x = -90; x <= 92; x += CAR_STEP_X) {
      const edge = (px: number) =>
        z + 0.6 < hull.zTop(px)
          ? hull.halfBreadth(px, z + 0.6)
          : shell.halfBreadth(px, z + 0.6);
      const half = Math.min(edge(x - 2.4), edge(x + 2.4)) - 1.4;
      const n = Math.floor((2 * half) / CAR_STEP_Y) + 1;
      if (half <= 0) continue;
      for (let k = 0; k < n; k += 1)
        slots.push({ x, y: (k - (n - 1) / 2) * CAR_STEP_Y, z, deck });
    }
  });
  if (slots.length < CARS_TOTAL)
    throw new Error(`room for only ${slots.length} cars`);
  // The makes, dealt out evenly over her decks.
  const deal = CAR_MAKES.flatMap((make) =>
    Array.from({ length: CARS_ABOARD[make] }, (_, i) => ({
      make,
      at: (i + 0.5) / CARS_ABOARD[make],
    }))
  ).sort((a, b) => a.at - b.at);
  return deal.map(({ make }, i) => {
    const s = slots[Math.floor((i * slots.length) / CARS_TOTAL)];
    return { ...s, make, order: rand(i, 3) };
  });
}
