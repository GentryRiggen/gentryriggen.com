import {
  ARIZONA_BREAK_X,
  ARIZONA_MASTS,
  ARIZONA_TURRETS,
} from "@/lib/shipwreck/ships/arizona";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { createHullSurface } from "./hullSurface";
import { plane } from "./lexingtonRecipe";
import {
  hash01,
  type Block,
  type FunnelRecipe,
  type LightSpot,
  type MastRecipe,
  type NameBoard,
  type Panel,
  type Placement,
  type Prism,
  type Propeller,
  type RailRun,
  type ShipLayout,
  type ShipPaint,
  type ShipRecipe,
  type V3,
  type Wire,
} from "./titanicRecipe";
import {
  ShapeList,
  inset,
  mirrored,
  octagon,
  oval,
  type Outline,
} from "./warshipKit";

/**
 * USS Arizona (BB-39) as on 7 December 1941, after her 1929–31 rebuild: a
 * Pennsylvania-class battleship. Drawn from her own Booklet of General
 * Plans (National Archives: outboard profile, bridges and platforms
 * 75840422; superstructure, upper and main decks 75840424, 1/16 inch to
 * the foot) and the Norfolk Navy Yard's photographs of 2 March 1931
 * (19-LC-19B-1 to -5): the upper deck from the stem back to its curved
 * break at frame 90, four triple 14-inch turrets, her 5-inch guns in the
 * scalloped house round the superstructure deck and the anti-aircraft
 * guns in their shields on top, the bridge in tiers round the foremast,
 * one funnel, two tripod masts with three-tier fighting tops, boats
 * nested between two cranes, and two catapults with their float planes
 * (planes aboard that morning: ours).
 * Pure data and placement maths, like `titanicRecipe.ts`; `buildShip.ts`
 * turns it into geometry.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel at
 * midships. Her decks (`spec.decks`): Bridge, Superstructure, Main (the
 * top of the hull), Second, Third, First platform, Second platform, Hold.
 * The data's "Superstructure" height is the plans' upper deck. Heights
 * over it are the plans' less 0.4 m (her main deck is that much lower in
 * the data).
 *
 * Her foremast above the bridge and its fighting top are built apart
 * (shipModel's `apartMasts`) so the scene can tip them forward after the
 * blast (`mastWreck.ts`); the lower legs stay with the paint mesh. No
 * people, no flags drawn on her (spec R9).
 */

/** Her paints (spec R8, from her photographs). */
export type ArizonaLivery = "dark-grey-1941" | "light-grey-1916";
/** Measure 1: dark grey below the funnel's top. */
const MEASURE_1 = 0x4f555c;
/** Measure 1's light grey, above the funnel's top (the fighting tops). */
const LIGHT_GREY = 0x8c9298;
/** The navy's peacetime light grey, all over (1916). */
const PEACE_GREY = 0x9a9fa3;
/** Under the water: anti-fouling red. */
const BOTTOM = 0x5e2219;
/** Her black boot-top. */
const BOOT = 0x18191b;
/** Her teak decks, weathered grey-brown. */
const TEAK = 0x9c8a6c;
/** House tops and platforms: deck grey. */
const DECK_GREY = 0x62676c;
const GUN_STEEL = 0x3a3f45;
const STEEL_DARK = 0x24272b;
const GLASS = 0x141b22;
const DARK = 0x101215;
const BOAT_GREY = 0x858b91;
const CANVAS = 0xa39c86;
const RAFT = 0x747a80;
const CHAIN = 0x2b2623;
/** Her float planes' floats: blue-grey over light grey. */
const FLOAT_GREY = 0xb4bcc2;

const PAINTS: Record<ArizonaLivery, { hull: number; mast: number }> = {
  "dark-grey-1941": { hull: MEASURE_1, mast: LIGHT_GREY },
  "light-grey-1916": { hull: PEACE_GREY, mast: PEACE_GREY },
};

/** The cruiser stern's rounding in plan (m, drawing only). */
const STERN_ROUND_M = 9;
/** The upper deck (the plans'), level from the break to the stem. */
const UPPER = 16.2;
/** The superstructure deck over it. */
const SUPER = 18.9;
/** Measure 1's change of grey, the funnel's top [her photographs]. */
const GREY_LINE = 32;
/** A turret's gun house, and how far the guns stand out of it. */
const HOUSE_H = 3.0;
const BARBETTE_R = 4.9;
const GUN_OUT = 9.6;

/**
 * The house under the superstructure deck, half-breadth by x: it steps in
 * and out round the 5-inch guns (deck plan).
 */
const CASEMATE: [number, number][] = [
  [-17, 10.4],
  [-4.6, 10.4],
  [-3, 13.3],
  [11.4, 13.3],
  [13, 11.6],
  [20.6, 11.6],
  [23, 8.8],
  [27.4, 7.2],
  [29.2, 4.4],
];
function casemateHalf(x: number): number {
  const c = CASEMATE;
  if (x <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i += 1)
    if (x <= c[i][0]) {
      const u = (x - c[i - 1][0]) / (c[i][0] - c[i - 1][0]);
      return c[i - 1][1] + (c[i][1] - c[i - 1][1]) * u;
    }
  return c[c.length - 1][1];
}

/** A bridge tier's plan: square aft, its front corners cut back. */
function tier(x0: number, x1: number, hw: number, cut: number): Outline {
  return mirrored([
    [x1, hw - cut * 1.1],
    [x1 - cut, hw],
    [x0, hw],
  ]);
}

export function arizonaRecipe(
  spec: ShipSpec,
  livery: string = "dark-grey-1941"
): ShipRecipe {
  const colours = PAINTS[livery as ArizonaLivery] ?? PAINTS["dark-grey-1941"];
  const GREY = colours.hull;
  const HIGH = colours.mast;
  const hull = createHullSurface(
    spec,
    undefined,
    undefined,
    undefined,
    STERN_ROUND_M
  );
  const deckByName = new Map(spec.decks.map((d, i) => [d.name, i]));
  const deckIndex = (name: string): number => {
    const i = deckByName.get(name);
    if (i === undefined) throw new Error(`no deck ${name}`);
    return i;
  };
  const deckZ = (name: string, x: number): number =>
    spec.decks[deckIndex(name)].z + (spec.sheerZ(x) - spec.depth);
  const edge = (x: number): number => hull.topHalfBreadth(x);
  const Main = (x: number) => deckZ("Main", x);
  const sides: (1 | -1)[] = [1, -1];
  const stem = hull.xMax;
  const stern = hull.xMin;
  const BREAK = ARIZONA_BREAK_X;

  const paint: ShipPaint = {
    funnel: GREY,
    funnelTop: BOOT,
    sheerLine: null,
    name: "ARIZONA",
    // A warship: her name alone, no port under it.
    port: "",
    mast: HIGH,
    fittings: GREY,
    vent: GREY,
    letters: { bow: 0xf2efe6, stern: 0xf2efe6, font: "sans", weight: "heavy" },
    hull: { topsides: GREY, bottom: BOTTOM, boot: BOOT, relief: 0.25 },
    boat: { hull: BOAT_GREY, bottom: BOAT_GREY },
  };

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: BREAK,
    poopTo: BREAK,
    bridgeDeckFrom: BREAK,
    bridgeDeckTo: 29,
    boatDeckFrom: BREAK,
    boatDeckTo: 29,
    promenadeEnclosedFrom: 29,
    aHouseInset: 0.5,
    loadWaterline: spec.draught,
    bootTop: 0.7,
  };

  /** What stays with her hull; `fore` and `main` go with their masts. */
  const ship = new ShapeList();
  const fore = new ShapeList();
  const main = new ShapeList();
  const prisms: Prism[] = [];
  const panels: Panel[] = [];

  // -------------------------------------------------------------------------
  // The decks: the teak quarterdeck; the upper deck from its break to the
  // stem, her side plating carried up to it; the superstructure deck over
  // the 5-inch guns' house.
  const upperTop = UPPER + 0.02;
  const blocks: Block[] = [
    {
      id: "quarterdeck",
      x0: stern + 0.02,
      x1: BREAK + 0.5,
      deck: "Main",
      h: 0.03,
      wall: "white",
      wallColor: GREY,
      roof: "pine",
      roofColor: TEAK,
      camber: 0.25,
      ends: false,
    },
    {
      id: "upper-deck",
      x0: BREAK,
      x1: stem - 0.02,
      deck: "Main",
      h: 3.2,
      topZ: UPPER,
      wall: "plating",
      roof: "pine",
      roofColor: TEAK,
    },
    {
      id: "casemates",
      x0: CASEMATE[0][0],
      x1: CASEMATE[CASEMATE.length - 1][0],
      deck: "Superstructure",
      dz: -0.4,
      h: SUPER - UPPER + 0.4,
      halfWidthAt: casemateHalf,
      wall: "white",
      wallColor: GREY,
      roof: "pine",
      roofColor: TEAK,
    },
  ];
  // The break: the bulkhead across it, its doors and ladders, and the side
  // plating sweeping down to the quarterdeck in a curve (her photographs).
  const bx = BREAK - 0.05;
  const bw = edge(BREAK) - 0.06;
  ship.box([bx, 0, 14.6], [0.12, 2 * bw, 3.2], GREY);
  for (const y of [-9.4, -3, 3, 9.4])
    ship.box([bx - 0.06, y, 14.15], [0.08, 0.95, 2.0], DARK, { lod: 1 });
  for (const s of sides) {
    ship.bar([bx - 2.6, s * 12.2, 13], [bx, s * 12.2, UPPER], 0.14, GREY);
    ship.bar([bx - 2.6, s * 13.2, 13], [bx, s * 13.2, UPPER], 0.14, GREY);
    for (let k = 1; k < 8; k += 1)
      ship.box(
        [bx - 2.6 + 2.6 * (k / 8), s * 12.7, 13 + 3.2 * (k / 8)],
        [0.28, 1, 0.05],
        DECK_GREY,
        { lod: 2 }
      );
    prisms.push({
      o: [0, s * (edge(BREAK - 2) - 0.1), 0],
      u: [1, 0, 0],
      v: [0, 0, 1],
      pts: [
        [BREAK, 12.8],
        [BREAK, UPPER],
        [BREAK - 0.8, UPPER - 0.55],
        [BREAK - 1.8, UPPER - 1.5],
        [BREAK - 3, 13.9],
        [BREAK - 4.6, 13.25],
        [BREAK - 6.2, 13],
        [BREAK - 6.2, 12.8],
      ],
      depth: 0.16,
      color: GREY,
    });
  }

  // -------------------------------------------------------------------------
  // Turrets (ARIZONA_TURRETS): sloping face and sides, the overhanging
  // back, the rangefinder's ears, three stepped barrels in their canvas
  // bucklers. Turrets 1–2 face forward, 3–4 aft.
  const houseFoot: Outline = mirrored([
    [6.9, 3.3],
    [3.6, 4.7],
    [-2.6, 4.7],
    [-5.4, 3.5],
    [-6.2, 1.4],
  ]);
  const houseRoof: Outline = mirrored([
    [4.3, 2.9],
    [2.5, 3.9],
    [-2.6, 4.1],
    [-5.3, 3.2],
    [-6.1, 1.3],
  ]);
  for (const t of ARIZONA_TURRETS) {
    const dir = t.x > 0 ? 1 : -1;
    const foot = t.x > 0 ? UPPER : Main(t.x);
    const floor = foot + (t.raised ? 4.6 : 1.4);
    const roof = floor + HOUSE_H;
    const X = (x: number) => t.x + dir * x;
    const placed = (o: Outline): Outline => o.map(([x, y]) => [X(x), y]);
    ship.rod([t.x, 0, foot - 0.1], [t.x, 0, floor - 0.35], BARBETTE_R, GREY, {
      seg: 28,
    });
    ship.rod([t.x, 0, floor - 0.35], [t.x, 0, floor], 5.15, GREY, { seg: 28 });
    ship.taper(placed(houseFoot), floor, placed(houseRoof), roof, GREY);
    // The roof's plate, its edge standing proud, and the crown over it.
    ship.slab(placed(inset(houseRoof, 0.25)), roof, roof + 0.12, GREY);
    // Rangefinder ears through the sides at the back.
    for (const s of sides) {
      ship.box([X(-3.6), s * 4.75, roof - 0.95], [1.5, 1.5, 1.0], GREY);
      ship.box([X(-2.82), s * 5.05, roof - 0.95], [0.08, 0.6, 0.5], GLASS);
      // The pointers' and trainers' sight hoods on the roof.
      ship.box([X(2.2), s * 2.8, roof + 0.32], [0.9, 0.7, 0.45], GREY, {
        lod: 1,
      });
      // Ladder rungs and hand rails up the side.
      ship.bar(
        [X(-1.4), s * 4.76, floor + 0.1],
        [X(-1.4), s * 4.2, roof],
        0.1,
        GREY,
        { lod: 2 }
      );
    }
    ship.box([X(-3.4), 0, roof + 0.22], [1.0, 1.0, 0.3], GREY, { lod: 1 });
    // Life rafts lashed on the low turrets' roofs (1941).
    if (!t.raised)
      for (const y of [-2, 2]) {
        ship.slab(
          octagon(X(-0.6), y, 1.9, 0.95, 0.5),
          roof + 0.1,
          roof + 0.55,
          RAFT,
          { lod: 1 }
        );
        ship.slab(
          octagon(X(-0.6), y, 1.4, 0.5, 0.3),
          roof + 0.5,
          roof + 0.58,
          DARK,
          { lod: 2 }
        );
      }
    // The guns, up two degrees.
    const up = 0.035;
    for (const y of [-1.75, 0, 1.75]) {
      const from: V3 = [X(5.0), y, floor + 1.45];
      const on = (d: number): V3 => [from[0] + dir * d, y, from[2] + d * up];
      ship.rod(on(0), on(1.75), 0.84, STEEL_DARK, { r1: 0.66, seg: 12 });
      ship.rod(on(1.2), on(5.2), 0.58, GREY, { r1: 0.54, seg: 12 });
      ship.rod(on(5.2), on(1.6 + GUN_OUT), 0.45, GREY, { r1: 0.34, seg: 12 });
      ship.rod(on(1.3 + GUN_OUT), on(1.65 + GUN_OUT), 0.4, GREY, { seg: 12 });
      ship.rod(on(1.6 + GUN_OUT), on(1.67 + GUN_OUT), 0.24, DARK, {
        seg: 10,
        lod: 1,
      });
    }
  }

  // -------------------------------------------------------------------------
  // Her 5-inch/51 guns, five a side, in round sponsons on the casemates'
  // corners; the eight 5-inch/25 anti-aircraft guns in their ballistic
  // shields on the superstructure deck (deck plan).
  for (const s of sides) {
    for (const [x, aim] of [
      [-10.8, -0.5],
      [-0.8, -0.35],
      [9.6, 0.35],
      [18.6, 0.5],
      [26.6, 0.8],
    ]) {
      const y = s * (casemateHalf(x) - 0.55);
      ship.rod([x, y, UPPER], [x, y, SUPER + 0.05], 1.5, GREY, { seg: 14 });
      const d: V3 = [Math.sin(aim), s * Math.cos(aim), 0.03];
      const on = (k: number): V3 => [
        x + d[0] * k,
        y + d[1] * k,
        UPPER + 1.45 + d[2] * k,
      ];
      ship.rod(on(1.2), on(2.3), 0.42, STEEL_DARK, { r1: 0.3, seg: 8 });
      ship.rod(on(1.4), on(6.6), 0.19, GUN_STEEL, { r1: 0.12, seg: 8 });
    }
    for (const [x, y0, aim] of [
      [-8.8, 9.6, -0.2],
      [1.4, 11.4, -0.1],
      [11.6, 10.4, 0.15],
      [20, 8.4, 0.3],
    ]) {
      const y = s * y0;
      ship.tub(oval(x, y, 2.75, 2.6, 14), SUPER + 0.3, 1.15, GREY, {
        floor: DECK_GREY,
        thick: 0.7,
      });
      const z = SUPER + 0.3;
      ship.rod([x, y, z], [x, y, z + 1.2], 0.62, GUN_STEEL, { r1: 0.45 });
      ship.box([x, y, z + 1.6], [1.5, 0.9, 0.85], GUN_STEEL, { yaw: aim * s });
      const d: V3 = [Math.sin(aim) * 0.8, s * Math.cos(aim) * 0.8, 0.6];
      const g = (k: number): V3 => [
        x + d[0] * k,
        y + d[1] * k,
        z + 1.7 + d[2] * k,
      ];
      ship.rod(g(-0.8), g(3.7), 0.17, GUN_STEEL, { r1: 0.11, seg: 8 });
      // Ready ammunition boxes.
      ship.box([x - 1.6, y - s * 2.9, SUPER + 0.45], [1.3, 0.7, 0.9], GREY, {
        lod: 2,
      });
    }
    // The empty 1.1-inch tubs by turret 2 (their guns never came).
    ship.tub(oval(26.2, s * 6.2, 1.9, 1.9, 12), SUPER + 0.7, 1.05, GREY, {
      floor: DECK_GREY,
      thick: 0.9,
    });
  }

  // -------------------------------------------------------------------------
  // The bridge, in tiers round the foremast's foot, and the conning tower
  // before it (outboard profile and platform plans).
  const DECKHOUSE = tier(9.5, 25, 5.2, 1.6);
  ship.slab(DECKHOUSE, SUPER, 21.4, GREY, { top: DECK_GREY });
  ship.windows(DECKHOUSE, 19.95, 0.85, 1.9, 2.4, DARK, { lod: 1 });
  ship.slab(tier(11.5, 25, 4.6, 1.6), 21.4, 23.6, GREY, { top: DECK_GREY });
  ship.windows(tier(11.5, 25, 4.6, 1.6), 22.6, 0.42, 0.42, 1.4, GLASS, {
    lod: 1,
  });
  // The conning tower: an oval of armour, its slits, its flat cap.
  const CT = oval(25.9, 0, 2.5, 2.9, 20);
  ship.slab(CT, UPPER, 24.7, GREY);
  ship.slab(inset(CT, -0.18), 24.7, 24.95, GREY);
  ship.windows(CT, 24.0, 0.62, 0.22, 0.2, DARK, {
    keep: (x) => x > 25.2,
  });
  // The flag bridge: wide wings with signal lamps on their ends.
  const FLAG = mirrored([
    [26.4, 3.2],
    [24.4, 5.2],
    [20.6, 6.2],
    [18.6, 8.6],
    [13, 8.6],
    [11.2, 6],
  ]);
  ship.tub(FLAG, 23.6, 1.05, GREY, { floor: DECK_GREY });
  const T3 = tier(12, 24.2, 4.0, 1.5);
  ship.slab(T3, 23.6, 25.9, GREY, { top: DECK_GREY });
  ship.windows(T3, 24.95, 0.45, 0.45, 1.0, GLASS, { lod: 1 });
  // The emergency cabins' platform, and the navigating bridge over it.
  ship.tub(tier(12, 25.2, 5.3, 2), 25.9, 0.95, GREY, { floor: DECK_GREY });
  const T4 = tier(12.8, 24, 3.6, 1.4);
  ship.slab(T4, 25.9, 27.9, GREY, { top: DECK_GREY });
  ship.windows(T4, 27.05, 0.45, 0.45, 1.1, GLASS, { lod: 1 });
  const NAV = mirrored([
    [25.4, 2.4],
    [23.6, 4.4],
    [20.4, 5],
    [19.4, 7.4],
    [16.4, 7.4],
    [15.4, 4.6],
    [12.6, 4.2],
  ]);
  ship.tub(NAV, 27.9, 1.05, GREY, { floor: DECK_GREY });
  const PILOT = tier(14.6, 23.8, 3.5, 1.5);
  ship.slab(PILOT, 27.9, 30.2, GREY, { top: DECK_GREY });
  ship.windows(PILOT, 29.45, 0.78, 0.72, 0.22, GLASS);
  const RFDECK = tier(12.8, 24.8, 4.7, 2.2);
  ship.tub(RFDECK, 30.2, 1.0, GREY, { floor: DECK_GREY });
  // The 20-foot rangefinder, turned a little out.
  ship.rod([22, 0, 30.2], [22, 0, 31.5], 1.15, GREY, { r1: 0.95 });
  ship.taper(
    octagon(22, 0, 1.5, 1.9, 0.6),
    31.4,
    octagon(22, 0, 1.2, 1.6, 0.5),
    33,
    GREY
  );
  ship.rod([22.2, -3.3, 32.2], [22.2, 3.3, 32.2], 0.52, GREY, { seg: 10 });
  for (const s of sides) {
    ship.rod([22.2, s * 3.3, 32.2], [22.2, s * 3.75, 32.2], 0.62, GREY, {
      seg: 10,
    });
    ship.box([22.75, s * 3.45, 32.2], [0.2, 0.35, 0.35], GLASS, { lod: 1 });
    // Anti-aircraft directors and wing lamps.
    ship.rod([17, s * 3.5, 30.2], [17, s * 3.5, 31.9], 0.75, GREY);
    ship.box([17, s * 3.5, 32.2], [1.3, 1.1, 0.8], GREY);
    searchlight(ship, [15.6, s * 7.9, 24.6], [0.3, s, 0.1], 0.42, GREY);
    searchlight(ship, [18, s * 6.7, 29], [0.6, s, 0.1], 0.36, GREY);
    // Running lights' screens on the bridge wings.
    ship.box([18, s * 7.5, 28.6], [1, 0.1, 0.35], s > 0 ? 0x4a1a1a : 0x1a3a2a, {
      lod: 2,
    });
    // Struts under the wings.
    ship.bar([16, s * 4.6, 21.6], [16, s * 8.2, 23.4], 0.16, GREY, { lod: 1 });
    ship.bar([18, s * 3.6, 26.1], [18, s * 7.1, 27.7], 0.16, GREY, { lod: 1 });
  }

  // -------------------------------------------------------------------------
  // The funnel: one, round, a black cap; its casing, two shielded
  // platforms on its sides and the pipes up its after face.
  const funnels: FunnelRecipe[] = spec.funnels.map((f, i) => ({
    index: i,
    x: f.x,
    baseZ: SUPER,
    topZ: f.topZ,
    dummy: f.dummy,
    semiA: 2.95,
    semiB: 2.85,
    rake: 0,
    blackTop: 1.1,
    bands: [0.52, 0.86],
    pipes: [
      { y: -1.2, r: 0.16 },
      { y: 1.2, r: 0.16 },
    ],
    hasWhistle: true,
  }));
  for (const f of funnels) {
    const casing = octagon(f.x - 0.2, 0, 4.1, 4.3, 1.4);
    ship.slab(casing, SUPER, 22.4, GREY, { top: DECK_GREY });
    ship.windows(casing, 20.9, 1.1, 1.0, 0.9, STEEL_DARK, { lod: 1 });
    for (const s of sides) {
      ship.tub(oval(f.x, s * 4.3, 2.3, 1.9, 12), 25.2, 1.0, GREY, {
        floor: DECK_GREY,
      });
      ship.tub(oval(f.x, s * 4.1, 2.1, 1.7, 12), 28.9, 1.05, GREY, {
        floor: DECK_GREY,
      });
      searchlight(ship, [f.x + 0.6, s * 4.8, 25.9], [0.4, s, 0.1], 0.5, GREY);
      // .50-calibre machine guns.
      for (const dx of [-0.9, 0.9]) {
        ship.rod(
          [f.x + dx, s * 4.5, 28.9],
          [f.x + dx, s * 4.5, 29.9],
          0.1,
          GUN_STEEL,
          { lod: 1 }
        );
        ship.bar(
          [f.x + dx, s * 4.2, 29.8],
          [f.x + dx, s * 5.5, 30.8],
          0.12,
          GUN_STEEL,
          { lod: 1 }
        );
      }
      ship.bar([f.x, s * 2.9, 23], [f.x, s * 5.6, 24.9], 0.18, GREY, {
        lod: 1,
      });
      ship.bar([f.x, s * 2.9, 27], [f.x, s * 5.2, 28.6], 0.18, GREY, {
        lod: 1,
      });
    }
  }

  // -------------------------------------------------------------------------
  // Tripod masts: a pole and two struts carrying platforms and a
  // three-tier fighting top, dark below the funnel's top and light above.
  const { fore: F, main: M } = ARIZONA_MASTS;
  const foreFoot = 30.2;
  const mainFoot = Main(M.x);
  /** A strut between two points, split where the grey changes. */
  function leg(list: ShapeList, a: V3, b: V3, r: number): void {
    const k = (GREY_LINE - a[2]) / (b[2] - a[2]);
    if (k <= 0 || k >= 1) {
      list.rod(a, b, r, a[2] >= GREY_LINE - 0.01 ? HIGH : GREY);
      return;
    }
    const m = lerp(a, b, k);
    list.rod(a, m, r, GREY);
    list.rod(m, b, r, HIGH);
  }
  for (const s of sides) {
    // The foremast's struts: whole to the bridge's roof with the ship, on
    // up with the mast.
    const a: V3 = [7.4, s * 4.7, SUPER];
    const b: V3 = [14.8, s * 1.1, F.fightingTopZ];
    const at = lerp(a, b, (foreFoot - SUPER) / (F.fightingTopZ - SUPER));
    ship.rod(a, at, 0.52, GREY);
    leg(fore, at, b, 0.5);
    leg(main, [-16.9, s * 5.2, UPPER], [-22.4, s * 1.1, M.fightingTopZ], 0.55);
  }
  // Dark sleeves: the poles below the change of grey.
  fore.rod([F.x, 0, foreFoot], [F.x, 0, GREY_LINE], 0.74, GREY);
  main.rod([M.x, 0, mainFoot], [M.x, 0, GREY_LINE], 0.86, GREY);

  /** The three-tier top over (x, 0): two stations and the director. */
  function fightingTop(list: ShapeList, x: number, z: number): void {
    const low = octagon(x, 0, 3.0, 3.2, 1.1);
    const mid = octagon(x, 0, 2.55, 2.6, 0.9);
    const round = oval(x, 0, 1.75, 1.75, 14);
    // Its floor flares out from the tripod's head.
    list.taper(octagon(x, 0, 1.6, 1.8, 0.6), z - 0.9, low, z, HIGH);
    list.slab(low, z, z + 2.5, HIGH, { top: DECK_GREY });
    list.slab(inset(low, -0.1), z + 2.4, z + 2.55, HIGH);
    list.windows(low, z + 1.75, 0.62, 0.5, 0.2, GLASS);
    list.slab(mid, z + 2.5, z + 4.6, HIGH, { top: DECK_GREY });
    list.slab(inset(mid, -0.1), z + 4.5, z + 4.65, HIGH);
    list.windows(mid, z + 3.95, 0.55, 0.45, 0.2, GLASS);
    list.slab(round, z + 4.6, z + 6.3, HIGH);
    list.windows(round, z + 5.65, 0.5, 0.75, 0.12, GLASS);
    list.taper(
      oval(x, 0, 1.95, 1.95, 14),
      z + 6.3,
      oval(x, 0, 0.5, 0.5, 14),
      z + 6.75,
      HIGH
    );
  }
  fightingTop(fore, F.x - 0.3, F.fightingTopZ);
  fightingTop(main, M.x + 0.3, M.fightingTopZ);

  // The foremast's platforms, its long signal yard, and the range clock
  // that told the ship astern how far off the target was.
  fore.tub(octagon(F.x - 0.4, 0, 2.5, 2.9, 0.9), 34.8, 0.95, HIGH, {
    floor: DECK_GREY,
  });
  fore.slab(octagon(F.x - 0.4, 0, 1.9, 2.1, 0.7), 37.3, 37.5, HIGH, {
    lod: 1,
  });
  rangeClock(fore, F.x + 0.75, 36.6, 1);
  yard(fore, F.x + 0.9, F.fightingTopZ - 0.3, 10.4);
  // The mainmast's: the after rangefinder's platform, the four-cornered
  // searchlight platform, the machine-gun tub over the top.
  main.tub(
    mirrored([
      [-16.6, 2.6],
      [-18.4, 3.6],
      [-24, 3.4],
      [-28.4, 1.4],
    ]),
    27.6,
    0.95,
    GREY,
    { floor: DECK_GREY }
  );
  main.rod([-26.6, 0, 27.6], [-26.6, 0, 28.8], 0.5, GREY);
  main.rod([-26.6, -1.9, 29.2], [-26.6, 1.9, 29.2], 0.4, GREY, { seg: 10 });
  main.tub(
    mirrored([
      [-16.8, 1.8],
      [-17.2, 4.4],
      [-20, 4.4],
      [-20.8, 2.4],
      [-22.4, 2.4],
      [-23, 4.2],
      [-25.4, 4.2],
      [-25.8, 1.6],
    ]),
    31.9,
    0.6,
    HIGH,
    { floor: DECK_GREY }
  );
  for (const s of sides)
    for (const x of [-18.5, -24.2])
      searchlight(
        main,
        [x, s * 3.3, 33.3],
        [x < -20 ? -0.7 : 0.7, s, 0.05],
        0.7,
        HIGH
      );
  main.slab(octagon(M.x + 0.6, 0, 2.2, 2.4, 0.8), 35.3, 35.5, HIGH, {
    lod: 1,
  });
  rangeClock(main, M.x - 0.8, 37.2, -1);
  yard(main, M.x - 1, M.fightingTopZ - 0.3, 6.2);
  main.tub(octagon(M.x + 1.1, 0, 2.7, 2.7, 0.9), 46.7, 1.05, HIGH, {
    floor: DECK_GREY,
  });
  for (const [dx, dy] of [
    [1.6, 1.6],
    [1.6, -1.6],
    [-1.4, 1.6],
    [-1.4, -1.6],
  ]) {
    main.bar(
      [M.x + 0.3 + dx * 0.7, dy * 0.7, 45],
      [M.x + 0.8 + dx, dy, 46.5],
      0.14,
      HIGH
    );
    main.bar(
      [M.x + 1.1 + dx, dy, 47.4],
      [M.x + 1.1 + dx * 1.5, dy * 1.5, 48.8],
      0.12,
      GUN_STEEL,
      { lod: 1 }
    );
  }
  const shapesOf = (l: ShapeList) => ({
    boxes: l.boxes,
    solids: l.solids,
    rounds: l.rounds,
    panels: l.panels,
  });
  const masts: MastRecipe[] = [
    {
      id: "fore",
      x: F.x,
      baseZ: foreFoot,
      topZ: F.topZ,
      r0: 0.7,
      r1: 0.12,
      rake: 0,
      yard: true,
      shapes: shapesOf(fore),
    },
    {
      id: "main",
      x: M.x,
      baseZ: mainFoot,
      topZ: M.topZ,
      r0: 0.82,
      r1: 0.12,
      rake: 0,
      yard: true,
      shapes: shapesOf(main),
    },
  ];

  // -------------------------------------------------------------------------
  // Boats nested between the cranes and the funnel, two whaleboats
  // outboard, and the two cranes on their king posts.
  const nest: [number, number, number, number, number, number][] = [
    // x, y, z over the deck, length, beam, depth.
    [-7.4, 0, 0.7, 15.2, 3.7, 1.8],
    [-7.8, 0, 2.7, 12.2, 3.2, 1.5],
    [-8.2, 0, 4.4, 9.1, 2.4, 1.1],
    [-8.4, 4.4, 0.7, 14, 3.5, 1.7],
    [-8.4, -4.4, 0.7, 14, 3.5, 1.7],
    [-8.8, 4.4, 2.6, 11, 2.9, 1.3],
    [-8.8, -4.4, 2.6, 11, 2.9, 1.3],
    [-13.6, 11.9, 0.9, 9.1, 2.3, 1],
    [-13.6, -11.9, 0.9, 9.1, 2.3, 1],
  ];
  nest.forEach(([x, y, z, len, b, d], i) => {
    ship.boat([x, y, SUPER + z], len, b, d, BOAT_GREY, i % 2 ? CANVAS : RAFT);
    for (const dx of [-0.28, 0.28])
      ship.box(
        [x + dx * len, y, SUPER + (z > 1 ? z - 0.1 : z / 2)],
        [0.3, b * 0.9, z > 1 ? 0.4 : z],
        STEEL_DARK,
        { lod: 1 }
      );
  });
  for (const s of sides) {
    const x = -16.2;
    const y = s * 8.2;
    ship.rod([x, y, UPPER - 3.2], [x, y, 25.2], 0.95, GREY, { r1: 0.85 });
    ship.rod([x, y, 25.2], [x, y, 25.9], 1.35, GREY);
    ship.rod([x, y, 25.9], [x, y, 30.6], 0.62, GREY, { r1: 0.45 });
    ship.box([x - 0.9, y, 27], [1.5, 1.7, 1.9], GREY);
    // The boom, its knee and its tackle.
    const heel: V3 = [x + 0.6, y, 26.4];
    const knee: V3 = [x + 8.2, y * 0.94, 31];
    const head: V3 = [x + 16, y * 0.88, 32.2];
    ship.bar(heel, knee, 0.62, GREY);
    ship.bar(knee, head, 0.46, GREY);
    ship.bar([x, y, 30.4], knee, 0.1, STEEL_DARK, { lod: 1 });
    ship.bar(head, [head[0], head[1], 28.6], 0.07, STEEL_DARK, { lod: 1 });
    ship.box([head[0], head[1], 28.4], [0.4, 0.3, 0.6], STEEL_DARK, { lod: 1 });
  }

  // -------------------------------------------------------------------------
  // The catapults and their float planes (planeShapes.ts): one on turret
  // 3's roof, one on the quarterdeck, and the crane that lifts them.
  const planeAt = (x: number, z: number, yaw: number) => {
    // The plane's middle over its big float.
    const zc = z + 2.35;
    plane("SBD", x, 0, zc, yaw, prisms, panels, true);
    const d = Math.cos(yaw);
    ship.solids.push({
      rings: [-3.9, -2.4, 0.6, 2.8, 3.7].map((u, i): V3[] => {
        const b = [0.12, 0.42, 0.55, 0.48, 0.1][i];
        const lift = [0.45, 0.1, 0, 0.12, 0.6][i];
        const X = x + d * (u + 0.7);
        return [
          [X, b, z + 1.05],
          [X, b * 0.8, z + 0.35 + lift * 0.6],
          [X, 0, z + 0.1 + lift],
          [X, -b * 0.8, z + 0.35 + lift * 0.6],
          [X, -b, z + 1.05],
        ];
      }),
      color: FLOAT_GREY,
    });
    for (const u of [-0.6, 1.9])
      ship.bar(
        [x + d * u, 0, z + 1],
        [x + d * u * 0.8, 0, zc - 0.2],
        0.22,
        FLOAT_GREY
      );
    for (const s of sides) {
      const fx = x + d * 0.3;
      ship.rod(
        [fx - d * 1, s * 4.6, z + 1.35],
        [fx + d * 0.9, s * 4.6, z + 1.35],
        0.2,
        FLOAT_GREY,
        { r1: 0.12 }
      );
      ship.bar(
        [fx, s * 4.6, z + 1.5],
        [fx, s * 4.4, zc + 0.1],
        0.09,
        FLOAT_GREY,
        { lod: 1 }
      );
    }
  };
  const catapult = (x0: number, x1: number, z: number, lod?: 1) => {
    const h = 1.1;
    for (const s of sides) {
      ship.bar([x0, s * 0.75, z + h], [x1, s * 0.75, z + h], 0.22, GREY);
      ship.bar(
        [x0 + 2, s * 0.6, z + 0.12],
        [x1 - 2, s * 0.6, z + 0.12],
        0.2,
        GREY
      );
      const n = 12;
      for (let i = 0; i < n; i += 1) {
        const a = x0 + ((x1 - x0) * i) / n;
        const b = x0 + ((x1 - x0) * (i + 1)) / n;
        const low = (x: number) => Math.min(Math.max(x, x0 + 2), x1 - 2);
        ship.bar(
          i % 2 ? [a, s * 0.75, z + h] : [low(a), s * 0.6, z + 0.12],
          i % 2 ? [low(b), s * 0.6, z + 0.12] : [b, s * 0.75, z + h],
          0.12,
          GREY,
          { lod: lod ?? 1 }
        );
      }
    }
    for (let i = 0; i <= 8; i += 1)
      ship.box([x0 + ((x1 - x0) * i) / 8, 0, z + h], [0.16, 1.5, 0.12], GREY, {
        lod: 1,
      });
  };
  const t3 = ARIZONA_TURRETS[2];
  const t3Roof = Main(t3.x) + 4.6 + HOUSE_H + 0.12;
  for (const x of [t3.x + 3.6, t3.x - 1.6])
    ship.box([x, 0, t3Roof + 0.25], [0.5, 2.6, 0.5], GREY);
  catapult(t3.x - 7.6, t3.x + 13.6, t3Roof + 0.45);
  planeAt(t3.x + 7.6, t3Roof + 1.6, Math.PI);
  const qz = Main(-80) + 0.05;
  ship.rod([-80, 0, qz], [-80, 0, qz + 0.75], 1.5, GREY, { seg: 18 });
  catapult(-89, -70.4, qz + 0.7);
  planeAt(-77.2, qz + 1.85, Math.PI);
  // The aeroplane crane right aft: a bent lattice jib.
  const cz = Main(-90.6);
  const jib: [V3, V3, number][] = [
    [[-90.4, 1.9, cz + 0.6], [-86.4, 1.9, cz + 7], 0.7],
    [[-86.4, 1.9, cz + 7], [-79, 1.9, cz + 9.6], 0.5],
  ];
  ship.rod([-90.4, 1.9, cz], [-90.4, 1.9, cz + 1.2], 0.8, GREY);
  for (const [a, b, w] of jib) {
    for (const s of sides)
      ship.bar(
        [a[0], a[1] + (s * w) / 2, a[2]],
        [b[0], b[1] + (s * w * 0.8) / 2, b[2]],
        0.2,
        GREY
      );
    for (let i = 0; i <= 6; i += 1) {
      const p = lerp(a, b, i / 6);
      ship.box(p, [0.1, w, 0.18], GREY, { lod: 2 });
    }
  }
  ship.bar([-91.2, 1.9, cz + 4.6], [-86.4, 1.9, cz + 7], 0.1, STEEL_DARK);
  ship.bar([-90.6, 1.9, cz + 1], [-91.2, 1.9, cz + 4.6], 0.2, GREY);
  ship.bar([-79, 1.9, cz + 9.6], [-79, 1.9, cz + 6.4], 0.08, STEEL_DARK, {
    lod: 1,
  });

  // -------------------------------------------------------------------------
  // Deck fittings: on the forecastle the windlasses, three anchor cables
  // to their hawse pipes, hatches, paravanes; motor boats and winches on
  // the quarterdeck.
  for (const y of [-3.1, 0, 3.1]) {
    const from: V3 = [64.4, y, UPPER];
    ship.rod(from, [from[0], y, UPPER + 0.85], 1.05, GREY, {
      r1: 0.95,
      seg: 14,
    });
    ship.rod(
      [from[0], y, UPPER + 0.85],
      [from[0], y, UPPER + 1.05],
      1.35,
      GREY,
      { seg: 14 }
    );
    const to: V3 = [80.2, y * 0.95 + (y === 0 ? 0.9 : 0), UPPER + 0.1];
    const n = 26;
    for (let i = 0; i < n; i += 1)
      ship.box(
        lerp([from[0] + 1.2, y, UPPER + 0.14], to, i / (n - 1)),
        i % 2 ? [0.52, 0.12, 0.26] : [0.52, 0.28, 0.12],
        CHAIN,
        { lod: 1, yaw: Math.atan2(to[1] - y, to[0] - from[0]) }
      );
    ship.slab(
      octagon(to[0] + 0.4, to[1], 0.95, 0.6, 0.3),
      UPPER,
      UPPER + 0.24,
      STEEL_DARK
    );
  }
  for (const s of sides) {
    // Winches with their drums athwartships.
    ship.rod(
      [61.4, s * 5.2, UPPER + 0.8],
      [61.4, s * 7.4, UPPER + 0.8],
      0.45,
      GREY
    );
    ship.box([61.4, s * 6.2, UPPER + 0.45], [1.7, 1.1, 0.9], GREY);
    ship.rod(
      [-70, s * 5, Main(-70) + 0.75],
      [-70, s * 7, Main(-70) + 0.75],
      0.42,
      GREY
    );
    ship.box([-70, s * 6, Main(-70) + 0.45], [1.6, 1, 0.9], GREY);
    // Paravanes on their chocks by turret 2.
    ship.rod(
      [37.5, s * 9.4, UPPER + 0.75],
      [40.9, s * 9, UPPER + 0.75],
      0.34,
      0x5a3a2c,
      { r1: 0.14 }
    );
    ship.box([38.1, s * 9.3, UPPER + 0.8], [0.7, 1.8, 0.1], 0x5a3a2c, {
      lod: 1,
    });
    // Hatches with their coamings.
    for (const [x, y] of [
      [56, 6.6],
      [70.5, 3.6],
      [41, 7.4],
    ])
      ship.box([x, s * y, UPPER + 0.28], [2.2, 1.6, 0.55], GREY, { lod: 1 });
    for (const [x, y] of [
      [-53, 7.6],
      [-66, 3.4],
      [-37, 9.8],
    ])
      ship.box([x, s * y, Main(x) + 0.28], [2.2, 1.6, 0.55], GREY, { lod: 1 });
    // The captain's gig and the admiral's barge on the quarterdeck.
    ship.boat(
      [-28.5, s * 7.6, Main(-28) + 0.6],
      12.2,
      3,
      1.4,
      BOAT_GREY,
      CANVAS
    );
    ship.box([-28, s * 7.6, Main(-28) + 2.5], [4.2, 2, 1.1], GREY);
    ship.windows(
      octagon(-28, s * 7.6, 2.1, 1, 0.05),
      Main(-28) + 2.65,
      0.6,
      0.45,
      0.25,
      GLASS,
      { lod: 1 }
    );
    // Life rafts stacked against the after superstructure and the casemates.
    for (const x of [-12, 4.4, 15])
      ship.box(
        [x, s * (casemateHalf(x) + 0.14), UPPER + 1.5],
        [2.6, 0.26, 1.4],
        RAFT,
        { lod: 1 }
      );
    // The boat boom swung in along her side, and its chocks.
    ship.rod(
      [26, s * (edge(26) + 0.25), 15.3],
      [43, s * (edge(43) + 0.25), 15.3],
      0.2,
      GREY,
      { r1: 0.13 }
    );
    ship.rod(
      [-72, s * (edge(-72) + 0.25), 12.3],
      [-60, s * (edge(-60) + 0.25), 12.3],
      0.18,
      GREY,
      { r1: 0.12, lod: 1 }
    );
    // The accommodation ladder down to the water aft.
    const lx = -33;
    const ly = s * (edge(lx) + 0.7);
    ship.box([lx - 7.4, ly, 13], [1.8, 1.4, 0.12], DECK_GREY, { lod: 1 });
    for (const dy of [-0.5, 0.5])
      ship.bar([lx - 6.5, ly + dy, 13], [lx, ly + dy, 10], 0.12, GREY, {
        lod: 1,
      });
    for (let i = 1; i < 10; i += 1)
      ship.box([lx - 6.5 + 0.65 * i, ly, 13 - 0.3 * i], [0.3, 1, 0.05], TEAK, {
        lod: 2,
      });
    // Deck lockers and vent trunks round the funnel and the bridge's foot.
    for (const [x, y, l, w, h] of [
      [-1.6, 6.6, 2.2, 1.4, 1.6],
      [6.2, 7, 2.6, 1.6, 1.3],
      [10.6, 7, 1.4, 1.4, 2.1],
      [15.6, 6.8, 2.4, 1.4, 1.5],
    ])
      ship.box([x, s * y, SUPER + h / 2], [l, w, h], GREY, { lod: 1 });
  }

  // -------------------------------------------------------------------------
  // Portholes: a row along her second deck from end to end, one between
  // the main and upper decks, and the casemates' (outboard profile).
  const lights: LightSpot[] = [];
  const port = (x: number, s: number, z: number, deck: string) => {
    const half = (q: number) =>
      z > hull.zTop(q) ? edge(q) : hull.halfBreadth(q, z);
    const d = 0.4;
    const slope = (half(x + d) - half(x - d)) / (2 * d);
    const len = Math.hypot(slope, 1);
    const n: V3 = [-slope / len, s / len, 0];
    lights.push({
      kind: "porthole",
      p: [x + n[0] * 0.03, s * half(x) + n[1] * 0.03, z],
      n,
      w: 0.42,
      h: 0.42,
      deck: deckIndex(deck),
      seed: hash01(lights.length + 1, 39),
    });
  };
  for (const s of sides) {
    for (let x = -86; x <= 82; x += 2.9)
      port(x + (Math.round(x) % 3) * 0.3, s, Main(x) - 1.15, "Second");
    for (let x = BREAK + 2; x <= 74; x += 3.3)
      if (Main(x) < UPPER - 1.9) port(x, s, UPPER - 0.95, "Main");
    for (const x of [-15, -13.4, -7.4, -5.6, 2, 3.6, 5.4, 7, 14.6, 16, 21.4]) {
      const y = casemateHalf(x);
      if (Math.abs(casemateHalf(x + 0.4) - casemateHalf(x - 0.4)) > 0.2)
        continue;
      lights.push({
        kind: "porthole",
        p: [x, s * (y + 0.03), UPPER + 1.6],
        n: [0, s, 0],
        w: 0.42,
        h: 0.42,
        deck: deckIndex("Superstructure"),
        seed: hash01(lights.length + 1, 39),
      });
    }
  }

  // -------------------------------------------------------------------------
  // Rails: the quarterdeck, the upper deck, the superstructure deck.
  const rails: RailRun[] = [];
  function run(
    x0: number,
    x1: number,
    s: number,
    y: (x: number) => number,
    z: (x: number) => number
  ) {
    const pts: V3[] = [];
    const n = Math.max(2, Math.ceil((x1 - x0) / 2.4));
    for (let i = 0; i <= n; i += 1) {
      const x = x0 + ((x1 - x0) * i) / n;
      pts.push([x, s * Math.max(0, y(x)), z(x)]);
    }
    rails.push({ points: pts, color: RAFT });
  }
  const atEdge = (x: number) => edge(x) - 0.15;
  for (const s of sides) {
    run(stern + 0.6, BREAK - 6.2, s, atEdge, Main);
    run(BREAK + 0.3, stem - 1, s, atEdge, () => upperTop);
    run(
      BREAK + 0.3,
      28.6,
      s,
      (x) => casemateHalf(x) - 0.12,
      () => SUPER
    );
  }

  // Rigging: stays from the mastheads, the aerials between the tops, and
  // the signal halyards from the yard down to the flag bridge.
  const wires: Wire[] = [];
  const foreTop: V3 = [F.x, 0, F.topZ - 1];
  const mainTop: V3 = [M.x, 0, M.topZ - 1];
  wires.push(
    { a: foreTop, b: [stem - 1.4, 0, UPPER + 4.6], kind: "rig" },
    { a: mainTop, b: [stern + 1, 0, Main(stern) + 5.6], kind: "rig" },
    { a: foreTop, b: mainTop, kind: "aerial" }
  );
  for (const s of sides) {
    wires.push({
      a: [F.x, 0, F.fightingTopZ + 1],
      b: [stem - 6, s * (edge(stem - 6) - 0.4), UPPER + 0.3],
      kind: "rig",
    });
    wires.push({
      a: [M.x, 0, M.fightingTopZ + 1],
      b: [-84, s * (edge(-84) - 0.5), Main(-84) + 0.3],
      kind: "rig",
    });
    for (const y of [4, 5.4, 6.8, 8.2, 9.6])
      wires.push({
        a: [F.x + 0.9, s * y, F.fightingTopZ - 0.3],
        b: [14, s * (5.4 + (y - 4) * 0.5), 24.7],
        kind: "rig",
      });
    wires.push({
      a: [F.x + 0.9, s * 10.2, F.fightingTopZ - 0.3],
      b: [F.x, 0, F.fightingTopZ + 6.2],
      kind: "rig",
    });
  }

  // -------------------------------------------------------------------------
  // Under water: four three-bladed screws on four shafts, the outer pair
  // forward on bossings; one rudder under the stern (ours, her photographs).
  const AP = -spec.lbp / 2;
  const propellers: Propeller[] = [
    { hub: [AP + 9, 4.2, 2.8], radius: 2.0, blades: 3, phase: 0.2 },
    { hub: [AP + 9, -4.2, 2.8], radius: 2.0, blades: 3, phase: 0.9 },
    { hub: [AP + 26, 9.6, 3.0], radius: 2.0, blades: 3, phase: 0.5 },
    { hub: [AP + 26, -9.6, 3.0], radius: 2.0, blades: 3, phase: 1.2 },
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
    bossing(s * 4.2, 2.8, AP + 9.6, 1.1, 0.5),
    bossing(s * 9.6, 3.0, AP + 26.6, 1.3, 0.5),
  ]);
  const lead = AP - 0.4;
  const chord = 4.6;
  const trail = lead - chord;
  const rudder: ShipRecipe["rudder"] = {
    outline: [
      [lead, 0.9],
      [trail + 1, 0.9],
      [trail, 2],
      [trail, 7.4],
      [lead, 7.8],
    ],
    thickness: 0.6,
    taper: { lead: 0.6, trail: 0.16 },
    centre: [lead - chord / 2, 0, 4.2],
    stock: { x: lead, z0: 0.8, z1: 9.6, r: 0.32 },
  };

  const anchors = (["port", "starboard"] as const).map((side) => {
    const s = side === "port" ? 1 : -1;
    const x = stem - 8.4;
    const z = spec.sheerZ(x) - 1.6;
    return {
      p: [x, s * hull.halfBreadth(x, z), z] as V3,
      side,
      stockless: { size: 2.9 },
    };
  });

  // ARIZONA in small letters either side of her stern (her photographs: no
  // name on her bows, no port).
  const names: NameBoard[] = (["port", "starboard"] as const).map((side) => ({
    where: "stern",
    x: stern + 6.6,
    z: Main(stern + 6.6) - 0.75,
    side,
    width: 7.2,
    height: 1.1,
    // The name's own line of the texture's stern half.
    uv: [0, 0.29, 1, 0.51],
  }));

  const jack: V3 = [stem - 1.4, 0, UPPER];
  const ensign: V3 = [stern + 1.2, 0, Main(stern + 1.2)];
  const staffs = [
    { foot: jack, top: [jack[0] + 0.3, 0, jack[2] + 5.5] as V3 },
    { foot: ensign, top: [ensign[0] - 0.4, 0, ensign[2] + 6.5] as V3 },
  ];

  const bollards: Placement[] = [];
  const vents: Placement[] = [];
  for (const s of sides) {
    for (const x of [76, 58, 30, 12, -8])
      bollards.push({ p: [x, s * (edge(x) - 0.9), UPPER], yaw: 0, scale: 1.1 });
    for (const x of [-26, -48, -66, -84])
      bollards.push({ p: [x, s * (edge(x) - 1), Main(x)], yaw: 0, scale: 1.1 });
    for (const x of [54, 42.6])
      vents.push({ p: [x, s * 8.6, UPPER], yaw: 0, scale: 0.55 });
    for (const x of [-34.5, -52.6])
      vents.push({ p: [x, s * 7, Main(x)], yaw: Math.PI, scale: 0.6 });
  }

  return {
    spec,
    hull,
    layout,
    deckIndex,
    deckZ,
    houses: [],
    domes: [],
    funnels,
    masts,
    boats: [],
    davits: [],
    lights,
    vents,
    benches: [],
    bollards,
    capstans: [],
    cranes: [],
    hatches: [],
    rails,
    wires,
    funnelGuys: funnels.map(() => []),
    propellers,
    rudder,
    bossings,
    anchors,
    names,
    paint,
    blocks,
    boxes: ship.boxes,
    solids: ship.solids,
    rounds: ship.rounds,
    prisms,
    panels: [...ship.panels, ...panels],
    ledgeDecks: ["Main", "Second", "Third", "First platform"],
    sheerLineZ: () => 1000,
    staffs,
    paintedBoxes: true,
  };
}

const lerp = (a: V3, b: V3, k: number): V3 => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];

/** A searchlight on its yoke, its middle at `p`, looking along `d`. */
function searchlight(
  list: ShapeList,
  p: V3,
  d: V3,
  r: number,
  color: number
): void {
  const len = Math.hypot(d[0], d[1], d[2]);
  const on = (k: number): V3 => [
    p[0] + (d[0] / len) * k,
    p[1] + (d[1] / len) * k,
    p[2] + (d[2] / len) * k,
  ];
  list.rod([p[0], p[1], p[2] - r * 1.9], p, r * 0.3, color, { seg: 6 });
  list.rod(on(-r), on(r * 0.8), r * 0.92, color, { r1: r, seg: 12 });
  list.rod(on(r * 0.8), on(r * 0.86), r * 0.86, 0xb9c6cc, { seg: 12 });
}

/** The range clock: a white dial facing forward (1) or aft (−1). */
function rangeClock(list: ShapeList, x: number, z: number, dir: 1 | -1): void {
  list.rod([x, 0, z], [x + dir * 0.25, 0, z], 1.05, 0x3a3f45, { seg: 20 });
  list.rod([x + dir * 0.2, 0, z], [x + dir * 0.3, 0, z], 0.94, 0xe6e4da, {
    seg: 20,
  });
  const face = x + dir * 0.32;
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    list.box(
      [face, Math.sin(a) * 0.76, z + Math.cos(a) * 0.76],
      [0.03, 0.1, 0.1],
      0x22262a,
      { lod: 2 }
    );
  }
  list.bar([face, 0, z], [face, 0.05, z + 0.66], 0.09, 0x22262a, { lod: 1 });
  list.bar([face, 0, z], [face, -0.42, z + 0.16], 0.11, 0x22262a, { lod: 1 });
}

/** A signal yard `half` m out either side at (x, z), with its lifts. */
function yard(list: ShapeList, x: number, z: number, half: number): void {
  for (const s of [1, -1]) {
    list.rod([x, 0, z], [x, s * half, z + 0.12], 0.17, 0x8c9298, {
      r1: 0.08,
      seg: 6,
    });
    list.bar(
      [x, s * half * 0.72, z],
      [x - 0.8, s * 2.6, z + 1.4],
      0.06,
      0x3a3f45,
      {
        lod: 1,
      }
    );
  }
}
