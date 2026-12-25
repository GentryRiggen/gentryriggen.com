import {
  LEXINGTON_LIVERIES,
  LEXINGTON_SUPERSTRUCTURE,
} from "@/lib/shipwreck/ships/lexington";
import { LEX_DECK, frameX } from "@/lib/shipwreck/ships/lexingtonHull";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { createHullSurface } from "./hullSurface";
import {
  ngon,
  planeDesign,
  planeMarks,
  planeParts,
  type PlanePaint,
} from "./planeShapes";
import type {
  Block,
  BoxPart,
  DetailLevel,
  FunnelRecipe,
  NameBoard,
  Panel,
  Prism,
  Propeller,
  ShipLayout,
  ShipPaint,
  ShipRecipe,
  V3,
  Wire,
} from "./titanicRecipe";
import { octagon, ShapeList, type Outline } from "./warshipKit";

/**
 * USS Lexington (CV-2) at the Coral Sea, 8 May 1942 (spec R9): her
 * battlecruiser hull from her lines (`lexingtonHull.ts`), the hangar's
 * plated sides from her hangar deck up to her flat flight deck (264 ×
 * 32.3 m, teak planks stained Deck Blue, its lines, round-downs at both
 * ends and two lifts on the centre line), the island and her huge
 * flat-sided funnel on her starboard side, her twelve 5-inch/25 guns in
 * four galleries, seven quad 1.1-inch mounts on the old 8-inch turrets'
 * sites, 20 mm guns (high tier), boats in her side pockets, and her air
 * group parked aft: Wildcats (F4F-3), Dauntlesses (SBD) and Devastators
 * (TBD, wings folded), blue-grey over light grey with the star and its
 * red centre and red and white rudder stripes. Every plane is a handful
 * of boxes and flat prisms drawn into the paint list (no draws of its
 * own). No people (the convention).
 *
 * Ship frame: metres, x forward, y to port, z up from the keel at
 * midships. Her decks (`spec.decks`): Flight, Hangar (the top of the
 * hull), Second, Third, First platform, Second platform, Hold. The flight
 * deck is drawn level at her data's height (the sim's hangar box is
 * level too), curving down only in its round-downs.
 */

const FT = 0.3048;
/** The flight deck's top amidships (her data's). */
const FLIGHT = LEX_DECK.flight;

/** Under the water: anti-fouling red (ours). */
const BOTTOM = 0x5e2219;
/** Her black boot-top (ours). */
const BOOT = 0x18191b;
const TOP_BLACK = 0x1c1e21;
const GLASS = 0x1b242c;
const GUN = 0x2a2e33;
/** A searchlight's glass. */
const LENS = 0xb9c4c9;
/** Openings and pockets in her sides. */
const DARK = 0x0f1113;
/** The flight deck's painted lines (ours: refs 04, 09). */
const LINE = 0xd9d9cf;
const LIFT_EDGE = 0x15181c;

/** Her paints (`LEXINGTON_LIVERIES`): hull, deck stain, lifts, masts. */
export const LEX_LOOKS: Record<
  string,
  {
    hull: number;
    deck: number;
    lift: number;
    mast: number;
    bowWave?: number;
    radar?: boolean;
  }
> = {
  // Dark Navy Blue (5-N) all over, the teak stained Deck Blue (20-B) [IM].
  "navy-blue-1942": {
    hull: 0x323b48,
    deck: 0x3e4858,
    lift: 0x475264,
    mast: 0x323b48,
    radar: true,
  },
  // Measure 1: Dark Gray (5-D) to the funnel's top, Light Gray (5-L) above
  // (her topmast), the false bow wave (ref 05); the deck already stained.
  "measure-one-1941": {
    hull: 0x4e545b,
    deck: 0x3e4858,
    lift: 0x4c5768,
    mast: 0x8c9298,
    bowWave: 0xd8dcdf,
    radar: true,
  },
  // The navy's peacetime light grey, natural teak (ref 16).
  "light-grey-1938": {
    hull: 0x9aa0a6,
    deck: 0xb08a5a,
    lift: 0xbb9767,
    mast: 0x9aa0a6,
  },
};

// ---------------------------------------------------------------------------
// Her flight deck, lifts, funnel, island and guns (ours unless a source is
// named; refs 01–10, 16).

/**
 * The flight deck: 866 ft × 105 ft 11 in [WP] (264 × 32.3 m), from x −130
 * to 134 (the stem head 1.5 m ahead of its front, her stern 5 m abaft its
 * end; ours, refs 01–03 and 08), narrowing from x 95 to 21 m across its
 * forward end (ours, refs 05 and 16).
 */
export const LEX_FLIGHT_DECK = {
  aftX: -130,
  fwdX: 134,
  halfWidth: (105 + 11 / 12) * FT * 0.5,
  frontHalfWidth: 10.5,
  taperFrom: 95,
  z: FLIGHT,
  /** Round-downs: from these x outward, dropping this far at the ends. */
  roundAft: { fromX: -121, drop: 1.5 },
  roundFwd: { fromX: 127, drop: 0.9 },
  /** The slab's depth (its edge girder). */
  depth: 1.2,
} as const;

/** The flight deck's half-width at x. */
export function lexFlightHalfWidth(x: number): number {
  const d = LEX_FLIGHT_DECK;
  if (x <= d.taperFrom) return d.halfWidth;
  const u = Math.min(1, (x - d.taperFrom) / (d.fwdX - d.taperFrom));
  return d.halfWidth - (d.halfWidth - d.frontHalfWidth) * u * u;
}

/** The flight deck's top at x: level, curving down in its round-downs. */
export function lexFlightZ(x: number): number {
  const d = LEX_FLIGHT_DECK;
  if (x < d.roundAft.fromX) {
    const u = Math.min(1, (d.roundAft.fromX - x) / (d.roundAft.fromX - d.aftX));
    return d.z - d.roundAft.drop * u * u;
  }
  if (x > d.roundFwd.fromX) {
    const u = Math.min(1, (x - d.roundFwd.fromX) / (d.fwdX - d.roundFwd.fromX));
    return d.z - d.roundFwd.drop * u * u;
  }
  return d.z;
}

/**
 * Her two lifts on the centre line [WP]: forward 30 × 60 ft (60 ft across
 * her), aft 30 × 36 ft; their places ours (ref 05: the forward one abreast
 * the island's front, the after one abaft the funnel).
 */
export const LEX_LIFTS = [
  { id: "forward", x: 44, length: 30 * FT, width: 60 * FT },
  { id: "aft", x: -40, length: 30 * FT, width: 36 * FT },
] as const;

/**
 * Her funnel: her data's place (frame 108) and height, drawn as a slab
 * 27 × 9.2 m (ours, refs 05, 08, 16), its outboard face 1 m outside the
 * flight deck's edge, a rounded oblong (superellipse 6).
 */
export const LEX_FUNNEL = {
  semiA: 13.5,
  semiB: 4.6,
  y: -(LEX_FLIGHT_DECK.halfWidth + 1 - 4.6),
  shape: 6,
} as const;

/**
 * Her 5-inch/25 galleries, three guns in each [WP]: forward frames 37–54
 * and aft 164–180 on both sides (the profile drawing, refs 01 and 03).
 */
export const LEX_GALLERIES = [
  { side: 1, x0: frameX(54), x1: frameX(37) },
  { side: -1, x0: frameX(54), x1: frameX(37) },
  { side: 1, x0: frameX(180), x1: frameX(164) },
  { side: -1, x0: frameX(180), x1: frameX(164) },
] as const;

/**
 * The quad 1.1-inch mounts on the 8-inch turrets' old sites, low on her
 * starboard flight deck (two each at turrets 1, 2 and 4, one at 3 [IM];
 * the sites ours, refs 05 and 08).
 */
export const LEX_QUAD_SITES = [
  { turret: 1, x: 48, mounts: 2 },
  { turret: 2, x: 37.5, mounts: 2 },
  { turret: 3, x: -21.5, mounts: 1 },
  { turret: 4, x: -32, mounts: 2 },
] as const;
const QUAD_Y = -12.2;

/** Her boat pockets in the hangar's sides (frames; ours, refs 01, 02, 08). */
const POCKETS: { side: 1 | -1; f0: number; f1: number }[] = [
  { side: 1, f0: 156, f1: 146 },
  { side: 1, f0: 138, f1: 128 },
  { side: 1, f0: 116, f1: 104 },
  { side: -1, f0: 138, f1: 126 },
];

// ---------------------------------------------------------------------------
// Her planes (R9): the three types aboard on 8 May 1942 [SHR], in May 1942
// markings (refs 17–20).

export type LexPlaneKind = "F4F" | "SBD" | "TBD";

/**
 * Each type's size and whether its wings fold: the TBD-1's outer panels
 * folded up [refs 18]; the F4F-3's did not (only the F4F-4's would) and
 * the SBD's never did.
 */
export const LEX_PLANE_TYPES: Record<
  LexPlaneKind,
  { length: number; span: number; folds: boolean }
> = {
  F4F: { length: 8.8, span: 11.6, folds: false },
  SBD: { length: 10.1, span: 12.7, folds: false },
  TBD: { length: 10.7, span: 15.2, folds: true },
};

/** Blue-grey over light grey (refs 17–19). */
const PLANE_TOP = 0x485868;
const PLANE_UNDER = 0xa9aeb0;
const PLANE_DARK = 0x26292c;
const PLANE_GLASS = 0x2f3d49;
const STAR_BLUE = 0x1f2d5a;
const STAR_WHITE = 0xf0efe8;
const STAR_RED = 0xb3262b;
/** Her planes' paint and markings (for the tests). */
export const LEX_PLANE_PAINT = {
  top: PLANE_TOP,
  under: PLANE_UNDER,
  blue: STAR_BLUE,
  white: STAR_WHITE,
  red: STAR_RED,
} as const;

/**
 * Where they are parked, aft of the after lift as on the afternoon of 8 May
 * (ref 09: the Wildcats nearest, the Dauntlesses and Devastators aft; ours
 * for the count and the rows). All face forward.
 */
export const LEX_PLANES: readonly {
  kind: LexPlaneKind;
  x: number;
  y: number;
}[] = [
  ...[-53, -62].flatMap((x) => [
    { kind: "F4F" as const, x, y: 10.5 },
    { kind: "F4F" as const, x, y: -10.5 },
    { kind: "F4F" as const, x: x - 4.5, y: 0 },
  ]),
  ...[-73, -83, -93].flatMap((x) => [
    { kind: "SBD" as const, x, y: 10.5 },
    { kind: "SBD" as const, x, y: -10.5 },
    { kind: "SBD" as const, x: x - 4.5, y: 0 },
  ]),
  ...[-106, -118].flatMap((x) =>
    [12.4, 4.2, -4.2, -12.4].map((y) => ({ kind: "TBD" as const, x, y }))
  ),
];

/** A five-pointed star, one point along +v. */
function star(r: number): [number, number][] {
  return Array.from({ length: 10 }, (_, i): [number, number] => {
    const t = Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 === 0 ? r : r * 0.382;
    return [k * Math.cos(t), k * Math.sin(t)];
  });
}

/** Each plane paint's colour (`planeShapes.ts`). */
const PLANE_COLOURS: Record<PlanePaint, number> = {
  top: PLANE_TOP,
  under: PLANE_UNDER,
  dark: PLANE_DARK,
  glass: PLANE_GLASS,
  white: STAR_WHITE,
  red: STAR_RED,
  prop: PLANE_DARK,
};

/**
 * One plane at (x, y) on deck height `z0`, nose to `yaw` (0: forward),
 * sitting tail-down at its own attitude: its shape from `planeShapes.ts`
 * (the same as the dive's and the raids'), then its stars on wings and
 * fuselage and the stripes across its rudder.
 */
export function plane(
  kind: LexPlaneKind,
  x: number,
  y: number,
  z0: number,
  yaw: number,
  prisms: Prism[],
  panels: Panel[],
  /** On floats (a catapult's seaplane): level, no wheels, `z0` her middle. */
  onFloats = false
): void {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  // Tail-down on its tailwheel (ours): the nose up this much, about its
  // main wheels.
  const pitch = onFloats
    ? 0
    : kind === "TBD"
      ? 0.07
      : kind === "SBD"
        ? 0.1
        : 0.12;
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const pivot = 0.8;
  const dir = (v: V3): V3 => {
    const x1 = v[0] * cp - v[2] * sp;
    const z1 = v[0] * sp + v[2] * cp;
    return [x1 * cy - v[1] * sy, x1 * sy + v[1] * cy, z1];
  };
  const at = (l: V3): V3 => {
    const d = dir([l[0] - pivot, l[1], l[2]]);
    return [x + d[0] + pivot * cy, y + d[1] + pivot * sy, z0 + d[2]];
  };
  const t = LEX_PLANE_TYPES[kind];
  const shape = planeParts(kind, { folded: t.folds, airborne: onFloats });
  for (const p of shape.prisms)
    prisms.push({
      o: at(p.o),
      u: dir(p.u),
      v: dir(p.v),
      pts: p.pts,
      depth: p.depth,
      color: PLANE_COLOURS[p.paint],
      ...(p.lod && { lod: p.lod }),
    });
  for (const q of shape.quads)
    panels.push({
      pts: q.pts.map(at) as [V3, V3, V3, V3],
      n: dir(q.n),
      color: PLANE_COLOURS[q.paint],
      ...(q.lod && { lod: q.lod }),
    });

  /**
   * A painted mark: a convex outline (or the star's points) laid as flat
   * panels a little off the skin, facing `N` (one face: a decal).
   */
  const decal = (
    o: V3,
    U: V3,
    V: V3,
    N: V3,
    k: number,
    quads: [number, number][][],
    color: number,
    lod: DetailLevel
  ) => {
    const P = ([a, b]: [number, number]): V3 => [
      o[0] + a * U[0] + b * V[0] + k * N[0],
      o[1] + a * U[1] + b * V[1] + k * N[1],
      o[2] + a * U[2] + b * V[2] + k * N[2],
    ];
    for (const q of quads)
      panels.push({
        pts: q.map(P) as [V3, V3, V3, V3],
        n: N,
        color,
        lod,
      });
  };
  /** A convex outline as a fan of quads (an even corner count). */
  const fan = (pts: [number, number][]) => {
    const out: [number, number][][] = [];
    for (let i = 1; i + 2 < pts.length; i += 2)
      out.push([pts[0], pts[i], pts[i + 1], pts[i + 2]]);
    return out;
  };
  /** The star roundel: blue disc, white star, red centre, facing `n`. */
  const roundel = (c: V3, u: V3, v: V3, n: V3, r: number) => {
    const U = dir(u);
    const V = dir(v);
    const N = dir(n);
    const o = at(c);
    decal(o, U, V, N, 0.03, fan(ngon(10, r)), STAR_BLUE, 1);
    // The star: a kite from the centre to each point.
    const st = star(r * 0.96);
    const kites = [0, 2, 4, 6, 8].map((i): [number, number][] => [
      [0, 0],
      st[(i + 9) % 10],
      st[i],
      st[i + 1],
    ]);
    decal(o, U, V, N, 0.05, kites, STAR_WHITE, 1);
    decal(o, U, V, N, 0.07, fan(ngon(6, r * 0.3)), STAR_RED, 2);
  };
  const m = planeMarks(kind);
  // Its marks, down with it from its wheels to its middle.
  const down = onFloats ? planeDesign(kind).stations[3][3] : 0;
  const up: V3 = [0, 0, 1];
  const fwd: V3 = [1, 0, 0];
  for (const s of [1, -1]) {
    const w = m.wing;
    const wc: V3 = [w.at[0], s * w.at[1], w.at[2] - down];
    // Spread: on the wing's top; folded: on the panel's top, now outboard.
    if (w.folded) roundel(wc, [-s, 0, 0], up, [0, s, 0], w.r);
    else {
      // Tilted with the wing's dihedral.
      const k = w.tilt ?? 0;
      roundel(
        wc,
        [0, -Math.cos(k), -s * Math.sin(k)],
        fwd,
        [0, -s * Math.sin(k), Math.cos(k)],
        w.r
      );
    }
    // On the fuselage's side, a little out from its skin.
    roundel(
      [m.side.at[0], s * m.side.at[1], m.side.at[2] - down],
      [-s, 0, 0],
      up,
      [0, s, 0],
      m.side.r
    );
  }
  // The rudder's red and white stripes, either side of it (high: the red).
  const rd = m.rudder;
  const h = rd.z1 - rd.z0;
  for (const s of [1, -1]) {
    const N = dir([0, s, 0]);
    const o = at([0, s * 0.07, -down]);
    decal(
      o,
      dir(fwd),
      dir(up),
      N,
      0.01,
      [
        [
          [rd.x, rd.z0],
          [rd.aftX, rd.z0],
          [rd.aftX, rd.z1 - h * 0.1],
          [rd.x, rd.z1],
        ],
      ],
      STAR_WHITE,
      1
    );
    for (let i = 0; i < 4; i += 1) {
      const za = rd.z0 + h * (0.06 + i * 0.24);
      decal(
        o,
        dir(fwd),
        dir(up),
        N,
        0.02,
        [
          [
            [rd.x, za],
            [rd.aftX, za],
            [rd.aftX, za + h * 0.11],
            [rd.x, za + h * 0.11],
          ],
        ],
        STAR_RED,
        2
      );
    }
  }
}

// ---------------------------------------------------------------------------

export function lexingtonRecipe(
  spec: ShipSpec,
  livery: string = "navy-blue-1942"
): ShipRecipe {
  const real =
    LEXINGTON_LIVERIES.find((v) => v.id === livery && !v.fun) ??
    LEXINGTON_LIVERIES[0];
  const look = LEX_LOOKS[real.id] ?? LEX_LOOKS["navy-blue-1942"];
  const HULL = look.hull;
  const MAST = look.mast;
  // A cruiser stern, round in plan (drawing only; her data's).
  const hull = createHullSurface(spec, undefined, undefined, undefined, 7);
  const deckByName = new Map(spec.decks.map((d, i) => [d.name, i]));
  const deckIndex = (name: string): number => {
    const i = deckByName.get(name);
    if (i === undefined) throw new Error(`no deck ${name}`);
    return i;
  };
  // Her flight deck is level (round-downs apart); the rest follow her sheer.
  const deckZ = (name: string, x: number): number =>
    name === "Flight"
      ? lexFlightZ(x)
      : spec.decks[deckIndex(name)].z + (spec.sheerZ(x) - spec.depth);
  const stem = hull.xMax;
  const stern = hull.xMin;
  const edge = (x: number) => hull.topHalfBreadth(x);
  const sides: (1 | -1)[] = [1, -1];
  const [hangar, island] = LEXINGTON_SUPERSTRUCTURE;
  const FD = LEX_FLIGHT_DECK;
  const F = FLIGHT;
  const FDH = FD.halfWidth;

  const paint: ShipPaint = {
    funnel: HULL,
    funnelTop: TOP_BLACK,
    sheerLine: null,
    name: "LEXINGTON",
    // No port of registry on a navy ship's stern.
    port: "",
    mast: MAST,
    letters: { bow: 0xf2efe6, stern: 0xf2efe6, font: "sans", weight: "heavy" },
    hull: {
      topsides: HULL,
      bottom: BOTTOM,
      boot: BOOT,
      relief: 0.25,
      // The false bow wave of 1941 (her Measure 1, ref 05): in the hull's
      // shader, so every paint carries it (off where `rise` is 0).
      sweep: {
        fromX: 72,
        toX: stem,
        rise: look.bowWave === undefined ? 0 : 6.5,
        color: look.bowWave ?? HULL,
      },
    },
    boat: { hull: HULL, bottom: HULL },
  };

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: hangar.toX,
    poopTo: hangar.fromX,
    bridgeDeckFrom: hangar.fromX,
    bridgeDeckTo: hangar.toX,
    boatDeckFrom: hangar.fromX,
    boatDeckTo: hangar.toX,
    promenadeEnclosedFrom: hangar.toX,
    aHouseInset: 0.5,
    loadWaterline: spec.draught,
    bootTop: 0.7,
  };

  const boxes: BoxPart[] = [];
  const prisms: Prism[] = [];
  const panels: Panel[] = [];
  const wires: Wire[] = [];
  const kit = new ShapeList();
  /** A straight member from `a` to `b`, `w` square (a leg, a barrel). */
  const strut = (a: V3, b: V3, w: number, color: number, lod?: DetailLevel) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    boxes.push({
      c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      size: [Math.hypot(dx, dy, dz), w, w],
      color,
      yaw: Math.atan2(dy, dx),
      pitch: Math.atan2(dz, Math.hypot(dx, dy)),
      ...(lod && { lod }),
    });
  };
  /** A flat quad on her side at `s` (1 port), facing out. */
  const sidePanel = (
    s: 1 | -1,
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    y: (x: number) => number,
    color: number,
    lod?: DetailLevel
  ) =>
    panels.push({
      pts: [
        [x0, s * y(x0), z0],
        [x1, s * y(x1), z0],
        [x1, s * y(x1), z1],
        [x0, s * y(x0), z1],
      ],
      n: [0, s, 0],
      color,
      ...(lod && { lod }),
    });
  /** A flat quad on the flight deck (x0..x1 × y0..y1), just above it. */
  const deckPanel = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    color: number,
    lift = 0.05,
    lod?: DetailLevel
  ) => {
    const z = F + lift;
    panels.push({
      pts: [
        [x0, y0, z],
        [x1, y0, z],
        [x1, y1, z],
        [x0, y1, z],
      ],
      n: [0, 0, 1],
      color,
      ...(lod && { lod }),
    });
  };

  // -------------------------------------------------------------------------
  // The hangar's sides: her hull's plating carried up from her hangar deck
  // to the flight deck's underside, level (the hull material, so her paint
  // and plates run on unbroken), from the hangar's after end to her bow.
  const plateTop = F - FD.depth + 0.2;
  const plateFwd = Math.min(stem - 2, FD.fwdX - 0.5);
  const blocks: Block[] = [
    {
      id: "hangar-sides",
      x0: hangar.fromX,
      x1: plateFwd,
      deck: "Hangar",
      h: plateTop - LEX_DECK.hangar,
      topZ: plateTop,
      wall: "plating",
      roof: "none",
    },
    // The flight deck: a slab with its edge girder, the planks on top.
    {
      id: "flight-deck",
      x0: FD.aftX,
      x1: FD.fwdX,
      deck: "Flight",
      dz: -FD.depth,
      h: FD.depth,
      halfWidthAt: lexFlightHalfWidth,
      wall: "white",
      wallColor: HULL,
      roof: "pine",
      roofColor: look.deck,
      under: true,
    },
  ];
  // Close the plating's ends: abaft the hangar (her quarterdeck under the
  // flight deck's overhang) and at the bow.
  for (const x of [hangar.fromX, plateFwd]) {
    const zb = spec.sheerZ(x);
    boxes.push({
      c: [x, 0, (zb + plateTop) / 2],
      size: [0.3, 2 * edge(x), plateTop - zb],
      color: HULL,
    });
  }
  // The flight deck's overhang: girders under it aft, forward and over her
  // quarterdeck (ours, refs 01–03), where the hull falls in under it.
  for (const x of [-128, -118, -108, -96, 104, 114, 124]) {
    const hw = edge(x);
    for (const s of sides) {
      const out = lexFlightHalfWidth(x) - 0.2;
      if (out - hw < 0.8) continue;
      strut(
        [x, s * hw, F - FD.depth - 3.2],
        [x, s * out, F - FD.depth - 0.05],
        0.35,
        HULL,
        1
      );
    }
  }
  for (const s of sides)
    for (const y of [5, 11])
      boxes.push({
        c: [-128, s * y, (spec.sheerZ(-128) + F - FD.depth) / 2],
        size: [0.5, 0.5, F - FD.depth - spec.sheerZ(-128)],
        color: HULL,
        lod: 1,
      });

  // Boat pockets and their boats; the hangar's row of small square ports
  // (ref 08).
  const plateY = (x: number) => edge(x) + 0.03;
  for (const pk of POCKETS) {
    const x0 = frameX(pk.f0);
    const x1 = frameX(pk.f1);
    const z0 = LEX_DECK.hangar + 1.0;
    sidePanel(pk.side, x0, x1, z0, z0 + 3.8, plateY, DARK);
    const len = x1 - x0 - 1.4;
    const xm = (x0 + x1) / 2;
    const y = pk.side * (edge(xm) + 0.5);
    boxes.push({
      c: [xm, y, z0 + 0.25],
      size: [x1 - x0, 1.6, 0.3],
      color: HULL,
    });
    boxes.push({ c: [xm, y, z0 + 1.1], size: [len, 2.3, 1.3], color: HULL });
    boxes.push({
      c: [xm, y, z0 + 1.85],
      size: [len - 2, 2.0, 0.25],
      color: 0x4a4f55,
      lod: 1,
    });
  }
  for (const s of sides)
    for (let x = -66; x <= 66; x += 3.6) {
      if (
        POCKETS.some(
          (p) => p.side === s && x > frameX(p.f0) - 1 && x < frameX(p.f1) + 1
        )
      )
        continue;
      sidePanel(s, x - 0.3, x + 0.3, 19.0, 19.6, plateY, DARK, 1);
    }

  // -------------------------------------------------------------------------
  // The flight deck's lines (refs 04, 09): the centre line, broken at the
  // lifts, and lines across near both ends.
  const lifts = LEX_LIFTS.map((l) => ({
    x0: l.x - l.length / 2,
    x1: l.x + l.length / 2,
    hw: l.width / 2,
  }));
  {
    const cuts = [FD.roundAft.fromX + 1];
    for (const l of [...lifts].sort((a, b) => a.x0 - b.x0))
      cuts.push(l.x0 - 1, l.x1 + 1);
    cuts.push(FD.roundFwd.fromX - 1);
    for (let i = 0; i < cuts.length; i += 2)
      deckPanel(cuts[i], cuts[i + 1], -0.2, 0.2, LINE, 0.05);
    for (const x of [-116, -110, 116, 122]) {
      const w = lexFlightHalfWidth(x) - 0.6;
      deckPanel(x - 0.2, x + 0.2, -w, w, LINE, 0.05);
    }
    // Short lines along both edges at the ends.
    for (const s of sides)
      for (const [x0, x1] of [
        [-120, -100],
        [100, 120],
      ]) {
        const y = s * (lexFlightHalfWidth(x1) - 1.6);
        deckPanel(x0, x1, y - 0.15, y + 0.15, LINE, 0.05, 1);
      }
  }
  // The lifts: their platforms and the dark gap round them.
  for (const l of lifts) {
    deckPanel(l.x0, l.x1, -l.hw, l.hw, look.lift, 0.03);
    deckPanel(l.x0 - 0.3, l.x0, -l.hw - 0.3, l.hw + 0.3, LIFT_EDGE, 0.06);
    deckPanel(l.x1, l.x1 + 0.3, -l.hw - 0.3, l.hw + 0.3, LIFT_EDGE, 0.06);
    for (const s of sides)
      deckPanel(
        l.x0,
        l.x1,
        s > 0 ? l.hw : -l.hw - 0.3,
        s > 0 ? l.hw + 0.3 : -l.hw,
        LIFT_EDGE,
        0.06
      );
  }

  // Catwalks just under the deck edges (medium and high), clear of the
  // funnel's casing on her starboard side.
  for (const s of sides) {
    const runs: [number, number][] =
      s > 0
        ? [[-122, 124]]
        : [
            [-122, -16],
            [12, 124],
          ];
    for (const [x0, x1] of runs)
      boxes.push({
        c: [(x0 + x1) / 2, s * (FDH + 0.6), F - FD.depth - 0.1],
        size: [x1 - x0, 1.2, 0.15],
        color: HULL,
        lod: 1,
      });
  }

  // -------------------------------------------------------------------------
  // Her 5-inch/25 galleries: sponsons hung below the flight deck's edge,
  // three single guns each, no shields (refs 01, 03, 10).
  const gunsTop = F - 2.75;
  for (const g of LEX_GALLERIES) {
    const s = g.side;
    const xm = (g.x0 + g.x1) / 2;
    const len = g.x1 - g.x0;
    const inner = edge(xm) - 0.3;
    const outer = FDH + 1.6;
    boxes.push({
      c: [xm, s * ((inner + outer) / 2), gunsTop - 0.25],
      size: [len, outer - inner, 0.5],
      color: HULL,
    });
    // Its bulwark and the skirt under it.
    boxes.push({
      c: [xm, s * (outer - 0.1), gunsTop + 0.55],
      size: [len, 0.2, 1.1],
      color: HULL,
    });
    boxes.push({
      c: [xm, s * (outer - 0.1), gunsTop - 1.2],
      size: [len - 1, 0.2, 1.5],
      color: HULL,
      lod: 1,
    });
    for (let i = 0; i < 3; i += 1) {
      const x = g.x0 + (len * (i + 0.5)) / 3;
      const y = s * (FDH + 0.4);
      boxes.push({
        c: [x, y, gunsTop + 0.6],
        size: [0.9, 0.9, 1.2],
        color: GUN,
        lod: 1,
      });
      boxes.push({
        c: [x, y, gunsTop + 1.4],
        size: [1.6, 1.0, 0.8],
        color: GUN,
      });
      strut(
        [x, y, gunsTop + 1.5],
        [x + 0.3, y + s * 2.6, gunsTop + 1.5 + 1.9],
        0.2,
        GUN
      );
    }
  }

  // The quad 1.1-inch mounts, each in its round tub (you look
  // down into it), four barrels (medium and high).
  for (const site of LEX_QUAD_SITES) {
    const xs = site.mounts === 2 ? [site.x + 2.4, site.x - 2.4] : [site.x];
    const yaw = site.x > 0 ? -0.6 : -2.5;
    for (const mx of xs) {
      kit.tub(octagon(mx, QUAD_Y, 1.9, 1.9, 1.1), F + 0.15, 1.1, HULL);
      boxes.push({
        c: [mx, QUAD_Y, F + 1.05],
        size: [1.3, 1.5, 0.9],
        color: GUN,
        yaw,
      });
      for (const dy of [-0.5, -0.17, 0.17, 0.5]) {
        const ax = mx - Math.sin(yaw) * dy;
        const ay = QUAD_Y + Math.cos(yaw) * dy;
        strut(
          [ax, ay, F + 1.2],
          [
            ax + Math.cos(yaw) * 2.6 * Math.cos(0.4),
            ay + Math.sin(yaw) * 2.6 * Math.cos(0.4),
            F + 1.2 + 2.6 * Math.sin(0.4),
          ],
          0.11,
          GUN,
          1
        );
      }
    }
  }

  // 20 mm guns along the catwalks (high only): about 22 [WPc].
  const twenty: [1 | -1, number][] = [
    ...[118, 108, 98, 56, 28, 8, -12, -50, -64, -100, -112].map(
      (x): [1, number] => [1, x]
    ),
    ...[118, 108, 98, 58, 22, -46, -56, -66, -100, -110, -118].map(
      (x): [-1, number] => [-1, x]
    ),
  ];
  for (const [s, x] of twenty) {
    const y = s * (FDH + 0.7);
    const z = F - FD.depth;
    boxes.push({
      c: [x, y, z + 0.45],
      size: [0.3, 0.3, 0.9],
      color: GUN,
      lod: 2,
    });
    boxes.push({
      c: [x, y + s * 0.3, z + 1.2],
      size: [1.0, 0.1, 0.8],
      color: GUN,
      lod: 2,
    });
    strut([x, y, z + 1.1], [x, y + s * 1.8, z + 1.7], 0.1, GUN, 2);
  }

  // -------------------------------------------------------------------------
  // The island (her data's `island` box, on her starboard edge; refs 06,
  // 08, 16): the navigating levels, the bridge with its wings and windows,
  // the pilot house, then the tripod mast with its control tops.
  const iHW = island.halfBreadthM ?? 2.5;
  const iy = -(FDH - iHW);
  const I0 = island.fromX;
  const I1 = island.toX;
  /** A searchlight on its stand: a drum, its glass facing (ux, uy). */
  const searchlight = ([x, y, z]: V3, ux: number, uy: number) => {
    kit.rod([x, y, z - 0.55], [x, y, z], 0.16, GUN, { lod: 1, seg: 6 });
    const end = (k: number): V3 => [x + ux * k, y + uy * k, z + 0.35 + k * 0.1];
    kit.rod(end(-0.45), end(0.45), 0.55, HULL, { lod: 1, seg: 10 });
    kit.rod(end(0.45), end(0.5), 0.48, LENS, { lod: 1, seg: 10 });
  };
  /** A dark door in a wall that faces fore (1) or aft (-1), or a side. */
  const door = (x: number, y: number, z: number, n: V3) => {
    const w = 0.4;
    const u: V3 = [-n[1], n[0], 0];
    const at = (s: number, h: number): V3 => [
      x + u[0] * s * w + n[0] * 0.04,
      y + u[1] * s * w + n[1] * 0.04,
      z + h,
    ];
    kit.panels.push({
      pts: [at(-1, 0.2), at(1, 0.2), at(1, 2), at(-1, 2)],
      n,
      color: DARK,
      lod: 1,
    });
  };

  // Three levels of plating, the front rounded, a walkway round each roof.
  const im = (I0 + I1) / 2;
  const iLen = (I1 - I0) / 2;
  const base = octagon(im, iy, iLen, iHW, 1.5);
  kit.slab(base, F - 0.1, F + 7.5, HULL);
  for (const z of [F + 1.7, F + 4.2, F + 6.4])
    kit.windows(base, z, 0.36, 0.36, 1.9, GLASS, { lod: 1 });
  for (const z of [F + 2.55, F + 5.05])
    kit.slab(
      octagon(im, iy, iLen + 0.16, iHW + 0.16, 1.55),
      z,
      z + 0.14,
      HULL,
      {
        lod: 1,
      }
    );
  for (const x of [I0 + 3, I1 - 4]) door(x, iy + iHW, F, [0, 1, 0]);
  door(I0, iy, F, [-1, 0, 0]);
  // The after house's roof: a platform with a shield, two directors on it.
  const aft = octagon(im - 4.5, iy, iLen - 4.4, iHW + 0.8, 1.2);
  kit.tub(aft, F + 7.75, 1.05, HULL);
  // The flag bridge under the navigating bridge, both with open wings.
  const bridge = octagon(I1 - 5.2, iy + 0.4, 6.2, 4.3, 1.9);
  kit.tub(octagon(I1 - 5.2, iy + 0.4, 6.8, 5.1, 2), F + 7.7, 1, HULL);
  kit.slab(bridge, F + 7.5, F + 10, HULL);
  kit.windows(bridge, F + 9.25, 0.72, 0.78, 0.2, GLASS);
  // The pilot house on it, its band of windows and the wings outside.
  const wings = octagon(I1 - 5.2, iy + 0.2, 6, 5.4, 2.2);
  kit.tub(wings, F + 10.15, 1.05, HULL);
  const pilot = octagon(I1 - 5.5, iy, 4, iHW + 0.5, 1.5);
  kit.slab(pilot, F + 10, F + 12.5, HULL);
  kit.windows(pilot, F + 11.75, 0.66, 0.72, 0.18, GLASS);
  kit.slab(
    octagon(I1 - 5.4, iy, 4.5, iHW + 0.95, 1.7),
    F + 12.5,
    F + 12.68,
    HULL
  );
  // Braces under the wings.
  for (const s of sides)
    for (const x of [I1 - 8, I1 - 2.6])
      kit.bar(
        [x, iy + s * iHW, F + 7.6],
        [x, iy + 0.2 + s * 5.1, F + 9.8],
        0.18,
        HULL,
        { lod: 1 }
      );
  // A director either side of the wings, and the range-finder on the roof.
  for (const s of sides)
    kit.rod(
      [I1 - 8.6, iy + 0.2 + s * 4.3, F + 10.2],
      [I1 - 8.6, iy + 0.2 + s * 4.3, F + 11.7],
      0.38,
      GUN,
      { lod: 1, r1: 0.5, seg: 8 }
    );
  kit.rod([I1 - 3.2, iy, F + 12.6], [I1 - 3.2, iy, F + 13.5], 0.7, HULL, {
    seg: 10,
  });
  kit.rod(
    [I1 - 3.2, iy - 1.9, F + 13.7],
    [I1 - 3.2, iy + 1.9, F + 13.7],
    0.3,
    HULL,
    {
      seg: 8,
    }
  );

  // The tripod: its pole and two legs aft, the tower round the pole, the
  // searchlight platform, the main control top and its director, the
  // topmast and its yard (heights ours, ref 08).
  const TX = I1 - 5.5;
  const legX = TX - 8;
  kit.rod([TX, iy, F + 12], [TX, iy, F + 23], 0.5, HULL, { seg: 10 });
  for (const s of sides)
    kit.rod(
      [legX, iy + s * 2.0, F + 7.5],
      [TX, iy + s * 0.3, F + 19],
      0.36,
      HULL,
      {
        r1: 0.28,
        seg: 8,
      }
    );
  // Ties between the legs.
  for (const u of [0.3, 0.55])
    kit.bar(
      [legX + 8 * u, iy + 2 - 1.7 * u, F + 7.5 + 11.5 * u],
      [legX + 8 * u, iy - 2 + 1.7 * u, F + 7.5 + 11.5 * u],
      0.2,
      HULL,
      { lod: 1 }
    );
  const tower = octagon(TX, iy, 1.7, 1.7, 0.6);
  kit.slab(tower, F + 12.5, F + 18.8, HULL);
  kit.windows(tower, F + 17.6, 0.4, 0.4, 0.9, GLASS, { lod: 1 });
  kit.tub(octagon(TX - 0.6, iy, 3.1, 3.2, 1.1), F + 14.8, 0.95, HULL);
  for (const s of sides) searchlight([TX - 0.9, iy + s * 2.35, F + 15.5], 0, s);
  // The control top: a shielded walkway, the station with its slit of
  // windows, its roof and the director turning on top.
  kit.taper(
    octagon(TX, iy, 1.7, 1.7, 0.6),
    F + 17.9,
    octagon(TX - 0.2, iy, 4, 3.9, 1.5),
    F + 18.9,
    HULL
  );
  kit.tub(octagon(TX - 0.2, iy, 4.2, 4.1, 1.5), F + 19.1, 0.9, HULL);
  const top = octagon(TX, iy, 3.2, 3.2, 1.2);
  kit.slab(top, F + 19, F + 21.5, HULL);
  kit.windows(top, F + 20.8, 0.62, 0.62, 0.2, GLASS);
  kit.slab(octagon(TX, iy, 3.6, 3.6, 1.35), F + 21.5, F + 21.68, HULL);
  kit.rod([TX + 0.3, iy, F + 21.6], [TX + 0.3, iy, F + 23.1], 1.7, HULL, {
    r1: 1.5,
    seg: 12,
  });
  kit.rod(
    [TX + 0.5, iy - 3, F + 22.9],
    [TX + 0.5, iy + 3, F + 22.9],
    0.3,
    HULL,
    {
      seg: 8,
    }
  );
  // Topmast, its yards and their braces.
  kit.rod([TX, iy, F + 23], [TX, iy, F + 35], 0.26, MAST, { r1: 0.12, seg: 8 });
  kit.rod([TX, iy - 4, F + 32], [TX, iy + 4, F + 32], 0.1, MAST, { seg: 6 });
  kit.rod([TX, iy - 2.4, F + 28.5], [TX, iy + 2.4, F + 28.5], 0.08, MAST, {
    lod: 1,
    seg: 6,
  });
  for (const s of sides) {
    wires.push({
      a: [TX, iy, F + 34.6],
      b: [TX, iy + s * 3.9, F + 32],
      kind: "aerial",
    });
    wires.push({
      a: [TX, iy + s * 3.9, F + 32],
      b: [TX - 3, iy + s * 3.4, F + 19.9],
      kind: "aerial",
    });
  }
  // The aerials from her yard: aft to the funnel's top, forward to the
  // bow's mast (high, as lines).
  const fn = spec.funnels[0];
  for (const s of sides) {
    wires.push({
      a: [TX, iy + s * 3.9, F + 32],
      b: [fn.x - LEX_FUNNEL.semiA, LEX_FUNNEL.y + s * 3, fn.topZ],
      kind: "aerial",
    });
  }

  // -------------------------------------------------------------------------
  // Her funnel (look only, as her data's): the flat-sided slab on her
  // starboard side, its uptakes' casing down her side, the oval openings
  // low on its outboard face (ref 08), the searchlight platforms on its
  // after and forward faces and round its top.
  const funnels: FunnelRecipe[] = spec.funnels.map((f, i) => ({
    index: i,
    x: f.x,
    y: LEX_FUNNEL.y,
    baseZ: f.baseZ,
    topZ: f.topZ,
    dummy: f.dummy,
    semiA: LEX_FUNNEL.semiA,
    semiB: LEX_FUNNEL.semiB,
    shape: LEX_FUNNEL.shape,
    rake: 0,
    blackTop: 1.2,
    bands: [],
    pipes: [],
    hasWhistle: false,
  }));
  {
    const fx = fn.x;
    const fy = LEX_FUNNEL.y;
    const A = LEX_FUNNEL.semiA;
    const B = LEX_FUNNEL.semiB;
    const H = fn.topZ - fn.baseZ;
    const out = fy - B;
    boxes.push({
      c: [fx, (out - 0.2 + -(edge(fx) - 0.3)) / 2, F - 3.2],
      size: [2 * A - 2, Math.abs(out - 0.2 + (edge(fx) - 0.3)), 6.4],
      color: HULL,
    });
    /** Her side's face, out from the funnel's middle line, dx from it. */
    const faceAt = (dx: number) =>
      B * Math.pow(1 - Math.pow(Math.min(1, Math.abs(dx) / A), 6), 1 / 6);
    for (let i = 0; i < 8; i += 1) {
      const x = fx + (i - 3.5) * 2.5;
      const face = faceAt(x - fx);
      for (const [k, proud, color] of [
        [1.16, 0.03, HULL],
        [1, 0.07, DARK],
      ] as const)
        prisms.push({
          o: [x, fy - face - proud, F + 4.8],
          u: [1, 0, 0],
          v: [0, 0, 1],
          pts: ngon(14, 0.85 * k, 1.6 * k),
          depth: 0.08,
          color,
        });
    }
    // The casing's stiffeners: flat bars up both faces and hoops round
    // her, thin enough to show only as light catches them.
    const ribTop = fn.topZ - 2.6;
    for (const s of sides)
      for (let i = 0; i < 9; i += 1) {
        const dx = (i - 4) * 2.75;
        const y = fy + s * (faceAt(dx) + 0.05);
        const z0 = s > 0 ? F + 0.1 : F + 7.2;
        kit.box(
          [fx + dx, y, (z0 + ribTop) / 2],
          [0.16, 0.18, ribTop - z0],
          HULL,
          {
            lod: 1,
          }
        );
      }
    const ring = (grow: number): Outline =>
      Array.from({ length: 28 }, (_, i): [number, number] => {
        const a = ((i + 0.5) / 28) * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const k = 1 / 3;
        return [
          fx + (A + grow) * Math.sign(c) * Math.abs(c) ** k,
          fy + (B + grow) * Math.sign(s) * Math.abs(s) ** k,
        ];
      });
    for (const z of [F + 7.1, F + 12])
      kit.slab(ring(0.14), z, z + 0.2, HULL, { lod: 1 });
    // Platforms: abaft (three, stepped), forward (two): each a shielded
    // stage on two brackets, with a ladder up the casing between them.
    const stage = (dir: 1 | -1, dz: number, reach: number, half: number) => {
      const x = fx + dir * (A + reach / 2 - 0.1);
      kit.tub(octagon(x, fy, reach / 2 + 0.1, half, 0.6), F + dz, 1, HULL);
      for (const s of sides)
        kit.bar(
          [fx + dir * (A - 0.1), fy + s * (half - 1), F + dz - 2],
          [fx + dir * (A + reach - 0.5), fy + s * (half - 1), F + dz - 0.3],
          0.2,
          HULL,
          { lod: 1 }
        );
    };
    for (const dz of [9, 13.5, 18]) stage(-1, dz, 3, 3.6);
    for (const dz of [10, 15]) stage(1, dz, 2.6, 3.2);
    for (const dir of [1, -1]) {
      const x = fx + dir * (A + 0.12);
      for (const y of [-0.28, 0.28])
        kit.box([x, fy + y, (F + ribTop) / 2], [0.08, 0.08, ribTop - F], HULL, {
          lod: 1,
        });
      for (let z = F + 0.6; z < ribTop; z += 0.8)
        kit.box([x, fy, z], [0.06, 0.6, 0.06], HULL, { lod: 2 });
    }
    // The gallery round her top, on brackets, with its rail; the steam
    // pipes standing up her forward face to above the lip.
    const zTop = fn.baseZ + H - 2.2;
    kit.slab(ring(1.05), zTop - 0.12, zTop + 0.1, HULL);
    for (const z of [zTop + 0.6, zTop + 1.1]) {
      const r = ring(1);
      r.forEach((p, i) => {
        const q = r[(i + 1) % r.length];
        kit.bar([p[0], p[1], z], [q[0], q[1], z], 0.05, HULL, { lod: 1 });
      });
    }
    for (const s of sides)
      for (let i = 0; i < 9; i += 1) {
        const dx = (i - 4) * 2.75;
        const y = fy + s * faceAt(dx);
        kit.bar(
          [fx + dx, y, zTop - 1.1],
          [fx + dx, y + s, zTop - 0.1],
          0.14,
          HULL,
          {
            lod: 1,
          }
        );
        kit.box([fx + dx, y + s, zTop + 0.6], [0.06, 0.06, 1.1], HULL, {
          lod: 2,
        });
      }
    for (const s of sides)
      for (const k of [2.1, 2.75])
        kit.rod(
          [fx + A + 0.25, fy + s * k, F + 1],
          [fx + A + 0.25, fy + s * k, fn.topZ + (k > 2.5 ? 0.9 : 0.4)],
          0.2,
          HULL,
          { lod: 1, seg: 8 }
        );
    // The uptakes: partitions across her open top.
    for (const dx of [-6.75, 0, 6.75])
      kit.box(
        [fx + dx, fy, fn.topZ - 0.35],
        [0.3, 2 * faceAt(dx) - 0.3, 0.7],
        TOP_BLACK
      );
    // Searchlights on the platforms (medium and high).
    for (const s of sides) {
      searchlight([fx - A - 1.7, fy + s * 2.2, F + 9.7], -0.6, s * 0.8);
      searchlight([fx - A - 1.7, fy + s * 2.2, F + 14.2], -0.6, s * 0.8);
    }
    searchlight([fx - A - 1.7, fy, F + 18.7], -1, 0);
    searchlight([fx + A + 1.4, fy, F + 10.7], 1, 0);
    // Her radar, fitted in 1941 on the funnel's forward lip: a big flat
    // frame of rods on a turning post, the control room under it.
    if (look.radar) {
      const rx = fx + A - 0.6;
      const rz = fn.topZ + 3.4;
      kit.slab(
        octagon(rx, fy, 1.7, 2, 0.5),
        fn.topZ - 0.4,
        fn.topZ + 1.4,
        HULL
      );
      kit.rod([rx, fy, fn.topZ + 1.3], [rx, fy, rz + 1.4], 0.2, HULL, {
        seg: 8,
      });
      const half = 2.7;
      for (let i = 0; i <= 6; i += 1) {
        const y = fy + (i / 3 - 1) * half;
        kit.box([rx + 0.35, y, rz + 1.2], [0.1, 0.1, 4.4], MAST, {
          ...(i % 6 !== 0 && { lod: 1 }),
        });
      }
      for (let i = 0; i <= 5; i += 1)
        kit.box(
          [rx + 0.35, fy, rz - 1 + i * 0.88],
          [0.1, 2 * half, 0.1],
          MAST,
          {
            ...(i % 5 !== 0 && { lod: 1 }),
          }
        );
    }
  }

  // The aircraft crane forward of the island (ref 08) and her aerial masts
  // at the deck edges (medium and high).
  strut([84, -FDH + 1, F], [84, -FDH + 1, F + 6], 0.7, HULL);
  strut([84, -FDH + 1, F + 5], [78, -FDH - 2.5, F + 9], 0.4, HULL);
  for (const [s, x] of [
    [1, 98],
    [1, -60],
    [1, -104],
    [-1, 98],
    [-1, -104],
  ] as [1 | -1, number][])
    strut(
      [x, s * (FDH + 1.1), F - FD.depth - 0.2],
      [x, s * (FDH + 1.1), F + 10],
      0.28,
      HULL,
      1
    );

  // -------------------------------------------------------------------------
  // Her planes, parked aft.
  for (const p of LEX_PLANES)
    plane(p.kind, p.x, p.y, lexFlightZ(p.x), 0, prisms, panels);

  // -------------------------------------------------------------------------
  // Under water: four screws on four shafts, the outer pair forward on
  // bossings; one rudder (ours, her photographs).
  const AP = -spec.lbp / 2;
  const propellers: Propeller[] = [
    { hub: [AP + 10, 4.5, 3.0], radius: 2.2, blades: 3, phase: 0.2 },
    { hub: [AP + 10, -4.5, 3.0], radius: 2.2, blades: 3, phase: 0.9 },
    { hub: [AP + 30, 10, 3.2], radius: 2.2, blades: 3, phase: 0.5 },
    { hub: [AP + 30, -10, 3.2], radius: 2.2, blades: 3, phase: 1.2 },
  ];
  function bossing(y: number, z: number, toX: number, r0: number, r1: number) {
    const inside = (x: number) =>
      [0, 0.7, -0.7].every(
        (k) =>
          hull.halfBreadth(x, z + k * r0) >=
          Math.abs(y) + r0 * Math.sqrt(1 - k * k) + 0.2
      );
    let x = toX;
    while (!inside(x) && x < 0) x += 0.5;
    return { from: [x, y, z] as V3, to: [toX, y, z] as V3, r0, r1 };
  }
  const bossings = [1, -1].flatMap((s) => [
    bossing(s * 4.5, 3.0, AP + 10.6, 1.1, 0.5),
    bossing(s * 10, 3.2, AP + 30.6, 1.3, 0.5),
  ]);
  // Tucked under her cruiser stern's foot, abaft the inner screws.
  const lead = AP + 3;
  const chord = 5;
  const trail = lead - chord;
  const rudder: ShipRecipe["rudder"] = {
    outline: [
      [lead, 1.0],
      [trail + 1, 1.0],
      [trail, 2.2],
      [trail, 8],
      [lead, 8.4],
    ],
    thickness: 0.6,
    taper: { lead: 0.6, trail: 0.16 },
    centre: [lead - chord / 2, 0, 4.6],
    stock: { x: lead, z0: 0.9, z1: 10, r: 0.34 },
  };

  const anchors = (["port", "starboard"] as const).map((side) => {
    const s = side === "port" ? 1 : -1;
    const x = stem - 12;
    const z = spec.sheerZ(x) - 3.5;
    return {
      p: [x, s * hull.halfBreadth(x, z), z] as V3,
      side,
      stockless: { size: 3.6 },
    };
  });

  // LEXINGTON across her stern (her nameplate, found by the ROV in 2018).
  const names: NameBoard[] = [
    {
      where: "stern",
      x: stern,
      z: spec.sheerZ(stern) - 1.6,
      side: "aft",
      width: 8,
      height: 1.1,
      rows: 3,
    },
  ];

  // Jack and ensign staffs at the flight deck's ends.
  const staffs = [
    {
      foot: [FD.fwdX - 1, 0, lexFlightZ(FD.fwdX - 1)] as V3,
      top: [FD.fwdX - 0.8, 0, lexFlightZ(FD.fwdX - 1) + 4.5] as V3,
      color: MAST,
    },
    {
      foot: [FD.aftX + 1, 0, lexFlightZ(FD.aftX + 1)] as V3,
      top: [FD.aftX + 0.6, 0, lexFlightZ(FD.aftX + 1) + 5.5] as V3,
      color: MAST,
    },
  ];

  return {
    spec,
    hull,
    layout,
    deckIndex,
    deckZ,
    houses: [],
    domes: [],
    funnels,
    masts: [],
    boats: [],
    davits: [],
    lights: [],
    vents: [],
    benches: [],
    bollards: [],
    capstans: [],
    cranes: [],
    hatches: [],
    rails: [],
    wires,
    funnelGuys: funnels.map(() => []),
    propellers,
    rudder,
    bossings,
    anchors,
    names,
    paint,
    blocks,
    boxes: [...boxes, ...kit.boxes],
    solids: kit.solids,
    rounds: kit.rounds,
    prisms,
    panels: [...panels, ...kit.panels],
    ledgeDecks: ["Hangar", "Second", "Third", "First platform"],
    sheerLineZ: () => 1000,
    staffs,
    paintedBoxes: true,
  };
}
