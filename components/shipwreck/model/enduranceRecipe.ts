import {
  ENDURANCE_BOATS,
  ENDURANCE_COLOURS,
  ENDURANCE_MASTS_X,
} from "@/lib/shipwreck/ships/endurance";
import { liveryOfSpec, type ShipSpec } from "@/lib/shipwreck/ships/types";
import { createHullSurface, type HullSurface } from "./hullSurface";
import { NAME_STERN_UV } from "./nameLayout";
import {
  hash01,
  normalize,
  type Block,
  type BoatRecipe,
  type BoxPart,
  type DavitRecipe,
  type FunnelRecipe,
  type Hatch,
  type House,
  type LightSpot,
  type MastRecipe,
  type NameBoard,
  type Placement,
  type RailRun,
  type RigBox,
  type RigPart,
  type RigSpar,
  type ShipLayout,
  type ShipPaint,
  type ShipRecipe,
  type V3,
  type Wire,
} from "./titanicRecipe";

/**
 * The Endurance's details (spec R12): a three-masted barquentine of wood,
 * beset in the Weddell Sea in 1915. A black hull with a white line at her
 * rail, her raked stem with its carved trailboards and the bowsprit and
 * jib-boom over it, her round counter with "ENDURANCE" in gold and the
 * polestar under it; the foremast square-rigged with four yards, the main
 * and mizzen fore-and-aft with gaffs (and the mizzen's boom), every sail
 * furled (she is beset); the crow's-nest barrel high on the mainmast;
 * one small funnel abaft the mainmast on the engine casing; the forward
 * house (the galley), the after house (the cabins, its roof her short
 * bridge deck) and the wheel-house right aft over her wheel; her three
 * boats hung outboard on davits; one screw in its aperture and the
 * rudder behind it.
 *
 * Sources (the model README, "The Endurance"): Framnæs's plans of the
 * Polaris, 1911 (in Tuhkuri, _Polar Record_ 2025 [PR], figures 1 and 3);
 * Frank Hurley's photographs, 1915 (Wikimedia Commons); the 2022 wreck
 * [RMG]. Sized from her ship data (`lib/shipwreck/ships/endurance.ts`):
 * her hull, decks, masts' places, houses, funnel and boats are its; her
 * spars' heights and lengths are ours, from the photographs.
 *
 * Her masts, yards, bowsprit, wheel and rudder are rig parts
 * (`ShipRecipe.rig`), each its own group (`TitanicHandles.rig`), so her
 * scene can bring them down (README, "The Endurance").
 *
 * Ship frame: metres, x forward, y to port, z up from the keel at
 * midships.
 */

const TO_RAD = Math.PI / 180;
const FT = 0.3048;

/** Her paints (R12): her data's colours, ours where none is given. */
const C = ENDURANCE_COLOURS;
/** Her bottom: greenheart sheathing, dark (ours). */
const GREENHEART = 0x2e2924;
/** The houses' canvas-covered roofs (ours). */
const ROOF = 0x8c8270;
/** Furled canvas, weathered (ours). */
const CANVAS = 0xd8cfb9;
/** Varnished dark wood: the wheel, the crow's nest, the trailboards' scrolls. */
const DARK_WOOD = 0x5a3c24;
const BRASS = 0xb38f4f;
const IRON = 0x2a2a2c;
const TARP = 0x4f5249;

/** Her two real paints (R12), by livery id. */
export const ENDURANCE_PAINTS = {
  "endurance-1915": {
    topsides: C.black,
    sheerLine: C.white,
    walls: C.buff,
  },
  "polaris-1912": {
    topsides: C.white,
    sheerLine: C.gilt,
    walls: C.white,
  },
} as const;
type EnduranceLivery = keyof typeof ENDURANCE_PAINTS;

/** Her rig parts' ids (`TitanicHandles.rig`). */
export const ENDURANCE_RIG = {
  /** The lower foremast, its top, the lower topsail yard and the shrouds. */
  foreLower: "fore-lower",
  /** The fore yard (the course's), on its own: it hung vertical [S]. */
  foreYard: "fore-yard",
  /** The fore topmast and topgallant mast with their two yards [S]. */
  foreTop: "fore-top",
  /** The mainmast from its break 10 ft over the deck [S], the crow's nest. */
  mainUpper: "main-upper",
  /** The mainmast's stump (fixed). */
  mainStump: "main-stump",
  mizzen: "mizzen",
  /** The bowsprit and jib-boom, snapped on 27–28 October [S]. */
  bowsprit: "bowsprit",
  /** The ship's wheel (it stands upright on her wreck [RMG]). */
  wheel: "wheel",
  /** The rudder, split and torn away on 27 October [S]. */
  rudder: "rudder",
} as const;

/**
 * Her masts' heights over the keel (ours, from Hurley's broadside of her
 * in the ice: the main and mizzen trucks level, the fore's a little
 * lower; her main truck 33.5 m over her 3.5 m waterline).
 */
export const ENDURANCE_SPARS = {
  fore: {
    /** The lower mast's cap; the top's platform under it. */
    cap: 17.2,
    top: 16.3,
    /** The topmast's head (the crosstrees) and the topgallant's truck. */
    crosstrees: 25.4,
    truck: 34.0,
  },
  main: { cap: 21.0, crosstrees: 20.5, truck: 37.0 },
  mizzen: { cap: 19.6, crosstrees: 19.1, truck: 36.0 },
  /** The mainmast snapped "about 10 ft. above the main deck" [S]. */
  mainBreakAboveDeck: 10 * FT,
  /** The crow's-nest barrel on the main topmast: its foot and height. */
  crowsNest: { z: 28.6, h: 1.4, r: 0.5 },
} as const;

/**
 * The foremast's four yards (ours, from the photographs): height over the
 * keel and length, the fore yard longest at the bottom.
 */
export const ENDURANCE_YARDS = {
  fore: { z: 13.4, length: 15.0 },
  lowerTopsail: { z: 17.45, length: 13.6 },
  upperTopsail: { z: 21.6, length: 11.6 },
  topgallant: { z: 27.6, length: 8.8 },
} as const;

/** Her wheel (ours): its hub's place right aft, and its radius. */
export const ENDURANCE_WHEEL = { x: -20.3, aboveDeck: 1.15, r: 0.62 };

/** Her boats (her data's three [WP], [S]): length, beam, depth, kind. */
export const ENDURANCE_BOAT_SIZES = [
  // The James Caird: a whaler, 22½ ft [WP]; 6 ft beam (ours).
  { length: 22.5 * FT, beam: 6 * FT, depth: 2.8 * FT, kind: "lifeboat" },
  // The Dudley Docker and the Stancomb Wills: cutters, 21 ft [WP].
  { length: 21 * FT, beam: 5.8 * FT, depth: 2.6 * FT, kind: "cutter" },
  { length: 21 * FT, beam: 5.8 * FT, depth: 2.6 * FT, kind: "cutter" },
] as const;

/**
 * Her hull as drawn (her cracks lie on it too: `enduranceCracks.ts`). Her
 * counter drawn round in plan, as the photographs and the wreck show it,
 * over the offsets' finer run above her knuckle (the sim keeps its
 * offsets: README, "The Endurance"); her screw in an aperture.
 */
export function enduranceHullSurface(spec: ShipSpec): HullSurface {
  return createHullSurface(
    spec,
    { fromX: -14, exponent: 2.6, zFrom: 3.9, zTo: 5.0 },
    undefined,
    { fromX: -1000, toX: -spec.lbp / 2 + 1.9, zTop: 3.0 }
  );
}

export function enduranceRecipe(
  spec: ShipSpec,
  livery: string = "endurance-1915"
): ShipRecipe {
  const look =
    ENDURANCE_PAINTS[livery as EnduranceLivery] ??
    ENDURANCE_PAINTS["endurance-1915"];
  const AP = -spec.lbp / 2;
  const hull = enduranceHullSurface(spec);
  const deckByName = new Map(spec.decks.map((d, i) => [d.name, i]));
  const deckIndex = (name: string): number => {
    const i = deckByName.get(name);
    if (i === undefined) throw new Error(`no deck ${name}`);
    return i;
  };
  const deckZ = (name: string, x: number): number =>
    spec.decks[deckIndex(name)].z + (spec.sheerZ(x) - spec.depth);
  const Sh = (x: number) => deckZ("Main", x);
  const edge = (x: number) => hull.topHalfBreadth(x);
  const stern = hull.xMin;
  const stem = hull.xMax;
  const sides = [1, -1] as const;
  const dMain = deckIndex("Main");

  const [aftBox, casingBox, fwdBox] = spec.superstructure;
  const [FORE_X, MAIN_X, MIZZEN_X] = ENDURANCE_MASTS_X;
  const funnel0 = spec.funnels[0];

  const funnelPaint =
    liveryOfSpec(spec, livery)?.funnelPaint ?? spec.funnelPaint;
  const paint: ShipPaint = {
    funnel: funnelPaint?.funnel ?? C.paleBuff,
    funnelTop: funnelPaint?.top ?? C.black,
    sheerLine: look.sheerLine,
    name: "ENDURANCE",
    mast: C.buff,
    ventLining: 0x2a1a14,
    // No port under her name on the counter [RMG] (an empty line).
    port: "",
    // "ENDURANCE" in gold across her stern [WP]; on her bows, dark letters
    // on her cream trailboards (ours, from the scrollwork in the
    // photographs).
    letters: { bow: 0x2a2622, stern: C.gilt, font: "serif", panel: 0xe6dcc2 },
    hull: {
      topsides: look.topsides,
      bottom: GREENHEART,
      // Planked, not plated: the seams only faint.
      relief: 0.3,
    },
    boat: { hull: 0xe9e5da, bottom: 0x7a6a55 },
    fittings: 0xe2ddd0,
    vent: 0xe2ddd0,
  };

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: stem,
    poopTo: stern,
    bridgeDeckFrom: aftBox.fromX,
    bridgeDeckTo: aftBox.toX,
    boatDeckFrom: 0,
    boatDeckTo: 0,
    promenadeEnclosedFrom: stem,
    aHouseInset: 0,
    // Her bottom's sheathing to her waterline, no boot-top.
    loadWaterline: spec.draught,
    bootTop: 0,
  };

  // -------------------------------------------------------------------------
  // Her deck, her bulwarks (white-capped), and her three houses from her
  // data: the after house (its roof her bridge deck [PR]), the engine
  // casing round the funnel, the forward house (the galley).
  /** The after house, a little shorter than her data's box where her
   *  counter narrows (README: departures). */
  const AH0 = Math.max(aftBox.fromX, -18.2);
  const AH1 = aftBox.toX;
  const AHW = Math.min(aftBox.halfBreadthM ?? 2.6, 2.2);
  const houseH = (box: ShipSpec["superstructure"][number]) =>
    Math.max(0.5, box.topZ - Sh((box.fromX + box.toX) / 2));
  const blocks: Block[] = [
    {
      id: "main-deck",
      x0: stern,
      x1: stem - 0.02,
      deck: "Main",
      h: 0.02,
      wall: "white",
      wallColor: look.topsides,
      roof: "pine",
      ends: false,
    },
    {
      id: "bulwark",
      x0: stern,
      x1: stem - 0.02,
      deck: "Main",
      h: 1.0,
      strip: 0.18,
      wall: "white",
      wallColor: look.topsides,
      roof: "paint",
      roofColor: C.white,
      ends: false,
    },
    {
      id: "after-house",
      x0: AH0,
      x1: AH1,
      deck: "Main",
      h: houseH(aftBox),
      halfWidth: AHW,
      wall: "white",
      wallColor: look.walls,
      roof: "pine",
    },
    {
      id: "engine-casing",
      x0: casingBox.fromX,
      x1: casingBox.toX,
      deck: "Main",
      h: houseH(casingBox),
      halfWidth: casingBox.halfBreadthM ?? 1.6,
      wall: "white",
      wallColor: look.walls,
      roof: "paint",
      roofColor: ROOF,
    },
    {
      id: "forward-house",
      x0: fwdBox.fromX,
      x1: fwdBox.toX,
      deck: "Main",
      h: houseH(fwdBox),
      halfWidth: fwdBox.halfBreadthM ?? 2.2,
      wall: "white",
      wallColor: look.walls,
      roof: "paint",
      roofColor: ROOF,
      camber: 0.12,
    },
  ];
  const bridgeZ = (x: number) => Sh(x) + houseH(aftBox);

  // The wheel-house right aft over her wheel (wood: "the wheel-house
  // practically complete" went to Ocean Camp [S]; `setWoodGone` hides it
  // and the wheel stands in the open, as on her wreck [RMG]); skylights.
  const WH0 = ENDURANCE_WHEEL.x - 0.75;
  const WH1 = AH0 - 0.25;
  const house = (
    id: string,
    x0: number,
    x1: number,
    hw: number,
    h: number,
    base: (x: number) => number,
    roof: House["roof"] = "flat",
    extra: Partial<House> = {}
  ): House => ({
    id,
    x0,
    x1,
    y0: -hw,
    y1: hw,
    z0: base(x0),
    z1: base(x1),
    h,
    roof,
    ...extra,
  });
  const houses: House[] = [
    house("wheel-house", WH0, WH1, 1.0, 2.1, Sh, "flat", {
      wallColor: look.walls,
      wood: true,
    }),
    house("wardroom-skylight", -16.4, -14.6, 0.75, 0.55, bridgeZ, "skylight"),
    house(
      "engine-skylight",
      casingBox.fromX + 0.5,
      casingBox.fromX + 2.3,
      0.8,
      0.5,
      (x) => Sh(x) + houseH(casingBox),
      "skylight"
    ),
    house(
      "galley-skylight",
      fwdBox.fromX + 2.6,
      fwdBox.fromX + 3.8,
      0.6,
      0.45,
      (x) => Sh(x) + houseH(fwdBox) + 0.1,
      "skylight"
    ),
  ];

  // -------------------------------------------------------------------------
  // Her funnel (her data's): small, round, upright, pale buff with a black
  // top (R12), a steam pipe up its forward face.
  const funnels: FunnelRecipe[] = spec.funnels.map((f, index) => ({
    index,
    x: f.x,
    baseZ: f.baseZ,
    topZ: f.topZ,
    dummy: f.dummy,
    semiA: 0.62,
    semiB: 0.62,
    rake: 1.5 * TO_RAD,
    blackTop: 1.1,
    bands: [],
    pipes: [{ y: 0, r: 0.08 }],
    hasWhistle: true,
  }));
  const funnelGuys: Wire[][] = funnels.map((f) => {
    const z = f.baseZ + (f.topZ - f.baseZ) * 0.72;
    return sides.flatMap((s) =>
      [2.2, -2.4].map((dx): Wire => ({
        a: [f.x, s * f.semiB, z],
        b: [f.x + dx, s * (edge(f.x + dx) - 0.2), Sh(f.x + dx) + 1.0],
        kind: "rig",
      }))
    );
  });

  // -------------------------------------------------------------------------
  // The rig (ours, from the photographs; the masts' places her data's).
  const S = ENDURANCE_SPARS;
  const Y = ENDURANCE_YARDS;
  const spar = (
    a: V3,
    b: V3,
    r0: number,
    r1 = r0,
    p: RigSpar["paint"] = "mast",
    extra: Partial<RigSpar> = {}
  ): RigSpar => ({ a, b, r0, r1, paint: p, ...extra });
  const wire = (a: V3, b: V3): Wire => ({ a, b, kind: "rig" });
  /** A chain plate's eye at her rail, `x`, side `s`. */
  const chain = (x: number, s: 1 | -1): V3 => [
    x,
    s * (edge(x) + 0.12),
    Sh(x) + 0.95,
  ];
  /** A yard across the mast at (x, z): tapered to its arms, the sail
   *  furled along its top. */
  function yard(x: number, z: number, length: number, r: number): RigSpar[] {
    const half = length / 2;
    return [
      spar([x, 0, z], [x, half, z], r, r * 0.45),
      spar([x, 0, z], [x, -half, z], r, r * 0.45),
      spar(
        [x, half * 0.82, z + r * 0.9],
        [x, -half * 0.82, z + r * 0.9],
        r * 1.25,
        r * 1.25,
        CANVAS
      ),
    ];
  }
  /** Lifts from a yard's arms up to the mast at `zMast`. */
  const lifts = (x: number, z: number, length: number, zMast: number) =>
    sides.map((s) => wire([x, (s * length) / 2 - s * 0.2, z], [x, 0, zMast]));
  /**
   * Shrouds from the mast at `zTop` (each `dy` out from it) down to `feet`,
   * on both sides, with ratlines every 0.45 m across them.
   */
  function shrouds(
    xTop: number,
    zTop: number,
    feetX: number[],
    footOf: (x: number, s: 1 | -1) => V3,
    topHalf = 0.3,
    ratlines = true
  ): Wire[] {
    const out: Wire[] = [];
    for (const s of sides) {
      const lines = feetX.map((fx): [V3, V3] => [
        [xTop, s * topHalf, zTop],
        footOf(fx, s),
      ]);
      for (const [a, b] of lines) out.push(wire(a, b));
      if (!ratlines) continue;
      const zLow = Math.max(...lines.map(([, b]) => b[2])) + 0.5;
      const at = ([a, b]: [V3, V3], z: number): V3 => {
        const t = (z - b[2]) / (a[2] - b[2]);
        return [b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t, z];
      };
      for (let z = zLow; z < zTop - 1.0; z += 0.45)
        for (let i = 0; i < lines.length - 1; i += 1)
          out.push(wire(at(lines[i], z), at(lines[i + 1], z)));
    }
    return out;
  }

  // The bowsprit and jib-boom (ours: 22° steeve, 13 m out past the stem).
  const steeve = 22 * TO_RAD;
  const bsHeel: V3 = [stem - 2.6, 0, Sh(stem) + 0.25];
  const along = (from: V3, len: number, ang = steeve, up = 0): V3 => [
    from[0] + len * Math.cos(ang),
    0,
    from[2] + len * Math.sin(ang) + up,
  ];
  const bsEnd = along(bsHeel, 9.6);
  const jbHeel = along(bsHeel, 5.2, steeve, 0.42);
  const jbEnd = along(bsEnd, 7.6, 20 * TO_RAD, 0.42);
  const jbMid = along(bsEnd, 3.6, 20 * TO_RAD, 0.42);
  const striker: V3 = [bsEnd[0] - 0.4, 0, bsEnd[2] - 1.9];
  /** Her stem at height z (her data's rake [the hull]): a bobstay's foot. */
  const stemAt = (z: number): V3 => {
    let lo = stem - 6;
    let hi = stem + 0.5;
    for (let i = 0; i < 30; i += 1) {
      const m = (lo + hi) / 2;
      if (hull.halfBreadth(m, z) > 0.02) lo = m;
      else hi = m;
    }
    return [lo, 0, z];
  };

  // Fore: the lower mast with its top; the topmast and topgallant mast
  // stepped forward of it in the doublings (ours: 0.4 and 0.25 m).
  const F = S.fore;
  const foreDeck = Sh(FORE_X);
  const foreTopX = FORE_X + 0.4;
  const foreTgX = foreTopX + 0.25;
  const foreYardX = FORE_X + 0.42;
  // Main and mizzen: a pole lower mast and a topmast forward of its head.
  const mainDeck = Sh(MAIN_X);
  const mainBreakZ = mainDeck + S.mainBreakAboveDeck;
  const mainTopX = MAIN_X + 0.35;
  const mizDeck = Sh(MIZZEN_X);
  const mizTopX = MIZZEN_X + 0.32;

  const gaff = (
    x: number,
    zJaws: number,
    length: number,
    peakDeg: number
  ): [V3, V3] => {
    const a: V3 = [x - 0.32, 0, zJaws];
    return [
      a,
      [
        a[0] - length * Math.cos(peakDeg * TO_RAD),
        0,
        a[2] + length * Math.sin(peakDeg * TO_RAD),
      ],
    ];
  };
  const [mainGaffA, mainGaffB] = gaff(MAIN_X, 17.6, 8.0, 32);
  const [mizGaffA, mizGaffB] = gaff(MIZZEN_X, 16.6, 7.0, 30);
  const mizBoomA: V3 = [MIZZEN_X - 0.32, 0, mizDeck + 3.0];
  const mizBoomB: V3 = [stern + 0.6, 0, mizDeck + 3.35];
  /** A top or crosstrees: a flat frame across the mast. */
  const platform = (x: number, z: number, w: number, d = 1.0): RigBox => ({
    c: [x - 0.15, 0, z],
    size: [d, w, 0.12],
    paint: "mast",
  });
  /** The doublings' cap over a lower masthead. */
  const cap = (x: number, z: number, to: number): RigBox => ({
    c: [(x + to) / 2, 0, z],
    size: [to - x + 0.6, 0.5, 0.26],
    paint: IRON,
  });

  const foreShroudFeet = [FORE_X + 0.3, FORE_X - 0.6, FORE_X - 1.5];
  const mainShroudFeet = [MAIN_X + 0.3, MAIN_X - 0.6, MAIN_X - 1.5];
  const mizShroudFeet = [MIZZEN_X + 0.3, MIZZEN_X - 0.6, MIZZEN_X - 1.5];
  /** The top's rim, a topmast shroud's foot. */
  const rimOf =
    (x: number, z: number, half: number) =>
    (fx: number, s: 1 | -1): V3 => [fx, s * half, z];

  const rig: RigPart[] = [
    {
      id: ENDURANCE_RIG.foreLower,
      pivot: [FORE_X, 0, foreDeck],
      spars: [
        spar([FORE_X, 0, foreDeck - 0.2], [FORE_X, 0, F.cap], 0.3, 0.25),
        ...yard(foreYardX, Y.lowerTopsail.z, Y.lowerTopsail.length, 0.15),
        // The top's rim and the futtock shrouds' band (small).
        spar(
          [FORE_X, 0, F.top - 1.2],
          [FORE_X, 0, F.top - 1.05],
          0.34,
          0.34,
          IRON,
          { lod: 1 }
        ),
      ],
      boxes: [
        platform(FORE_X, F.top, 2.6, 1.9),
        cap(FORE_X, F.cap, foreTopX),
        // The mast coat at the deck.
        {
          c: [FORE_X, 0, foreDeck + 0.15],
          size: [0.9, 0.9, 0.3],
          paint: C.white,
        },
      ],
      wires: [
        ...shrouds(FORE_X, F.top - 0.1, foreShroudFeet, chain),
        // The forestay to the bowsprit by the stem, the lower topsail
        // yard's lifts.
        wire([FORE_X + 0.25, 0, F.top + 0.2], along(bsHeel, 3.4, steeve, 0.3)),
        wire([FORE_X + 0.25, 0, F.top + 0.1], along(bsHeel, 3.6, steeve, 0.3)),
        ...lifts(foreYardX, Y.lowerTopsail.z, Y.lowerTopsail.length, F.cap),
      ],
    },
    {
      id: ENDURANCE_RIG.foreYard,
      pivot: [foreYardX, 0, Y.fore.z],
      spars: yard(foreYardX, Y.fore.z, Y.fore.length, 0.18),
      // Its lifts to the lower masthead and the slings.
      wires: [
        ...lifts(foreYardX, Y.fore.z, Y.fore.length, F.top - 0.3),
        wire([foreYardX, 0, Y.fore.z + 0.2], [FORE_X, 0, F.top - 0.4]),
      ],
    },
    {
      id: ENDURANCE_RIG.foreTop,
      pivot: [foreTopX, 0, F.cap],
      spars: [
        spar(
          [foreTopX, 0, F.top - 0.2],
          [foreTopX, 0, F.crosstrees + 0.6],
          0.19,
          0.14
        ),
        spar(
          [foreTgX, 0, F.crosstrees - 1.0],
          [foreTgX, 0, F.truck],
          0.11,
          0.055
        ),
        // The truck.
        spar([foreTgX, 0, F.truck], [foreTgX, 0, F.truck + 0.12], 0.12, 0.12),
        ...yard(foreTopX + 0.3, Y.upperTopsail.z, Y.upperTopsail.length, 0.13),
        ...yard(foreTgX + 0.25, Y.topgallant.z, Y.topgallant.length, 0.1),
      ],
      boxes: [
        platform(foreTopX, F.crosstrees, 2.3, 0.8),
        cap(foreTopX, F.crosstrees + 0.55, foreTgX),
      ],
      wires: [
        // Topmast shrouds to the top's rim, topgallant shrouds to the
        // crosstrees' ends.
        ...shrouds(
          foreTopX,
          F.crosstrees - 0.2,
          [FORE_X + 0.2, FORE_X - 0.3, FORE_X - 0.8],
          rimOf(FORE_X, F.top + 0.06, 1.25),
          0.2
        ),
        ...shrouds(
          foreTgX,
          31.6,
          [foreTopX - 0.1, foreTopX - 0.4],
          rimOf(foreTopX, F.crosstrees + 0.06, 1.12),
          0.1,
          false
        ),
        // Backstays to her rail abaft the lower shrouds.
        ...sides.flatMap((s) => [
          wire([foreTopX, s * 0.2, F.crosstrees - 0.1], chain(FORE_X - 2.4, s)),
          wire([foreTgX, s * 0.1, 31.8], chain(FORE_X - 3.1, s)),
        ]),
        // Stays forward: the fore topmast stay to the bowsprit's end, the
        // jib stay to the jib-boom, the flying jib stay to its end.
        wire([foreTopX + 0.15, 0, F.crosstrees - 0.1], bsEnd),
        wire([foreTopX + 0.15, 0, F.crosstrees + 0.3], jbMid),
        wire([foreTgX + 0.1, 0, 31.8], jbEnd),
        ...lifts(
          foreTopX + 0.3,
          Y.upperTopsail.z,
          Y.upperTopsail.length,
          F.crosstrees + 0.4
        ),
        ...lifts(foreTgX + 0.25, Y.topgallant.z, Y.topgallant.length, 32.6),
      ],
    },
    {
      id: ENDURANCE_RIG.mainStump,
      pivot: [MAIN_X, 0, mainDeck],
      fixed: true,
      spars: [
        spar([MAIN_X, 0, mainDeck - 0.2], [MAIN_X, 0, mainBreakZ], 0.32, 0.31),
      ],
      boxes: [
        {
          c: [MAIN_X, 0, mainDeck + 0.15],
          size: [0.95, 0.95, 0.3],
          paint: C.white,
        },
      ],
    },
    {
      id: ENDURANCE_RIG.mainUpper,
      pivot: [MAIN_X, 0, mainBreakZ],
      spars: [
        spar([MAIN_X, 0, mainBreakZ], [MAIN_X, 0, S.main.cap], 0.31, 0.25),
        spar(
          [mainTopX, 0, S.main.crosstrees - 0.9],
          [mainTopX, 0, S.main.truck],
          0.19,
          0.065
        ),
        spar(
          [mainTopX, 0, S.main.truck],
          [mainTopX, 0, S.main.truck + 0.12],
          0.12,
          0.12
        ),
        // The crow's-nest barrel [S] on the topmast's after side.
        spar(
          [mainTopX - 0.1, 0, S.crowsNest.z],
          [mainTopX - 0.1, 0, S.crowsNest.z + S.crowsNest.h],
          S.crowsNest.r,
          S.crowsNest.r * 1.08,
          DARK_WOOD
        ),
        // The gaff, its trysail brailed up to it and to the mast.
        spar(mainGaffA, mainGaffB, 0.14, 0.08),
        spar(
          [mainGaffA[0] - 0.4, 0, mainGaffA[2] - 0.25],
          [mainGaffB[0] + 1.0, 0, mainGaffB[2] - 0.75],
          0.2,
          0.12,
          CANVAS
        ),
        spar(
          [MAIN_X - 0.42, 0, mainBreakZ + 0.6],
          [MAIN_X - 0.42, 0, mainGaffA[2] - 0.3],
          0.17,
          0.22,
          CANVAS
        ),
      ],
      boxes: [
        platform(MAIN_X, S.main.crosstrees, 2.2),
        cap(MAIN_X, S.main.cap, mainTopX),
      ],
      wires: [
        ...shrouds(MAIN_X, S.main.crosstrees - 0.2, mainShroudFeet, chain),
        ...shrouds(
          mainTopX,
          S.crowsNest.z - 0.3,
          [MAIN_X - 0.1, MAIN_X - 0.5],
          rimOf(MAIN_X, S.main.crosstrees + 0.06, 1.05),
          0.15,
          false
        ),
        // The mainstay down to the foremast under its top, the main
        // topmast stay to the fore crosstrees.
        wire(
          [MAIN_X + 0.25, 0, S.main.crosstrees - 0.1],
          [FORE_X - 0.3, 0, F.top - 0.9]
        ),
        wire(
          [mainTopX + 0.1, 0, S.main.truck - 0.8],
          [foreTopX - 0.2, 0, F.crosstrees - 0.2]
        ),
        // Backstays to her rail just abaft the shrouds (her boats hang
        // further aft).
        ...sides.flatMap((s) => [
          wire([mainTopX, s * 0.1, S.main.truck - 0.9], chain(MAIN_X - 2.0, s)),
          wire(
            [mainTopX, s * 0.15, S.crowsNest.z - 0.4],
            chain(MAIN_X - 2.4, s)
          ),
        ]),
        // The gaff's peak halyard and vang.
        wire(mainGaffB, [mainTopX, 0, S.main.crosstrees + 1.2]),
        wire(mainGaffB, [mainGaffB[0] + 0.5, 0, Sh(mainGaffB[0]) + 2.2]),
      ],
    },
    {
      id: ENDURANCE_RIG.mizzen,
      pivot: [MIZZEN_X, 0, mizDeck],
      spars: [
        spar(
          [MIZZEN_X, 0, mizDeck - 0.2],
          [MIZZEN_X, 0, S.mizzen.cap],
          0.28,
          0.23
        ),
        spar(
          [mizTopX, 0, S.mizzen.crosstrees - 0.9],
          [mizTopX, 0, S.mizzen.truck],
          0.17,
          0.06
        ),
        spar(
          [mizTopX, 0, S.mizzen.truck],
          [mizTopX, 0, S.mizzen.truck + 0.12],
          0.11,
          0.11
        ),
        // The gaff and the boom, its sail furled along the boom.
        spar(mizGaffA, mizGaffB, 0.13, 0.08),
        spar(mizBoomA, mizBoomB, 0.17, 0.12),
        spar(
          [mizBoomA[0] - 0.8, 0, mizBoomA[2] + 0.28],
          [mizBoomB[0] + 1.0, 0, mizBoomB[2] + 0.26],
          0.27,
          0.18,
          CANVAS
        ),
      ],
      boxes: [
        platform(MIZZEN_X, S.mizzen.crosstrees, 2.0),
        cap(MIZZEN_X, S.mizzen.cap, mizTopX),
        {
          c: [MIZZEN_X, 0, mizDeck + 0.15],
          size: [0.85, 0.85, 0.3],
          paint: C.white,
        },
      ],
      wires: [
        ...shrouds(MIZZEN_X, S.mizzen.crosstrees - 0.2, mizShroudFeet, chain),
        ...shrouds(
          mizTopX,
          S.mizzen.truck - 1.0,
          [MIZZEN_X - 0.1, MIZZEN_X - 0.5],
          rimOf(MIZZEN_X, S.mizzen.crosstrees + 0.06, 0.95),
          0.12,
          false
        ),
        // The mizzen stay to the mainmast, the topmast stay to its
        // topmast; backstays aft; the topping lift and the sheet.
        wire(
          [MIZZEN_X + 0.25, 0, S.mizzen.crosstrees - 0.1],
          [MAIN_X - 0.3, 0, 17.0]
        ),
        wire(
          [mizTopX + 0.1, 0, S.mizzen.truck - 0.8],
          [mainTopX - 0.2, 0, S.main.truck - 2.0]
        ),
        ...sides.map((s) =>
          wire(
            [mizTopX, s * 0.1, S.mizzen.truck - 0.9],
            chain(MIZZEN_X - 4.8, s)
          )
        ),
        wire([mizTopX, 0, S.mizzen.truck - 1.5], mizBoomB),
        wire(mizBoomB, [mizBoomB[0] + 0.3, 0, Sh(mizBoomB[0]) + 1.0]),
        wire(mizGaffB, [mizTopX, 0, S.mizzen.crosstrees + 1.4]),
      ],
    },
    {
      id: ENDURANCE_RIG.bowsprit,
      pivot: bsHeel,
      spars: [
        spar(bsHeel, bsEnd, 0.3, 0.21),
        spar(jbHeel, jbEnd, 0.15, 0.075),
        // The dolphin striker under the bowsprit's cap.
        spar([bsEnd[0] - 0.35, 0, bsEnd[2] - 0.25], striker, 0.07, 0.05),
        // The jibs furled along the jib-boom.
        spar(
          along(jbHeel, 3.0, steeve, 0.2),
          [jbEnd[0] - 1.0, 0, jbEnd[2] - 0.15],
          0.16,
          0.1,
          CANVAS
        ),
      ],
      boxes: [
        {
          c: along(bsHeel, 9.4),
          size: [0.34, 0.46, 0.68],
          paint: IRON,
          pitch: -steeve,
        },
      ],
      wires: [
        // Bobstays to her stem near the waterline; the martingale stays;
        // the jib-boom's guys to her bows.
        wire(bsEnd, stemAt(4.2)),
        wire(along(bsHeel, 6.0), stemAt(5.0)),
        wire(jbEnd, striker),
        wire(jbMid, striker),
        ...sides.flatMap((s) => [
          wire(striker, [
            stem - 2.4,
            s * (edge(stem - 2.4) + 0.1),
            Sh(stem - 2.4) + 0.4,
          ]),
          wire(jbEnd, [
            stem - 1.6,
            s * (edge(stem - 1.6) + 0.1),
            Sh(stem - 1.6) + 0.9,
          ]),
          wire(bsEnd, [
            stem - 1.2,
            s * (edge(stem - 1.2) + 0.1),
            Sh(stem - 1.2) + 0.6,
          ]),
        ]),
      ],
    },
  ];

  // Her wheel right aft (ours: its place from the wreck, by her stern
  // rail [RMG]): rim, spokes with their handles, the hub on its axle into
  // the wheel box. Upright, facing forward.
  const W = ENDURANCE_WHEEL;
  const wheelZ = Sh(W.x) + W.aboveDeck;
  const wheelSpars: RigSpar[] = [];
  const onWheel = (rr: number, a: number): V3 => [
    W.x,
    rr * Math.cos(a),
    wheelZ + rr * Math.sin(a),
  ];
  for (let k = 0; k < 16; k += 1) {
    const a0 = (k / 16) * Math.PI * 2;
    const a1 = ((k + 1) / 16) * Math.PI * 2;
    wheelSpars.push(
      spar(onWheel(W.r, a0), onWheel(W.r, a1), 0.045, 0.045, DARK_WOOD, {
        thin: true,
      })
    );
  }
  for (let k = 0; k < 8; k += 1) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    wheelSpars.push(
      spar(onWheel(0.1, a), onWheel(W.r + 0.2, a), 0.03, 0.025, DARK_WOOD, {
        thin: true,
      })
    );
  }
  wheelSpars.push(
    spar([W.x - 0.1, 0, wheelZ], [W.x + 0.12, 0, wheelZ], 0.12, 0.12, BRASS),
    spar([W.x + 0.12, 0, wheelZ], [W.x + 0.5, 0, wheelZ], 0.05, 0.05, IRON)
  );
  rig.push({
    id: ENDURANCE_RIG.wheel,
    pivot: [W.x, 0, wheelZ],
    spars: wheelSpars,
    boxes: [
      {
        c: [W.x + 0.62, 0, (Sh(W.x) + wheelZ) / 2 + 0.05],
        size: [0.36, 0.6, wheelZ - Sh(W.x) + 0.3],
        paint: DARK_WOOD,
      },
    ],
  });

  // The rudder behind her screw, hung on her sternpost (ours: 1.3 m
  // chord, to just over her waterline), its stock up into her counter.
  const rudderX = AP - 0.08;
  rig.push({
    id: ENDURANCE_RIG.rudder,
    pivot: [rudderX, 0, 2.0],
    spars: [spar([rudderX, 0, 0.3], [rudderX, 0, 5.4], 0.16, 0.16, "bottom")],
    boxes: [
      {
        c: [rudderX - 0.62, 0, 1.95],
        size: [1.18, 0.28, 3.3],
        paint: "bottom",
      },
      { c: [rudderX - 1.25, 0, 1.95], size: [0.2, 0.16, 3.1], paint: "bottom" },
      ...[0.8, 1.9, 3.0].map((z): RigBox => ({
        c: [rudderX - 0.25, 0, z],
        size: [0.6, 0.34, 0.12],
        paint: IRON,
        lod: 1,
      })),
    ],
  });

  // The masts as her masts (ram mode's stand-in reads them; the rig parts
  // draw them).
  const mast = (
    id: MastRecipe["id"],
    x: number,
    baseZ: number,
    topZ: number
  ): MastRecipe => ({
    id,
    x,
    baseZ,
    topZ,
    r0: 0.3,
    r1: 0.08,
    rake: 0,
    yard: false,
    rigged: true,
  });
  const masts: MastRecipe[] = [
    mast("fore", FORE_X, foreDeck, F.truck),
    mast("main", MAIN_X, mainDeck, S.main.truck),
    mast("mizzen", MIZZEN_X, mizDeck, S.mizzen.truck),
  ];

  // -------------------------------------------------------------------------
  // Her boats (her data's order, the sim's `boat-lowered` index): hung
  // outboard on davits by her rail, the James Caird and the Stancomb
  // Wills to port, the Dudley Docker to starboard (ours, from the
  // photographs: boats outboard abreast the casing and forward).
  const boatPlaces: { x: number; side: "port" | "starboard" }[] = [
    { x: -6.0, side: "port" },
    { x: -6.0, side: "starboard" },
    { x: 4.4, side: "port" },
  ];
  const boats: BoatRecipe[] = ENDURANCE_BOATS.map((label, index) => {
    const size = ENDURANCE_BOAT_SIZES[index];
    const { x, side } = boatPlaces[index];
    const s = side === "port" ? 1 : -1;
    const e = edge(x);
    return {
      index,
      label,
      kind: size.kind,
      side,
      x,
      y: s * (e + 0.3 + size.beam / 2),
      z: Sh(x) + 0.55,
      length: size.length,
      beam: size.beam,
      depth: size.depth,
      hasDavits: true,
      edgeY: s * (e - 0.1),
      deckZ: Sh(x),
    };
  });
  const davits: DavitRecipe[] = boats.flatMap((b) =>
    [-1, 1].map((dx) => {
      const x = b.x + dx * (b.length / 2 - 0.5);
      return { boat: b.index, x, footY: b.edgeY, headY: b.y, z: Sh(x) };
    })
  );

  // -------------------------------------------------------------------------
  // Lights: a few round side lights in her hull aft (the cabins and
  // wardroom) and forward (the forecastle), windows in her houses, and the
  // electric light on her stern [S] (on her emergency power: `emergency`).
  const lights: LightSpot[] = [];
  let serial = 0;
  const seed = () => hash01(serial++, 1915);
  function sideLight(x: number, z: number, s: 1 | -1): void {
    const hb = hull.halfBreadth(x, z);
    const d = 0.3;
    const slope =
      (hull.halfBreadth(x + d, z) - hull.halfBreadth(x - d, z)) / (2 * d);
    const n = normalize([-slope, s, 0]);
    lights.push({
      kind: "porthole",
      p: [x + n[0] * 0.03, s * hb + n[1] * 0.03, z],
      n,
      w: 0.26,
      h: 0.26,
      deck: dMain,
      seed: seed(),
    });
  }
  function wallLight(
    p: V3,
    n: V3,
    w: number,
    h: number,
    extra: Partial<LightSpot> = {}
  ): void {
    lights.push({
      kind: "window",
      p: [p[0] + n[0] * 0.03, p[1] + n[1] * 0.03, p[2] + n[2] * 0.03],
      n,
      w,
      h,
      deck: dMain,
      seed: seed(),
      ...extra,
    });
  }
  for (const s of sides) {
    for (const x of [-17.2, -15.7, -14.2, -12.7]) sideLight(x, Sh(x) - 0.7, s);
    for (const x of [14.6, 16.1, 17.6]) sideLight(x, Sh(x) - 0.7, s);
    // The after house's cabins, the galley.
    for (const x of [AH0 + 1.4, (AH0 + AH1) / 2, AH1 - 1.4])
      wallLight(
        [x, s * AHW, Sh(x) + houseH(aftBox) - 0.95],
        [0, s, 0],
        0.5,
        0.55
      );
    const fhw = fwdBox.halfBreadthM ?? 2.2;
    for (const x of [fwdBox.fromX + 1.3, fwdBox.toX - 1.3])
      wallLight(
        [x, s * fhw, Sh(x) + houseH(fwdBox) - 0.95],
        [0, s, 0],
        0.5,
        0.55
      );
    // The wheel-house's sides (its windows go with it).
    wallLight(
      [(WH0 + WH1) / 2, s * 1.0, Sh(WH0) + 1.45],
      [0, s, 0],
      0.55,
      0.55
    );
  }
  wallLight([AH1, 0.9, Sh(AH1) + houseH(aftBox) - 0.95], [1, 0, 0], 0.5, 0.55);
  wallLight([AH1, -0.9, Sh(AH1) + houseH(aftBox) - 0.95], [1, 0, 0], 0.5, 0.55);
  wallLight(
    [fwdBox.toX, 0, Sh(fwdBox.toX) + houseH(fwdBox) - 0.95],
    [1, 0, 0],
    0.5,
    0.55
  );
  // The stern light: a lamp on a post at her taffrail, lit aft and to
  // either side, on whatever power she has (`emergency`: the scene keeps it
  // on through the night of 27–28 October). Seed 0.5: always one of the
  // lit ones.
  const lampX = stern + 0.75;
  const lampZ = Sh(lampX) + 1.0 + 1.15;
  for (const n of [
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
  ] as V3[])
    lights.push({
      kind: "window",
      p: [lampX + n[0] * 0.17, n[1] * 0.17, lampZ],
      n,
      w: 0.2,
      h: 0.24,
      deck: dMain,
      seed: 0.5,
      emergency: true,
    });

  // -------------------------------------------------------------------------
  // Deck gear: the windlass forward, bitts, a few cowl vents, hatches, the
  // stern lamp's post, the binnacle and companion on the bridge deck, the
  // galley's stovepipe, ladders up to the bridge deck.
  const capstans: Placement[] = sides.map((s) => ({
    p: [stem - 3.4, s * 0.75, Sh(stem - 3.4)],
    yaw: 0,
    scale: 0.75,
  }));
  const bollards: Placement[] = sides.flatMap((s) =>
    [stem - 5.0, 12.5, -9.6, stern + 2.4].map((x) => ({
      p: [x, s * (edge(x) - 0.55), Sh(x)] as V3,
      yaw: 0,
      scale: 0.55,
    }))
  );
  const vents: Placement[] = [
    {
      p: [funnel0.x + 1.3, 1.0, Sh(funnel0.x + 1.3) + houseH(casingBox)],
      yaw: 0,
      scale: 0.5,
    },
    {
      p: [funnel0.x + 1.3, -1.0, Sh(funnel0.x + 1.3) + houseH(casingBox)],
      yaw: 0,
      scale: 0.5,
    },
    {
      p: [fwdBox.toX + 0.8, 1.4, Sh(fwdBox.toX + 0.8)],
      yaw: Math.PI,
      scale: 0.45,
    },
    { p: [AH1 + 0.7, -1.6, Sh(AH1 + 0.7)], yaw: 0, scale: 0.45 },
  ];
  const hatches: Hatch[] = [
    { x0: 12.2, x1: 13.7, hw: 0.95, z: Sh(13), h: 0.55, color: TARP },
    { x0: 0.8, x1: 2.5, hw: 1.05, z: Sh(1.6), h: 0.55, color: TARP },
  ];
  const boxes: BoxPart[] = [
    // The windlass between the bitts forward.
    {
      c: [stem - 3.4, 0, Sh(stem - 3.4) + 0.45],
      size: [0.7, 1.2, 0.6],
      color: IRON,
    },
    // The knightheads either side of the bowsprit's heel.
    ...sides.map((s): BoxPart => ({
      c: [stem - 1.9, s * 0.42, Sh(stem - 1.9) + 0.65],
      size: [0.35, 0.3, 1.3],
      color: look.walls,
    })),
    // The stern lamp's post and lamp.
    {
      c: [lampX, 0, (Sh(lampX) + lampZ) / 2],
      size: [0.12, 0.12, lampZ - Sh(lampX)],
      color: C.white,
    },
    { c: [lampX, 0, lampZ], size: [0.32, 0.32, 0.36], color: BRASS },
    // The binnacle and the companion on the bridge deck.
    {
      c: [AH0 + 1.2, 0, bridgeZ(AH0 + 1.2) + 0.55],
      size: [0.45, 0.45, 1.1],
      color: BRASS,
    },
    {
      c: [AH1 - 1.3, 0.9, bridgeZ(AH1 - 1.3) + 0.45],
      size: [1.1, 0.9, 0.9],
      color: look.walls,
    },
    // Ladders from her deck up to the bridge deck (small).
    ...sides.map((s): BoxPart => ({
      c: [AH1 + 0.45, s * (AHW - 0.5), (Sh(AH1) + bridgeZ(AH1)) / 2],
      size: [0.08, 0.55, houseH(aftBox) * 1.17],
      color: DARK_WOOD,
      pitch: -0.55,
      lod: 1,
    })),
    // The galley's stovepipe.
    {
      c: [fwdBox.fromX + 1.0, -0.9, Sh(fwdBox.fromX) + houseH(fwdBox) + 0.6],
      size: [0.22, 0.22, 1.2],
      color: IRON,
    },
    // The engine casing's coaming round the funnel.
    {
      c: [funnel0.x, 0, funnel0.baseZ + 0.15],
      size: [1.6, 1.6, 0.3],
      color: look.walls,
    },
  ];

  // Rails round the bridge deck (her after house's roof) and the
  // wheel-house's after end.
  const rails: RailRun[] = [];
  for (const s of sides) {
    const pts: V3[] = [];
    for (let i = 0; i <= 6; i += 1) {
      const x = AH0 + ((AH1 - AH0) * i) / 6;
      pts.push([x, s * (AHW - 0.08), bridgeZ(x)]);
    }
    rails.push({ points: pts, color: C.white });
  }
  rails.push({
    points: [-1, -0.5, 0, 0.5, 1].map((t): V3 => [
      AH1 - 0.08,
      t * (AHW - 0.08),
      bridgeZ(AH1),
    ]),
    color: C.white,
  });

  // -------------------------------------------------------------------------
  // Under water: one screw in its aperture (ours: two blades, 2.4 m), the
  // shaft out of her deadwood; the sole piece under the aperture.
  const rudder: ShipRecipe["rudder"] = {
    outline: [],
    thickness: 0.28,
    centre: [rudderX - 0.6, 0, 2.0],
    posts: [{ c: [AP + 0.5, 0, 0.18], size: [2.9, 0.42, 0.36] }],
  };

  // Her anchors at the hawse pipes either side of her stem [RMG: both
  // anchors on the wreck].
  const anchorX = stem - 2.0;
  const anchors = (["port", "starboard"] as const).map((side) => {
    const s = side === "port" ? 1 : -1;
    const z = Sh(anchorX) - 0.75;
    return {
      p: [anchorX, s * hull.halfBreadth(anchorX, z), z] as V3,
      side,
      stockless: { size: 1.5 },
    };
  });

  // Her names: dark letters on cream trailboards on her bows, "ENDURANCE"
  // in gold across her counter with the polestar under it [RMG].
  const bowNameX = stem - 4.4;
  const names: NameBoard[] = [
    ...(["port", "starboard"] as const).map((side): NameBoard => ({
      where: "bow",
      x: bowNameX,
      z: Sh(bowNameX) - 0.7,
      side,
      width: 3.2,
      height: 0.62,
      rows: 2,
    })),
    {
      where: "stern",
      x: stern,
      z: 5.1,
      side: "aft",
      width: 3.4,
      height: 0.5,
      rows: 4,
      uv: NAME_STERN_UV,
    },
  ];

  const ensign: V3 = [stern + 0.35, 0, Sh(stern + 0.35) + 1.0];
  const staffs = [
    { foot: ensign, top: [ensign[0] - 0.9, 0, ensign[2] + 3.6] as V3 },
  ];

  return {
    spec,
    hull,
    layout,
    deckIndex,
    deckZ,
    houses,
    domes: [],
    funnels,
    masts,
    boats,
    davits,
    lights,
    vents,
    benches: [],
    bollards,
    capstans,
    cranes: [],
    hatches,
    rails,
    wires: [],
    funnelGuys,
    propellers: [
      { hub: [AP + 0.95, 0, 1.55], radius: 1.2, blades: 2, phase: Math.PI / 2 },
    ],
    rudder,
    bossings: [
      {
        from: [AP + 3.2, 0, 1.55],
        to: [AP + 1.35, 0, 1.55],
        r0: 0.2,
        r1: 0.17,
      },
    ],
    anchors,
    names,
    paint,
    blocks,
    boxes,
    drums: [],
    ledgeDecks: ["Main", "Lower"],
    staffs,
    rig,
    counterStars: [{ y: 0, z: 4.45, r: 0.34, color: C.gilt }],
    planked: true,
  };
}
