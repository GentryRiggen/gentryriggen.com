import type { Compartment, HullStation, ScriptedEvent } from "./types";

/**
 * A big modern cruise ship's hull, subdivision and boats (ours, on the
 * Poseidon's recipe): the Icon class's (`icon.ts`) and the Wonder of the
 * Seas's (`wonder.ts`), each at her own size. A long parallel midbody, a
 * flat bottom and a round bilge, a bulbous bow under a near-upright stem,
 * a wide transom stern whose run lifts the bottom clear of the water aft
 * of her pods; transverse bulkheads to her bulkhead deck with side tanks
 * inside a longitudinal bulkhead; her lifeboats in a row a side.
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

export function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

/** A cruise hull's form: where each part of it begins and ends. */
export interface CruiseForm {
  /** Her transom (aft end) and stem top. */
  sternX: number;
  stemX: number;
  /** Where the waterline ends forward (her breadth there narrows to 0 at
   *  6 m ahead of it). */
  stemWlX: number;
  beam: number;
  draught: number;
  /** Her bulkhead deck and the top of her hull's side shell. */
  deck1Z: number;
  hullTopZ: number;
  /** The parallel midbody. */
  midAftX: number;
  midFwdX: number;
  /** The run: the bottom rises from here aft to the transom's foot. */
  runX: number;
  transomFootZ: number;
  /** The forefoot: the bottom rises from here to the bulb's nose. */
  forefootX: number;
  bulbX: number;
  /** Deck 2's flare begins forward of here. */
  deckFlareX: number;
  /** How much her waterline narrows aft (0–1). */
  aftTaper: number;
  /** The sections' superellipse exponent amidships, and how far it falls
   *  to each end. */
  fullMid: number;
  fullFwd: number;
  fullAft: number;
  /** The heights her sections are drawn at (the bottom's added). */
  zLevels: readonly number[];
  /** How many stations, stern to stem. */
  stations: number;
}

/** Height of the section's bottom at x. */
function bottomZ(f: CruiseForm, x: number): number {
  if (x < f.runX) {
    const u = (f.runX - x) / (f.runX - f.sternX);
    return f.transomFootZ * u ** 1.5;
  }
  if (x > f.forefootX) {
    if (x <= f.bulbX) {
      // The bulb's foot.
      const u = (x - f.forefootX) / (f.bulbX - f.forefootX);
      return 2.0 * u ** 2;
    }
    // The stem: from the bulb up to the stem top under deck 2.
    const u = (x - f.bulbX) / (f.stemX - f.bulbX);
    return 2.0 + (f.hullTopZ - 0.5 - 2.0) * u ** 0.75;
  }
  return 0;
}

/** Waterline half-breadth at x (the widest under the waterline). */
function waterlineHB(f: CruiseForm, x: number): number {
  const half = f.beam / 2;
  if (x >= f.midAftX && x <= f.midFwdX) return half;
  if (x > f.midFwdX) {
    const u = Math.min(1, (x - f.midFwdX) / (f.stemWlX + 6 - f.midFwdX));
    return half * (1 - u ** 1.9);
  }
  const u = (f.midAftX - x) / (f.midAftX - f.sternX);
  return half * (1 - f.aftTaper * u ** 1.7);
}

/** Deck-2 half-breadth at x (the flare forward, the wide transom aft). */
function deckHB(f: CruiseForm, x: number): number {
  const half = f.beam / 2;
  if (x <= f.deckFlareX) {
    if (x >= f.midAftX) return half;
    const u = (f.midAftX - x) / (f.midAftX - f.sternX);
    return half * (1 - 0.16 * u ** 2);
  }
  const u = Math.min(1, (x - f.deckFlareX) / (f.stemX - f.deckFlareX));
  return half * Math.sqrt(Math.max(0, 1 - u ** 2.2));
}

/** Superellipse exponent: full sections amidships, finer to the ends. */
function fullness(f: CruiseForm, x: number): number {
  if (x >= f.midAftX && x <= f.midFwdX) return f.fullMid;
  if (x > f.midFwdX) {
    const u = Math.min(1, (x - f.midFwdX) / (f.stemWlX - f.midFwdX));
    return f.fullMid - f.fullFwd * u ** 0.9;
  }
  const u = (f.midAftX - x) / (f.midAftX - f.sternX);
  return f.fullMid - f.fullAft * u;
}

/** Her stations, stern to stem: superellipse sections to the waterline,
 *  straight from there to deck 2's breadth (flare or tumble). */
export function cruiseStations(f: CruiseForm): HullStation[] {
  const n = f.stations;
  const out: HullStation[] = [];
  for (let i = 0; i < n; i += 1) {
    const x = round(f.sternX + ((f.stemX - f.sternX) * i) / (n - 1), 0.01);
    const zb = Math.min(bottomZ(f, x), f.hullTopZ - 0.5);
    const wl = waterlineHB(f, x);
    const dk = deckHB(f, x);
    const k = fullness(f, x);
    // The shaped part (superellipse) from the bottom to the waterline, or
    // 2 m over a bottom that is already above it (the run, the stem).
    const zs = Math.min(f.hullTopZ, Math.max(f.draught, zb + 2));
    const zs0 = [zb, ...f.zLevels.filter((z) => z > zb + 0.05)];
    if (zs > f.draught && !zs0.includes(zs)) zs0.push(zs);
    zs0.sort((a, b) => a - b);
    const offsets: [number, number][] = [];
    for (const z of zs0) {
      let hb: number;
      if (z <= zs) {
        const u = Math.min(1, Math.max(0, (z - zb) / (zs - zb)));
        hb = wl * Math.pow(1 - Math.pow(1 - u, k), 1 / k);
      } else {
        // Above: straight to the deck-2 breadth (flare or tumble).
        const u = (z - zs) / (f.hullTopZ - zs);
        hb = wl + (dk - wl) * Math.min(1, Math.max(0, u));
      }
      offsets.push([round(z, 0.001), round(Math.max(0, hb), 0.001)]);
    }
    out.push({ x, offsets });
  }
  return out;
}

/** A cruise ship's watertight subdivision and side tanks. */
export interface CruiseSubdivision {
  sternX: number;
  stemX: number;
  /** Her transverse bulkheads, aft to forward (the after peak's first,
   *  the collision bulkhead last). */
  bulkheads: readonly number[];
  /** Named rooms by WTC number (1 = aftmost); the rest are stores and
   *  workrooms with no What-if chip. */
  labels: Readonly<Record<number, readonly [string, Compartment["kind"]]>>;
  /** The longitudinal bulkhead's distance from the centre line (m). */
  wingY: number;
  /** Side tanks a side, each from one WTC to another (by number). */
  wingGroups: readonly (readonly [number, number])[];
  wingPermeability: number;
  /** Every bulkhead stops at deck 1; the end bulkheads at deck 2. */
  deck1Z: number;
  hullTopZ: number;
}

/** Her compartments aft to forward, then her side tanks (port first). */
export function cruiseCompartments(s: CruiseSubdivision): Compartment[] {
  const xs = [s.sternX, ...s.bulkheads, s.stemX];
  const y = s.wingY;
  const winged = (n: number) => s.wingGroups.some(([a, b]) => n >= a && n <= b);
  const out: Compartment[] = [];
  for (let i = 0; i < xs.length - 1; i += 1) {
    const n = i + 1;
    const [label, kind] = s.labels[n] ?? [`Stores and workrooms ${n}`, "hold"];
    out.push({
      id: `wtc${n}`,
      label,
      kind,
      ...(s.labels[n] ? {} : { noChip: true }),
      fromX: xs[i],
      toX: xs[i + 1],
      aftBulkheadTopZ: i === 0 ? s.hullTopZ : s.deck1Z,
      fwdBulkheadTopZ: i === xs.length - 2 ? s.hullTopZ : s.deck1Z,
      ...(winged(n) ? { span: { side: "centre" as const, y } } : {}),
    });
  }
  // The side tanks after her compartments, aft to forward, port first.
  s.wingGroups.forEach(([a, b], g) => {
    for (const side of ["port", "starboard"] as const)
      out.push({
        id: `tanks${g + 1}-${side === "port" ? "p" : "s"}`,
        label: `Side tanks ${g + 1}, ${side}`,
        kind: "hold",
        noChip: true,
        fromX: xs[a - 1],
        toX: xs[b],
        aftBulkheadTopZ: s.deck1Z,
        fwdBulkheadTopZ: s.deck1Z,
        span: { side, y },
        permeability: s.wingPermeability,
      });
  });
  return out;
}

/** One of her lifeboats. */
export interface CruiseBoat {
  /** Index in `boat-lowered` events. */
  index: number;
  side: "port" | "starboard";
  /** Ship-frame x of the boat's middle (m). */
  x: number;
}

/** `aSide` boats a side, evenly from `fromX` to `toX`, starboard first. */
export function cruiseBoats(
  aSide: number,
  fromX: number,
  toX: number
): CruiseBoat[] {
  const out: CruiseBoat[] = [];
  for (const side of ["starboard", "port"] as const)
    for (let k = 0; k < aSide; k += 1)
      out.push({
        index: out.length,
        side,
        x: round(fromX + ((toX - fromX) * k) / (aSide - 1), 0.1),
      });
  return out;
}

/** Her lifeboats in another ship's story: in pairs (a starboard and a
 *  port one together), aft to forward, 2 minutes apart. */
export function crossoverBoatsOf(
  boats: readonly CruiseBoat[],
  aSide: number
): ScriptedEvent[] {
  return boats
    .map((b) => ({
      t: (b.index % aSide) * 120,
      kind: "boat-lowered" as const,
      index: b.index,
    }))
    .sort((a, b) => a.t - b.t || a.index - b.index);
}
