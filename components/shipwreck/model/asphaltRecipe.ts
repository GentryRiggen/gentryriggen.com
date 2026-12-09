import {
  ASPHALT_BULB,
  ASPHALT_FUNNEL,
  ASPHALT_GREEN,
  ASPHALT_STEM_TOP_X,
  asphaltHalfBreadth,
} from "@/lib/shipwreck/ships/asphalt";
import type { HullStation, ShipSpec } from "@/lib/shipwreck/ships/types";
import { SIDES, bowAnchors, createPanes, railKit } from "./cruiseKit";
import { createHullSurface } from "./hullSurface";
import { NAME_STERN_UV } from "./nameLayout";
import type {
  Block,
  BoatRecipe,
  BoxPart,
  DetailLevel,
  FunnelRecipe,
  MastRecipe,
  NameBoard,
  Placement,
  Propeller,
  ShipLayout,
  ShipPaint,
  ShipRecipe,
  V3,
  Wire,
} from "./titanicRecipe";

/**
 * The Atlantic Asphalt's details (2017; an asphalt/bitumen tanker, as she
 * was on 13 November 2026): built on her data (`asphalt.ts`: her hull,
 * decks, houses and funnel), from her photographs (README, "The Atlantic
 * Asphalt"). Her name only: no company mark on her funnel, no "THINK
 * GREEN" or "SAFETY FIRST" boards.
 *
 * Her look: a green hull, red from her load line down (empty that day, a
 * broad band of red shows over the water), a raked stem over a bulbous
 * bow; the forecastle with its bulwark, foremast, windlasses and bitts;
 * the long flat main deck with a raised catwalk down the middle, the
 * cargo and heating pipes beside it, three T-headed vent posts, the
 * heating and expansion trunks with their hatches over each pair of
 * tanks, the manifold across her amidships and its hose crane; the poop
 * aft (her side plating carried up a tier) under the white house: five
 * tiers to the bridge with its wide window band and wings, the radar mast
 * on top; the funnel against the house's after face, dark with a light
 * band and a dark top, exhaust pipes out of it; the orange free-fall
 * lifeboat on its ramp over her stern; a rescue boat and its davit on the
 * house's starboard side; "ATLANTIC ASPHALT" in white on both bows and
 * across her stern.
 *
 * Rulings (ours, from the photographs; every number here):
 * - The drawn hull is her data's lines without the bulb (`asphalt.ts`,
 *   `asphaltHalfBreadth(…, false)`), sampled again more finely toward her
 *   stem, ending at the stem head; the bulb drawn whole as her data's
 *   ellipsoid (`ASPHALT_BULB`). Above her waterline the drawn hull
 *   widens: her flare forward (a rounding from `FLARE_FROM` to the stem)
 *   and a broad transom aft (a squared rounding from `TRANSOM_FROM`),
 *   where her data's lines close to a point (fine for the sim, which
 *   never sees that part). The propeller turns in an aperture (her data's
 *   deadwood cut away). Drawing only; the sim keeps its offsets.
 * - Red to `LOAD_LINE` (her summer load line, ours: about 9 m for her
 *   17,764 DWT), 2.3 m over her 6.9 m that afternoon.
 * - The poop: her side plating carried up one tier from `HOUSE_FRONT`
 *   aft, its deck the house's lowest tier (her data's "house-low" is the
 *   poop and the tier on it). The house's tiers stand from her data's
 *   heights; their front is `HOUSE_FRONT`, 5.5 m forward of her data's
 *   boxes, and the upper house is `UPPER_AFT` to it, so the funnel (her
 *   data's x and heights) stands against its after face, as in her
 *   photographs, with room abaft it for the lifeboat's ramp. The upper
 *   house `UPPER_HW` either side (her data's 9 m less room for the rescue
 *   boat). The wheelhouse on top (her data's bridge deck), 2.8 m tall.
 * - The forecastle: her data's, its bulwark 1.1 m over its deck.
 * - Equipment placed from the 2019 profile: vent posts at x 47.7, 13.3
 *   and −27.2, the crane's post at −4 with its jib stowed aft on a rest
 *   at −18, the manifold at −6 to −9, tug marks on her sides under them.
 * - The free-fall lifeboat 7.6 m long on a 35° ramp, its bow 3.4 m past
 *   her transom; the rescue boat 5 m, starboard.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel.
 */

// Paint (sRGB), ours from her photographs.
export const ASPHALT_WHITE = 0xf0f0ea;
export const ASPHALT_RED = 0x8c2a22;
const DECK = 0x46604b;
const DECK_DARK = 0x3d4f41;
const PIPE = 0xc6c8c2;
const PIPE_DARK = 0x8e938c;
export const ASPHALT_VALVE = 0xa8322a;
const TRUNK = 0xb7bcb4;
export const ASPHALT_ORANGE = 0xe2661f;
const BAND = 0xe4e4de;
const SCANNER = 0x2a2b2e;
const WINCH = 0x7b2a24;
const EXHAUST = 0x3a3b3c;
const GLASS_DARK = 0x2b3134;

/** Her summer load line (header, ours). */
export const LOAD_LINE = 9.2;
/** Her sections carry the bulb to here (`hullStations`). */
const BULB_FAIR_X = 76;
/** The roundings above her waterline (header). */
const FLARE_FROM = 48;
const TRANSOM_FROM = -48;
/** The house (header). */
export const HOUSE_FRONT = -55.5;
export const UPPER_AFT = -69.0;
export const UPPER_HW = 8.4;
/** The tier on the poop: its after end, and in from her side. */
const LOW_AFT = -76.3;
const LOW_INSET = 1.2;
/** The wheelhouse's after end. */
const WHEELHOUSE_AFT = -64.0;
/** The catwalk's walkway, half its width; its deck the poop's height. */
const CATWALK_HW = 0.55;
/** The vent posts' and the crane's places (header). */
export const VENT_POSTS = [47.7, 13.3, -27.2];
const VENT_Y = 3.2;
export const CRANE = { x: -4.0, y: -3.2, restX: -18.0 } as const;
/** The free-fall lifeboat: its high (after) end, length and ramp angle. */
export const FREEFALL = {
  x: -76.2,
  z: 21.0,
  length: 7.6,
  pitch: (35 * Math.PI) / 180,
};

/** Her own paint (`asphalt-2017`). */
export const ASPHALT_PAINT: ShipPaint = {
  funnel: ASPHALT_FUNNEL,
  funnelTop: ASPHALT_FUNNEL,
  sheerLine: null,
  name: "ATLANTIC ASPHALT",
  // No port under her name (her name only).
  port: "",
  letters: {
    bow: ASPHALT_WHITE,
    stern: ASPHALT_WHITE,
    font: "sans",
    condensed: true,
  },
  mast: ASPHALT_WHITE,
  hull: { topsides: ASPHALT_GREEN, bottom: ASPHALT_RED, relief: 0.3 },
  boat: { hull: ASPHALT_ORANGE, bottom: ASPHALT_ORANGE },
  fittings: ASPHALT_WHITE,
  vent: ASPHALT_WHITE,
};

/** Offsets' heights, normalised from a station's bottom to her deck. */
const LEVELS = [
  0, 0.01, 0.03, 0.06, 0.1, 0.16, 0.24, 0.32, 0.4, 0.5, 0.6, 0.72, 0.86, 1,
];

/** Her drawn hull's stations (header): her lines without the bulb, from
 *  her transom to her stem head, finer toward the stem. */
function hullStations(spec: ShipSpec): HullStation[] {
  const depth = spec.depth;
  const stern = spec.stations[0].x;
  const stem = ASPHALT_STEM_TOP_X;
  // The bulb's after part in her sections (it fairs the forefoot into
  // it); forward of `BULB_FAIR_X` the drawn ellipsoid alone, where her
  // sections stand only over the raked stem.
  const hb = (x: number, z: number) =>
    asphaltHalfBreadth(x, z, x <= BULB_FAIR_X);
  /** The lowest z at x with hull (her keel, or the stem's edge). */
  const bottom = (x: number): number => {
    if (hb(x, 0) > 0.01) return 0;
    let lo = 0;
    let hi = depth;
    for (let i = 0; i < 40; i += 1) {
      const mid = (lo + hi) / 2;
      let any = false;
      for (let k = 0; k <= 20 && !any; k += 1)
        any = hb(x, (mid * k) / 20) > 0.01;
      if (any) hi = mid;
      else lo = mid;
    }
    return hi;
  };
  const xs: number[] = [];
  for (let x = stern; x < 70; x += 2) xs.push(x);
  for (let x = 70; x < stem - 0.2; x += 0.5) xs.push(x);
  xs.push(stem);
  return xs.map((x, i) => {
    const end = i === 0 || i === xs.length - 1;
    const zb = end ? depth - 0.5 : Math.min(depth - 0.5, bottom(x));
    const offsets = LEVELS.map((s): [number, number] => {
      const z = zb + (depth - zb) * s;
      return [z, end ? 0 : hb(x, z)];
    });
    return { x, offsets };
  });
}

export function asphaltRecipe(
  spec: ShipSpec,
  // One real paint (her fun paint is painted over it by `recipeFor`).
  _livery: string = "asphalt-2017"
): ShipRecipe {
  void _livery;
  const stations = hullStations(spec);
  const hull = createHullSurface(
    { stations, sheerZ: spec.sheerZ },
    // Her transom: a squared stern above her waterline.
    {
      fromX: TRANSOM_FROM,
      exponent: 5,
      zFrom: spec.draught + 0.3,
      zTo: spec.draught + 3.5,
      blend: 0.8,
    },
    // Her flare forward.
    {
      fromX: FLARE_FROM,
      exponent: 2.1,
      zFrom: spec.draught,
      zTo: spec.depth,
      tip: 2.5,
      blend: 0.8,
    },
    // The propeller's aperture under her counter.
    { fromX: -1000, toX: -73.0, zTop: 6.4 }
  );
  const deckByName = new Map(spec.decks.map((d, i) => [d.name, i]));
  const deckIndex = (name: string): number => {
    const i = deckByName.get(name);
    if (i === undefined) throw new Error(`no deck ${name}`);
    return i;
  };
  const deckZ = (name: string, x: number): number =>
    spec.decks[deckIndex(name)].z + (spec.sheerZ(x) - spec.depth);
  const Z = (name: string) => deckZ(name, 0);
  const edge = (x: number) => hull.topHalfBreadth(x);
  const box = (id: string) => {
    const b = spec.superstructure.find((s) => s.id === id);
    if (!b) throw new Error(`no box ${id}`);
    return b;
  };
  const stern = hull.xMin;
  const stem = hull.xMax;
  const zMain = Z("Main");
  const fc = box("forecastle");
  const zFc = fc.topZ;
  const low = box("house-low");
  const high = box("house-high");
  const tier = (low.topZ - zMain) / 2;
  const zPoop = zMain + tier;
  const zLow = low.topZ;
  const zBridge = high.topZ;
  const zWheel = zBridge + tier;
  const FC_X = fc.fromX;

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: FC_X,
    poopTo: HOUSE_FRONT,
    bridgeDeckFrom: LOW_AFT,
    bridgeDeckTo: HOUSE_FRONT,
    boatDeckFrom: LOW_AFT,
    boatDeckTo: HOUSE_FRONT,
    promenadeEnclosedFrom: stem,
    aHouseInset: LOW_INSET,
    // Red to her load line, green over it: no boot-top.
    loadWaterline: LOAD_LINE,
    bootTop: 0,
  };

  const boxes: BoxPart[] = [];
  const slides: NonNullable<ShipRecipe["slides"]> = [];
  const add = (
    c: V3,
    size: V3,
    color: number,
    o: { yaw?: number; pitch?: number; lod?: DetailLevel } = {}
  ) => boxes.push({ c, size, color, ...o });
  const pipe = (points: V3[], r: number, color: number, lod?: DetailLevel) =>
    slides.push({ points, r, color, ...(lod && { lod }) });
  /** A box from `a` to `b` (a strut), `w` thick. */
  const strut = (a: V3, b: V3, w: number, color: number, lod?: DetailLevel) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz);
    add(
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      [len, w, w],
      color,
      {
        yaw: Math.atan2(dy, dx),
        pitch: Math.atan2(dz, Math.hypot(dx, dy)),
        ...(lod && { lod }),
      }
    );
  };

  // -------------------------------------------------------------------------
  // Decks and tiers: the main deck; the forecastle (her plating carried up
  // with its bulwark); the poop (her plating carried up a tier); the house
  // on it: the tier on the poop, three tiers to the bridge, the
  // wheelhouse.
  const blocks: Block[] = [
    {
      id: "main-deck",
      x0: HOUSE_FRONT - 0.3,
      x1: FC_X + 0.3,
      deck: "Main",
      dz: -0.02,
      h: 0.02,
      wall: "white",
      wallColor: DECK,
      roof: "paint",
      roofColor: DECK,
      ends: false,
    },
    {
      id: "forecastle",
      x0: FC_X,
      x1: stem - 0.02,
      deck: "Main",
      h: zFc - zMain + 1.1,
      wall: "plating",
      roof: "none",
    },
    {
      id: "forecastle-deck",
      x0: FC_X + 0.1,
      x1: stem - 0.3,
      deck: "Main",
      dz: zFc - zMain - 0.02,
      h: 0.02,
      inset: 0.25,
      wall: "white",
      wallColor: DECK,
      roof: "paint",
      roofColor: DECK,
      ends: false,
    },
    {
      id: "forecastle-back",
      x0: FC_X,
      x1: FC_X + 0.15,
      deck: "Main",
      h: zFc - zMain,
      wall: "white",
      wallColor: ASPHALT_GREEN,
      roof: "none",
    },
    {
      id: "poop",
      // From her transom's very end, so the plating closes round it.
      x0: stern,
      x1: HOUSE_FRONT,
      deck: "Main",
      h: tier,
      wall: "plating",
      roof: "none",
    },
    {
      id: "poop-deck",
      x0: stern,
      x1: HOUSE_FRONT,
      deck: "Main",
      dz: tier - 0.02,
      h: 0.02,
      inset: 0.05,
      wall: "white",
      wallColor: DECK,
      roof: "paint",
      roofColor: DECK,
      ends: false,
    },
    {
      id: "poop-front",
      x0: HOUSE_FRONT - 0.15,
      x1: HOUSE_FRONT,
      deck: "Main",
      h: tier,
      wall: "white",
      wallColor: ASPHALT_WHITE,
      roof: "none",
    },
    {
      id: "house-low",
      x0: LOW_AFT,
      x1: HOUSE_FRONT,
      deck: "Main",
      dz: tier,
      h: zLow - zPoop,
      inset: LOW_INSET,
      wall: "white",
      wallColor: ASPHALT_WHITE,
      roof: "paint",
      roofColor: DECK,
    },
    {
      id: "house-high",
      x0: UPPER_AFT,
      x1: HOUSE_FRONT,
      deck: "Main",
      dz: zLow - zMain,
      h: zBridge - zLow,
      halfWidth: UPPER_HW,
      wall: "white",
      wallColor: ASPHALT_WHITE,
      roof: "paint",
      roofColor: 0xb4b8b2,
    },
    {
      id: "wheelhouse",
      x0: WHEELHOUSE_AFT,
      x1: HOUSE_FRONT + 0.6,
      deck: "Bridge",
      h: zWheel - zBridge,
      halfWidth: UPPER_HW,
      wall: "white",
      wallColor: ASPHALT_WHITE,
      roof: "paint",
      roofColor: 0xb4b8b2,
    },
  ];
  // The forecastle bulwark's after ends.
  for (const s of SIDES)
    add(
      [FC_X + 0.1, s * (edge(FC_X + 0.1) - 0.12), zFc + 0.55],
      [0.2, 0.24, 1.1],
      ASPHALT_GREEN
    );
  // The tiers' edges: a thin grey line between them (lod: medium up).
  for (const z of [zLow, zLow + tier, zLow + 2 * tier])
    for (const s of SIDES)
      add(
        [(UPPER_AFT + HOUSE_FRONT) / 2, s * (UPPER_HW + 0.03), z],
        [HOUSE_FRONT - UPPER_AFT, 0.06, 0.12],
        0xc9ccc6,
        { lod: 1 }
      );

  // The bridge wings: a floor out to her side, its bulwark, and the
  // window band's dark glass round its front.
  const wingX = HOUSE_FRONT - 1.6;
  const wingOuter = spec.beam / 2 + 0.3;
  for (const s of SIDES) {
    const yMid = s * ((UPPER_HW + wingOuter) / 2);
    const span = wingOuter - UPPER_HW;
    add([wingX, yMid, zBridge - 0.15], [3.6, span, 0.3], ASPHALT_WHITE);
    add([wingX + 1.75, yMid, zBridge + 0.6], [0.1, span, 1.2], ASPHALT_WHITE);
    add(
      [wingX, s * (wingOuter - 0.05), zBridge + 0.6],
      [3.6, 0.1, 1.2],
      ASPHALT_WHITE
    );
    // The wing's roof, overhanging (the wheelhouse's eyebrow carried out).
    add([wingX, yMid, zWheel - 0.1], [3.6, span, 0.16], ASPHALT_WHITE, {
      lod: 1,
    });
    for (const dx of [-1.7, 1.7])
      add(
        [wingX + dx, s * (wingOuter - 0.15), (zBridge + 1.2 + zWheel) / 2],
        [0.12, 0.12, zWheel - zBridge - 1.2],
        ASPHALT_WHITE,
        { lod: 1 }
      );
  }
  // The wheelhouse's eyebrow over its window band.
  add(
    [HOUSE_FRONT + 0.85, 0, zWheel - 0.1],
    [0.6, 2 * UPPER_HW + 0.2, 0.16],
    ASPHALT_WHITE
  );

  // -------------------------------------------------------------------------
  // Windows: the house's tiers (sides, front and after face), the
  // wheelhouse's band across its front and round its sides.
  const panes = createPanes({ hull, edge, deckIndex }, 2017);
  const BR = "Bridge";
  const MAIN = "Main";
  // The poop's front: doors and windows.
  for (const y of [-8.2, -4.6, 4.6, 8.2])
    panes.push([HOUSE_FRONT, y, zMain + 1.5], [1, 0, 0], 1.0, 1.0, MAIN);
  for (const y of [-1.2, 1.2])
    panes.push([HOUSE_FRONT, y, zMain + 1.1], [1, 0, 0], 0.9, 2.0, MAIN);
  // The tier on the poop: sides (abaft the upper house too) and front.
  for (const s of SIDES)
    for (let x = LOW_AFT + 1.6; x < HOUSE_FRONT - 1; x += 2.6)
      panes.sideLight(x, zPoop + 1.5, s, LOW_INSET, 1.0, 1.0, MAIN);
  const lowFrontHW = edge(HOUSE_FRONT) - LOW_INSET;
  for (let y = -lowFrontHW + 1.3; y <= lowFrontHW - 1.2; y += 2.5)
    panes.push([HOUSE_FRONT, y, zPoop + 1.5], [1, 0, 0], 1.1, 1.0, MAIN);
  // The upper house's three tiers.
  for (let k = 0; k < 3; k += 1) {
    const z = zLow + k * tier + 1.5;
    for (const s of SIDES)
      for (let x = UPPER_AFT + 1.4; x < HOUSE_FRONT - 0.8; x += 2.4)
        panes.push([x, s * UPPER_HW, z], [0, s, 0], 1.0, 1.0, BR);
    for (const y of [-6.6, -4.0, -1.3, 1.3, 4.0, 6.6])
      panes.push([HOUSE_FRONT, y, z], [1, 0, 0], 1.1, 1.1, BR);
    for (const y of [-7.0, -4.6, 4.6, 7.0])
      panes.push([UPPER_AFT, y, z], [-1, 0, 0], 1.0, 1.0, BR);
  }
  // The wheelhouse: a wide band of windows across its front, its sides.
  const wheelFront = HOUSE_FRONT + 0.6;
  for (let i = 0; i < 12; i += 1) {
    const y = -UPPER_HW + 0.7 + (i * (2 * UPPER_HW - 1.4)) / 11;
    panes.push([wheelFront, y, zBridge + 1.75], [1, 0, 0], 1.3, 1.25, BR);
  }
  for (const s of SIDES)
    for (let x = WHEELHOUSE_AFT + 1.2; x < wheelFront - 0.6; x += 1.6)
      panes.push([x, s * UPPER_HW, zBridge + 1.75], [0, s, 0], 1.2, 1.2, BR);
  // The wings' glass (the band carried out over the wings' bulwark).
  for (const s of SIDES)
    add(
      [wingX + 1.82, s * ((UPPER_HW + wingOuter) / 2), zBridge + 1.75],
      [0.04, wingOuter - UPPER_HW, 1.1],
      GLASS_DARK,
      { lod: 1 }
    );
  const lights = panes.lights;

  // -------------------------------------------------------------------------
  // The funnel against the house's after face: her data's x and heights,
  // a boxy casing (a superellipse), dark with a light band and a dark top;
  // four exhaust pipes out of its top.
  const f0 = spec.funnels[0];
  const H = f0.topZ - f0.baseZ;
  const funnels: FunnelRecipe[] = [
    {
      index: 0,
      x: f0.x,
      baseZ: f0.baseZ,
      topZ: f0.topZ,
      dummy: f0.dummy,
      semiA: 3.4,
      semiB: 3.0,
      shape: 5,
      rake: 0,
      blackTop: 0.26 * H,
      bands: [],
      pipes: [],
      hasWhistle: false,
      stripes: [{ from: 0.53, to: 0.74, color: BAND }],
    },
  ];
  for (const [dx, r, rise] of [
    [1.9, 0.26, 1.6],
    [0.9, 0.26, 1.8],
    [-0.6, 0.5, 2.2],
    [-1.9, 0.38, 2.0],
  ] as const)
    pipe(
      [
        [f0.x + dx, 0, f0.topZ - 1.5],
        [f0.x + dx, 0, f0.topZ + rise],
      ],
      r,
      EXHAUST
    );
  // The funnel's top: the casing's flared lip (a rim of boxes).
  add([f0.x, 0, f0.topZ - 0.2], [7.0, 6.2, 0.18], ASPHALT_FUNNEL, { lod: 1 });

  // -------------------------------------------------------------------------
  // On the house's top: the radar mast (a pole on two lattice legs, two
  // scanners on their platforms), two satellite domes, a signal mast aft;
  // the foremast on the forecastle with its platform and lights.
  const radarX = -60.5;
  const foreX = 72.5;
  const masts: MastRecipe[] = [
    {
      id: "fore",
      x: foreX,
      baseZ: zFc,
      topZ: zFc + 11.8,
      r0: 0.42,
      r1: 0.18,
      rake: 0,
      yard: false,
    },
    {
      id: "main",
      x: radarX,
      baseZ: zWheel,
      topZ: zWheel + 8.6,
      r0: 0.26,
      r1: 0.1,
      rake: 0,
      yard: true,
    },
  ];
  for (const s of SIDES) {
    strut(
      [radarX - 0.8, s * 1.4, zWheel],
      [radarX, s * 0.3, zWheel + 5.6],
      0.22,
      ASPHALT_WHITE
    );
    strut(
      [radarX + 0.9, s * 1.4, zWheel],
      [radarX, s * 0.3, zWheel + 5.6],
      0.16,
      ASPHALT_WHITE,
      2
    );
  }
  add([radarX, 0, zWheel + 3.0], [2.2, 3.2, 0.14], ASPHALT_WHITE);
  add([radarX + 0.2, 0, zWheel + 3.5], [0.35, 4.6, 0.26], SCANNER);
  add([radarX, 0, zWheel + 5.7], [1.8, 2.4, 0.14], ASPHALT_WHITE);
  add([radarX + 0.2, 0, zWheel + 6.15], [0.3, 3.4, 0.22], SCANNER);
  // Lights and aerials up the mast (high only).
  for (const dz of [7.2, 8.0])
    add([radarX, 0, zWheel + dz], [0.12, 1.4, 0.08], ASPHALT_WHITE, {
      lod: 2,
    });
  const radomes = [
    { p: [-62.8, 3.0, zWheel + 1.1] as V3, r: 0.7 },
    { p: [-62.8, -3.4, zWheel + 0.9] as V3, r: 0.45 },
  ];
  // The signal mast on the upper house's roof aft.
  add([-66.6, 0, zBridge + 3.2], [0.22, 0.22, 6.4], ASPHALT_WHITE);
  add([-66.6, 0, zBridge + 5.4], [0.14, 2.6, 0.12], ASPHALT_WHITE, {
    lod: 1,
  });
  // The foremast's platform, its lamp boxes and ladder.
  add([foreX, 0, zFc + 7.2], [1.8, 1.8, 0.14], ASPHALT_WHITE);
  for (const s of SIDES)
    add([foreX, s * 0.85, zFc + 7.75], [1.8, 0.06, 1.0], ASPHALT_WHITE, {
      lod: 2,
    });
  add([foreX, 0, zFc + 9.6], [0.9, 0.9, 0.5], ASPHALT_WHITE, { lod: 1 });
  add([foreX - 0.5, 0, zFc + 3.6], [0.06, 0.5, 7.2], PIPE_DARK, { lod: 2 });

  // -------------------------------------------------------------------------
  // The main deck: the catwalk down the middle (its walkway on posts),
  // the pipe runs beside it, the vent posts, the trunks over each pair of
  // tanks with their hatches, the manifold and the hose crane.
  const deckFrom = HOUSE_FRONT + 0.3;
  const deckTo = FC_X - 0.3;
  const zCat = zPoop;
  {
    const n = 10;
    const step = (deckTo - deckFrom) / n;
    for (let i = 0; i < n; i += 1) {
      const x = deckFrom + step * (i + 0.5);
      add([x, 0, zCat - 0.06], [step, 2 * CATWALK_HW, 0.12], PIPE);
    }
    for (let x = deckFrom + 2; x < deckTo; x += 6) {
      for (const s of SIDES)
        add(
          [x, s * (CATWALK_HW - 0.08), (zMain + zCat) / 2],
          [0.16, 0.16, zCat - zMain],
          PIPE_DARK,
          { lod: 1 }
        );
      add([x, 0, zCat - 0.25], [0.14, 2 * CATWALK_HW, 0.14], PIPE_DARK, {
        lod: 2,
      });
    }
  }
  // Pipe runs (cargo lines to port of the catwalk, heating and the
  // stripping line to starboard, the heating returns near her sides),
  // and their supports every 6 m.
  const runs: { y: number; z: number; r: number; lod?: DetailLevel }[] = [
    { y: 1.15, z: zMain + 0.75, r: 0.22 },
    { y: 1.7, z: zMain + 0.75, r: 0.22 },
    { y: 2.2, z: zMain + 0.65, r: 0.14 },
    { y: -1.2, z: zMain + 0.7, r: 0.18 },
    { y: -1.7, z: zMain + 0.6, r: 0.12, lod: 1 },
    { y: 8.6, z: zMain + 0.45, r: 0.1, lod: 1 },
    { y: -8.6, z: zMain + 0.45, r: 0.1, lod: 1 },
  ];
  for (const p of runs)
    pipe(
      [
        [deckFrom, p.y, p.z],
        [deckTo, p.y, p.z],
      ],
      p.r,
      PIPE,
      p.lod
    );
  for (let x = deckFrom + 3; x < deckTo; x += 6)
    for (const [y, w] of [
      [1.7, 1.6],
      [-1.45, 0.9],
    ] as const)
      add([x, y, zMain + 0.25], [0.2, w, 0.5], PIPE_DARK, { lod: 2 });

  // The vent posts: a tall pipe, a T across its head, three stubs on top.
  for (const x of VENT_POSTS) {
    const top = zMain + 4.6;
    pipe(
      [
        [x, VENT_Y, zMain],
        [x, VENT_Y, top],
      ],
      0.42,
      PIPE
    );
    pipe(
      [
        [x, VENT_Y - 0.9, top + 0.25],
        [x, VENT_Y + 0.9, top + 0.25],
      ],
      0.2,
      PIPE
    );
    for (const dy of [-0.6, 0, 0.6])
      pipe(
        [
          [x, VENT_Y + dy, top + 0.3],
          [x, VENT_Y + dy, top + 1.3],
        ],
        0.11,
        PIPE,
        1
      );
    add([x, VENT_Y, zMain + 0.1], [1.2, 1.2, 0.2], PIPE_DARK, { lod: 1 });
  }

  // The trunks over each pair of tanks (heating and expansion), a hatch
  // on each, small tank-cleaning hatches beside.
  const cargoAft = -44;
  const cargoFwd = 66;
  const pairs = 6;
  const pairLen = (cargoFwd - cargoAft) / pairs;
  for (let i = 0; i < pairs; i += 1) {
    const x0 = cargoAft + i * pairLen + 3;
    const x1 = Math.min(cargoAft + (i + 1) * pairLen - 3, deckTo - 1.5);
    const xm = (x0 + x1) / 2;
    for (const s of SIDES) {
      const y = s * 6.4;
      add([xm, y, zMain + 0.5], [x1 - x0, 3.0, 1.0], TRUNK);
      pipe(
        [
          [xm + 1.6, y, zMain + 1.0],
          [xm + 1.6, y, zMain + 1.55],
        ],
        0.5,
        TRUNK,
        1
      );
      add([xm + 1.6, y, zMain + 1.6], [1.15, 1.15, 0.1], ASPHALT_VALVE, {
        lod: 1,
      });
      for (const dx of [-3.2, -1.2])
        add([xm + dx, y, zMain + 1.08], [0.6, 0.6, 0.16], DECK_DARK, {
          lod: 2,
        });
      // A heating coil's header pipe to the trunk.
      pipe(
        [
          [xm - (x1 - x0) / 2 + 0.6, y - s * 1.5, zMain + 0.35],
          [xm - (x1 - x0) / 2 + 0.6, s * 2.6, zMain + 0.35],
        ],
        0.09,
        PIPE,
        2
      );
    }
  }

  // The manifold across her amidships: three crossover pipes to both
  // sides, valves, a drip tray each side and the platform over them.
  for (const x of [-6.2, -7.4, -8.6]) {
    pipe(
      [
        [x, -edge(x) + 1.6, zMain + 1.0],
        [x, edge(x) - 1.6, zMain + 1.0],
      ],
      0.2,
      PIPE
    );
    for (const s of SIDES)
      for (const y of [8.5, 4.6]) {
        add([x, s * y, zMain + 1.0], [0.5, 0.36, 0.5], ASPHALT_VALVE, {
          lod: 1,
        });
        add([x, s * y, zMain + 1.55], [0.06, 0.06, 0.6], PIPE_DARK, {
          lod: 2,
        });
        add([x, s * y, zMain + 1.85], [0.5, 0.06, 0.5], ASPHALT_VALVE, {
          lod: 2,
        });
      }
  }
  for (const s of SIDES) {
    add(
      [-7.4, s * (edge(-7.4) - 1.4), zMain + 0.25],
      [4.6, 1.6, 0.5],
      DECK_DARK
    );
    add(
      [-7.4, s * (edge(-7.4) - 1.0), zMain + 1.0],
      [4.0, 0.1, 0.9],
      PIPE_DARK,
      { lod: 2 }
    );
  }

  // The hose crane: its post and slewing house, the jib stowed aft on its
  // rest, the hook; a hydraulic ram under the jib.
  {
    const { x, y, restX } = CRANE;
    const postTop = zMain + 5.6;
    const jibZ = postTop + 1.0;
    pipe(
      [
        [x, y, zMain],
        [x, y, postTop],
      ],
      0.55,
      ASPHALT_WHITE
    );
    add([x, y, zMain + 0.15], [1.6, 1.6, 0.3], PIPE_DARK);
    add([x - 0.2, y, postTop + 0.55], [2.2, 1.7, 1.1], ASPHALT_WHITE);
    const jibLen = x - restX + 1.6;
    add([x + 0.8 - jibLen / 2, y, jibZ], [jibLen, 0.6, 0.75], ASPHALT_WHITE);
    add(
      [restX, y, (zMain + jibZ - 0.4) / 2],
      [0.32, 0.32, jibZ - 0.4 - zMain],
      ASPHALT_WHITE
    );
    add([restX, y, jibZ - 0.45], [0.9, 0.8, 0.12], ASPHALT_WHITE, { lod: 1 });
    strut(
      [x - 0.3, y, postTop - 1.4],
      [x - 4.2, y, jibZ - 0.35],
      0.24,
      PIPE_DARK,
      1
    );
    add([restX + 0.7, y, jibZ - 1.4], [0.04, 0.04, 2.0], PIPE_DARK, {
      lod: 2,
    });
    add([restX + 0.7, y, jibZ - 2.5], [0.4, 0.3, 0.35], ASPHALT_VALVE, {
      lod: 1,
    });
  }
  // A store house by the crane, lamp posts down the deck.
  add([-14.5, 3.6, zMain + 1.2], [3.6, 2.4, 2.4], ASPHALT_WHITE);
  add([-14.5, 3.6, zMain + 2.45], [3.8, 2.6, 0.1], 0xb4b8b2, { lod: 1 });
  for (const x of [-38, -10, 30, 56])
    add([x, -2.6, zMain + 2.5], [0.12, 0.12, 5.0], PIPE_DARK, { lod: 2 });

  // Tug marks on her sides (a white T) under the vent posts and aft.
  for (const x of [43, -10.4, -53.5])
    for (const s of SIDES) {
      const zT = zMain - 1.4;
      const y = s * (hull.halfBreadth(x, zT) + 0.03);
      add([x, y, zT], [0.25, 0.06, 1.2], ASPHALT_WHITE, { lod: 1 });
      add([x, y, zT + 0.55], [1.0, 0.06, 0.22], ASPHALT_WHITE, { lod: 1 });
    }

  // -------------------------------------------------------------------------
  // The forecastle: two windlasses with their chain pipes to the hawses,
  // a mooring winch, bitts; the poop: two mooring winches aft.
  const windlass = (x: number, s: 1 | -1, z: number, color: number) => {
    const y = s * 3.0;
    add([x, y, z + 0.4], [2.2, 1.8, 0.8], color);
    pipe(
      [
        [x - 0.4, y - 1.1, z + 1.05],
        [x - 0.4, y + 1.1, z + 1.05],
      ],
      0.55,
      color
    );
    add([x + 0.6, y, z + 1.05], [0.9, 0.5, 0.9], DECK_DARK, { lod: 1 });
  };
  for (const s of SIDES) {
    windlass(70.2, s, zFc, WINCH);
    pipe(
      [
        [70.9, s * 3.0, zFc + 0.9],
        [74.0, s * 2.8, zFc + 0.1],
      ],
      0.22,
      DECK_DARK,
      1
    );
    windlass(66.2, s, zFc, WINCH);
    windlass(-77.6, s, zPoop, WINCH);
  }

  const bollards: Placement[] = [];
  const bitts = (x: number, z: number, inset = 0.9) => {
    for (const s of SIDES)
      bollards.push({
        p: [x, s * (edge(x) - inset), z],
        yaw: 0,
        scale: 1,
      });
  };
  for (const x of [65.6, 68.6, 74.2]) bitts(x, zFc, 1.0);
  for (const x of [60.5, 57.0, -50.5, -47.5]) bitts(x, zMain);
  for (const x of [-74.5, -71.5, -62.0]) bitts(x, zPoop, 0.7);
  // Mushroom vents on the forecastle and the poop (medium up).
  const drums: Placement[] = [];
  for (const [x, y, z] of [
    [67.6, 5.2, zFc],
    [67.6, -5.2, zFc],
    [-58.0, 7.5, zPoop],
    [-58.0, -7.5, zPoop],
  ] as const)
    drums.push({ p: [x, y, z], yaw: 0, scale: 0.45 });

  // -------------------------------------------------------------------------
  // The free-fall lifeboat on its ramp over her stern (its bow aft and
  // down), the A-frame for bringing it back aboard; the rescue boat and
  // its davit on the starboard side of the house.
  {
    const { x, z, length, pitch } = FREEFALL;
    const ca = Math.cos(pitch);
    const sa = Math.sin(pitch);
    /** A point `t` m aft along its keel, `up` m over it. */
    const at = (t: number, up: number, y = 0): V3 => [
      x - t * ca - up * sa,
      y,
      z - t * sa + up * ca,
    ];
    // Hull and canopy: a box body, a rounded canopy, a tapering bow.
    add(at(length / 2, 0.75), [length, 2.9, 1.5], ASPHALT_ORANGE, {
      pitch,
    });
    pipe([at(0.6, 1.6), at(length - 1.6, 1.6)], 1.1, ASPHALT_ORANGE);
    pipe([at(length - 1.8, 1.0), at(length + 0.2, 0.9)], 0.85, ASPHALT_ORANGE);
    add(at(0.2, 1.4), [0.5, 2.7, 2.6], ASPHALT_ORANGE, { pitch });
    // Windows round the canopy's after end (the steering position).
    add(at(1.0, 2.55), [1.2, 1.4, 0.5], GLASS_DARK, { pitch, lod: 1 });
    // The ramp's two rails and the legs to the poop deck.
    for (const s of SIDES) {
      const a = at(-0.2, -0.15, s * 0.9);
      const b = at(5.2, -0.15, s * 0.9);
      strut(a, b, 0.3, PIPE_DARK);
      for (const t of [0.6, 4.2]) {
        const top = at(t, -0.3, s * 0.9);
        add(
          [top[0], top[1], (top[2] + zPoop) / 2],
          [0.25, 0.25, top[2] - zPoop],
          PIPE_DARK,
          { lod: 1 }
        );
      }
      // The A-frame's legs either side of the boat.
      strut(
        [x - 1.2, s * 2.2, zPoop],
        [x - 2.4, s * 1.2, z + 4.4],
        0.28,
        ASPHALT_WHITE
      );
    }
    add([x - 2.4, 0, z + 4.4], [0.32, 2.7, 0.32], ASPHALT_WHITE);
  }
  const rescue: BoatRecipe = {
    index: 0,
    label: "Rescue boat",
    kind: "cutter",
    side: "starboard",
    x: -63.0,
    y: -(UPPER_HW + 1.15),
    z: zLow + 0.5,
    length: 5.0,
    beam: 2.0,
    depth: 0.9,
    hasDavits: false,
    edgeY: -(edge(-63) - LOW_INSET),
    deckZ: zLow,
  };
  const boats = [rescue];
  // Its davit: a post forward of it, the arm reaching aft over it; the
  // cradle under it.
  {
    const px = rescue.x + 3.1;
    const py = rescue.y;
    add([px, py, zLow + 1.9], [0.45, 0.45, 3.8], ASPHALT_WHITE);
    strut(
      [px, py, zLow + 3.6],
      [rescue.x + 0.3, py, zLow + 4.4],
      0.32,
      ASPHALT_WHITE
    );
    add([rescue.x + 0.3, py, zLow + 3.4], [0.04, 0.04, 2.0], PIPE_DARK, {
      lod: 2,
    });
    for (const dx of [-1.4, 1.4])
      add([rescue.x + dx, py, zLow + 0.2], [0.3, 1.6, 0.4], PIPE_DARK, {
        lod: 1,
      });
  }

  // -------------------------------------------------------------------------
  // Stairs up the house's sides aft (high only); liferaft canisters on
  // the tier over the poop, either side forward.
  for (const s of SIDES)
    for (const [z0, x0] of [
      [zPoop, LOW_AFT + 0.4],
      [zLow, UPPER_AFT - 0.2],
    ] as const) {
      const run = 3.0;
      const len = Math.hypot(run, tier);
      const y = s * (z0 === zPoop ? edge(x0) - 0.6 : UPPER_HW + 0.55);
      add(
        [x0 + (z0 === zPoop ? run / 2 : -run / 2), y, z0 + tier / 2],
        [len, 0.8, 0.12],
        PIPE_DARK,
        {
          pitch: z0 === zPoop ? Math.atan2(tier, run) : -Math.atan2(tier, run),
          lod: 2,
        }
      );
    }

  const canisters: NonNullable<ShipRecipe["canisters"]> = [];
  for (const s of SIDES)
    for (const x of [-57.2, -58.8])
      canisters.push({
        c: [x, s * (UPPER_HW + 1.2), zLow + 0.5],
        r: 0.42,
        len: 1.4,
      });

  // -------------------------------------------------------------------------
  // Rails: the main deck's edges, the poop's, round the house's open
  // decks and the wheelhouse's top; both sides of the catwalk.
  const rk = railKit(1.8);
  rk.edgeRun(deckFrom, FC_X - 0.2, zMain, (x) => edge(x) - 0.1);
  rk.edgeRun(stern + 0.6, HOUSE_FRONT - 0.1, zPoop, (x) => edge(x) - 0.1);
  rk.edgeRun(
    LOW_AFT + 0.1,
    HOUSE_FRONT - 0.1,
    zLow,
    (x) => edge(x) - LOW_INSET - 0.1
  );
  rk.acrossRun(LOW_AFT + 0.1, zLow, edge(LOW_AFT) - LOW_INSET - 0.1);
  rk.edgeRun(
    UPPER_AFT + 0.1,
    WHEELHOUSE_AFT - 0.1,
    zBridge,
    () => UPPER_HW - 0.1
  );
  rk.acrossRun(UPPER_AFT + 0.1, zBridge, UPPER_HW - 0.1);
  rk.edgeRun(
    WHEELHOUSE_AFT + 0.1,
    wheelFront - 0.1,
    zWheel,
    () => UPPER_HW - 0.1
  );
  rk.acrossRun(wheelFront - 0.1, zWheel, UPPER_HW - 0.1);
  rk.acrossRun(WHEELHOUSE_AFT + 0.1, zWheel, UPPER_HW - 0.1);
  rk.edgeRun(deckFrom, deckTo, zCat, () => CATWALK_HW - 0.04);
  const rails = rk.rails;

  // -------------------------------------------------------------------------
  // Wires: the foremast's stays to the forecastle, the radar mast's
  // aerials (high only, as every ship's rigging).
  const wires: Wire[] = [];
  for (const s of SIDES)
    wires.push({
      a: [foreX, 0, zFc + 10.5],
      b: [foreX - 3.0, s * (edge(foreX - 3.0) - 0.5), zFc + 1.1],
      kind: "rig",
    });
  wires.push({
    a: [radarX, 0, zWheel + 8.2],
    b: [-66.6, 0, zBridge + 6.2],
    kind: "aerial",
  });

  // -------------------------------------------------------------------------
  // Under water: one propeller in its aperture, a spade rudder under her
  // counter; the bow thruster's tunnel; anchors in both bows.
  const prop: Propeller = {
    hub: [-74.6, 0, 3.3],
    radius: 2.5,
    blades: 4,
    phase: Math.PI / 5,
  };
  const lead = -75.9;
  const chord = 3.2;
  const trail = lead - chord;
  const rudder: ShipRecipe["rudder"] = {
    outline: [
      [lead, 0.9],
      [trail + 0.5, 0.9],
      [trail, 1.6],
      [trail, 6.6],
      [trail + 0.5, 7.2],
      [lead, 7.2],
    ],
    thickness: 0.55,
    taper: { lead: 0.6, trail: 0.16 },
    centre: [lead - chord / 2, 0, 4.0],
    stock: { x: lead - 0.9, z0: 6.8, z1: 9.6, r: 0.3 },
    posts: [],
  };
  const anchors = bowAnchors(hull, 71.4, zMain - 1.5, 2.6);

  // -------------------------------------------------------------------------
  // Her name: on both bows by the forecastle, across her transom.
  const bowNameX = 62.0;
  const names: NameBoard[] = [
    ...(["port", "starboard"] as const).map((side): NameBoard => ({
      where: "bow",
      x: bowNameX,
      z: zMain - 0.95,
      side,
      width: 11.5,
      height: 1.5,
      // Rows up the board, so the letters follow her flare.
      rows: 4,
    })),
    {
      where: "stern",
      x: stern,
      z: zMain - 1.4,
      side: "aft",
      width: 8.6,
      height: 0.95,
      uv: NAME_STERN_UV,
      rows: 3,
    },
  ];

  const staffs = [
    {
      foot: [stem - 0.8, 0, zFc] as V3,
      top: [stem - 0.5, 0, zFc + 5] as V3,
    },
    {
      foot: [stern + 0.9, 0, zPoop] as V3,
      top: [stern + 0.4, 0, zPoop + 6] as V3,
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
    masts,
    boats,
    davits: [],
    lights,
    vents: [],
    benches: [],
    bollards,
    capstans: [],
    cranes: [],
    hatches: [],
    rails,
    wires,
    funnelGuys: funnels.map(() => []),
    propellers: [prop],
    rudder,
    bossings: [],
    anchors,
    names,
    paint: ASPHALT_PAINT,
    // The forecastle bulwark's ends in her topsides' colour follow a fun
    // paint.
    paintedBoxes: true,
    blocks,
    boxes,
    drums,
    ledgeDecks: ["Main", "Tank top"],
    staffs,
    slides,
    radomes,
    canisters,
    // A little fuller than her data's, to cover the seam where her
    // sections leave it.
    bulb: {
      ...ASPHALT_BULB,
      b: ASPHALT_BULB.b * 1.03,
      c: ASPHALT_BULB.c * 1.03,
    },
    thrusters: [{ x: 67.5, z: 4.4, r: 1.05 }],
  };
}
