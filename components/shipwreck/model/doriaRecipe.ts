import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { gravityDavits } from "./gravityDavits";
import { createHullSurface } from "./hullSurface";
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
  type Propeller,
  type RailRun,
  type RigPart,
  type ShipLayout,
  type ShipPaint,
  type ShipRecipe,
  type V3,
  type Wire,
} from "./titanicRecipe";

/**
 * SS Andrea Doria's details on the night of 25 July 1956 (spec R8, R13):
 * the Italian Line's flagship, a 1950s liner with a raked stem and a
 * cruiser stern. Her black hull with a thin white line and a white top
 * strake forward carrying her name; the white superstructure in three
 * tiers over the hull, rounded at their fronts and stepping down in
 * terraces aft to her three pools (one per class); the long glazed
 * promenade under her sixteen steel lifeboats in gravity davits; one big
 * funnel (a thin black cap with fins, a wide red band, thin white and
 * green lines, white below); the tall mast over the bridge with its
 * radar; a short foremast between two pairs of kingposts and their
 * derricks on the foredeck; twin screws. Pure data and placement maths,
 * like `empressRecipe.ts`; `buildShip.ts` turns it into geometry.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel at
 * midships. Her decks (`spec.decks`): Sun, Boat, Promenade, Upper (the top
 * of the hull), Foyer, A, B, C, D, Tank top.
 *
 * Every tier's ends are her data's superstructure boxes and every deck her
 * data's height, so the model moves with the data; the funnel stands where
 * the data puts it. The rest (boats, masts, kingposts, pools, the bridge)
 * is ours from her photographs (README, "The Andrea Doria").
 */

const FT = 0.3048;
const TO_RAD = Math.PI / 180;
/** Paint (sRGB), as `COLORS` in buildShip.ts (kept free of three.js here). */
const WHITE = 0xe8e4d8;
const ROOF = 0xb4b2aa;
/** Her masts, kingposts and derricks: white (her photographs). */
const MAST = 0xe2ded4;
/** Her black hull, and its paint over the bottom (ours: a dark red). */
export const DORIA_BLACK = 0x141416;
const RED_BOTTOM = 0x6e2a22;
/** Her later white hull (her line's from 1966; the README's paints). */
export const DORIA_WHITE_HULL = 0xeeeeea;
/** Her funnel: white, the Italian Line's red band and green line. */
export const DORIA_FUNNEL = {
  white: 0xf2f2ee,
  cap: 0x141416,
  red: 0xc4232b,
  green: 0x1f7a3a,
} as const;
/** The pools' water and the deck chairs. */
export const DORIA_POOL_WATER = 0x2f86b8;
const POOL = DORIA_POOL_WATER;
const POOL_EDGE = 0x8fc7dc;
const CHAIR = 0x2f5f8a;
/** The foredeck's painted steel (ours) and the hatch tarpaulins. */
const FOREDECK = 0x5d5f5a;
const TARP = 0x4d5a4a;
const SCANNER = 0x2a2b2e;

/**
 * Her sixteen steel lifeboats, eight a side in gravity davits on the Boat
 * Deck [WP-AD] [PBS]; their size is ours (32 by 11 ft). Numbered from
 * forward, odd to starboard, even to port; `index` the order forward to
 * aft, starboard first (so the starboard boats are the even indices). On
 * the night the starboard (low-side) boats went down and the port boats
 * could not be lowered [WP-AD] [PBS]: the scene lowers them by index
 * (`TitanicHandles.boats`).
 */
export const DORIA_BOAT_COUNT = 16;
const BOAT = { length: 32 * FT, beam: 11 * FT, depth: 4 * FT };
/** Fore-and-aft spacing of her boats (ours). */
const BOAT_STEP = 10.6;

/** The tiers' insets from her side (ours, her photographs). */
const PROM_INSET = 0.6;
const SUN_INSET = 4.6;
/** The tiers' rounded fronts and after ends in plan, m (ours). */
const ROUND = {
  upperAft: 7,
  promFwd: 8,
  promAft: 6,
  sunFwd: 4,
  sunAft: 4,
} as const;
/** Her funnel's oval, its band heights (m), its fins (ours). */
const FUNNEL = {
  semiA: 7.4,
  semiB: 4.3,
  cap: 0.7,
  red: 2.2,
  white: 0.4,
  green: 0.6,
} as const;
/** The bulwark round her bow on the forecastle deck (ours). */
const BULWARK_H = 1.1;
const BULWARK_RUN = 16;
/** The thin white line along her hull, this far under the Upper Deck. */
export const DORIA_LINE_DROP = 2.9;

/** Her three pools (one per class) on the terraces aft (ours, plan). */
interface DoriaPool {
  id: "first" | "cabin" | "tourist";
  deck: string;
  x: number;
  /** Length and breadth of the water. */
  size: [number, number];
}

export function doriaRecipe(
  spec: ShipSpec,
  livery: string = "italia-1956"
): ShipRecipe {
  // Her cruiser stern: round in plan over the stern post (the offsets'
  // run comes to a point up there).
  const hull = createHullSurface(spec);
  const deckByName = new Map(spec.decks.map((d, i) => [d.name, i]));
  const deckIndex = (name: string): number => {
    const i = deckByName.get(name);
    if (i === undefined) throw new Error(`no deck ${name}`);
    return i;
  };
  const deckZ = (name: string, x: number): number =>
    spec.decks[deckIndex(name)].z + (spec.sheerZ(x) - spec.depth);
  const edge = (x: number): number => hull.topHalfBreadth(x);
  const Up = (x: number) => deckZ("Upper", x);
  const Pr = (x: number) => deckZ("Promenade", x);
  const Bt = (x: number) => deckZ("Boat", x);
  const Sn = (x: number) => deckZ("Sun", x);
  const hU = Pr(0) - Up(0);
  const hP = Bt(0) - Pr(0);
  const hS = Sn(0) - Bt(0);
  const sides: (1 | -1)[] = [1, -1];

  // Her data's boxes: the Promenade Deck's house, the Boat Deck's, the
  // Sun Deck's.
  const [upperBox, promBox, sunBox] = spec.superstructure;
  const stem = hull.xMax;
  const stern = hull.xMin;
  const U0 = upperBox.fromX;
  const P0 = promBox.fromX;
  const P1 = promBox.toX;
  const S0 = sunBox.fromX;
  const S1 = sunBox.toX;
  const funnelX = spec.funnels[0].x;

  /** A tier's half-breadth at x: inset from her side, rounded at its ends. */
  function tierHalf(
    x: number,
    x0: number,
    x1: number,
    inset: number,
    rf: number,
    ra: number
  ): number {
    const w = Math.max(0, edge(x) - inset);
    if (ra > 0 && x < x0 + ra) {
      const t = Math.min(1, (x0 + ra - x) / ra);
      return w * Math.sqrt(Math.max(0, 1 - t * t));
    }
    if (rf > 0 && x > x1 - rf) {
      const t = Math.min(1, (x - (x1 - rf)) / rf);
      return w * Math.sqrt(Math.max(0, 1 - t * t));
    }
    return w;
  }
  // The Upper Deck's tier runs on to the stem as her forecastle (R8: her
  // white top strake forward is this tier, flush with her side).
  const upperHalf = (x: number) => tierHalf(x, U0, stem, 0, 0, ROUND.upperAft);
  const promHalf = (x: number) =>
    tierHalf(x, P0, P1, PROM_INSET, ROUND.promFwd, ROUND.promAft);
  const sunHalf = (x: number) =>
    tierHalf(x, S0, S1, SUN_INSET, ROUND.sunFwd, ROUND.sunAft);

  /** The wheelhouse on the Sun Deck's forward end, the mast abaft it. */
  const WH1 = S1 - ROUND.sunFwd + 0.6;
  const WH0 = WH1 - 7;
  const WH_HW = 6.2;
  const WH_H = 2.6;
  const mainX = WH0 - 2.2;
  /**
   * The forecastle deck (the tier's roof forward of the promenade): two
   * kingposts on the centre line, the thin foremast between them, three
   * hatches (her photographs; places ours).
   */
  const kingFwdX = stem - 19;
  const kingAftX = P1 + 5;
  const foreX = kingFwdX - (kingFwdX - kingAftX) * 0.46;
  const anchorX = stem - 7.5;
  // Her name on the white top strake, under the forward kingpost.
  const nameX = stem - 26;
  const white = livery === "italia-white";

  const paint: ShipPaint = {
    // Her funnel's white and its black cap (the data's `funnelPaint` shows
    // the red band as the top, for the paint tray).
    funnel: DORIA_FUNNEL.white,
    funnelTop: DORIA_FUNNEL.cap,
    // The thin white line along her black hull; none on the white hull.
    sheerLine: white ? null : 0xeeeeea,
    name: "ANDREA DORIA",
    mast: MAST,
    ventLining: 0x2a2a2c,
    // Registered at Genoa (her line's home port) [WP-AD].
    port: "GENOVA",
    // Black capitals on the white strake forward (her photographs); gold
    // on the counter (ours), read on either hull.
    letters: { bow: 0x18191b, stern: 0xc9a03a, font: "sans" },
    // The strake her bow names sit on (the Upper Deck's white tier).
    nameGround: WHITE,
    hull: {
      topsides: white ? DORIA_WHITE_HULL : DORIA_BLACK,
      bottom: RED_BOTTOM,
      // A welded hull: her seams faint.
      relief: 0.45,
    },
  };

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: P1,
    poopTo: U0,
    bridgeDeckFrom: U0,
    bridgeDeckTo: stem,
    boatDeckFrom: P0,
    boatDeckTo: P1,
    promenadeEnclosedFrom: P0,
    aHouseInset: PROM_INSET,
    // The paint line at her 9.1 m draught on the night (spec.draught).
    loadWaterline: spec.draught,
    bootTop: 0,
  };

  // -------------------------------------------------------------------------
  // Tiers. Over the black hull the Upper Deck's tier, flush with her side
  // from the first terrace aft to the stem (her white top strake, her
  // forecastle forward of the promenade, a bulwark round the bow); the
  // glazed promenade set in a little over it; the Sun Deck's house set in
  // between the boats. Rounded at their fronts, stepping down aft in
  // terraces round her stern.
  const forecastleFrom = P1 + 1;
  // Her stem's rake at the top of the hull, carried on up through the
  // forecastle and the bow's bulwark (the blocks lean forward at the stem).
  const stemAt = (z: number): number => {
    let x = stem;
    while (x > stem - 12 && hull.halfBreadth(x, z) < 0.05) x -= 0.05;
    return x;
  };
  const zt = hull.zTop(stem) - 0.3;
  const rake = (stemAt(zt) - stemAt(zt - 3)) / 3;
  const STEM_OVER = 7;
  const blocks: Block[] = [
    {
      id: "aft-deck",
      x0: stern,
      x1: U0 + 2,
      deck: "Upper",
      h: 0.02,
      wall: "white",
      roof: "pine",
      ends: false,
    },
    {
      id: "aft-bulwark",
      x0: stern,
      x1: U0 + 2,
      deck: "Upper",
      h: 1.05,
      strip: 0.2,
      wall: "white",
      roof: "paint",
      roofColor: WHITE,
      ends: false,
    },
    {
      id: "upper-house",
      x0: U0,
      x1: forecastleFrom,
      deck: "Upper",
      h: hU,
      wall: "white",
      roof: "pine",
      roundAft: ROUND.upperAft,
      ends: false,
    },
    {
      id: "forecastle",
      x0: forecastleFrom,
      x1: stem - 0.02,
      deck: "Upper",
      h: hU,
      wall: "white",
      roof: "paint",
      roofColor: FOREDECK,
      ends: false,
      rakeFwd: { lean: rake * hU, over: STEM_OVER },
    },
    {
      id: "fore-bulwark",
      x0: stem - BULWARK_RUN,
      x1: stem - 0.02,
      deck: "Promenade",
      h: BULWARK_H,
      strip: 0.22,
      wall: "white",
      roof: "paint",
      roofColor: WHITE,
      ends: false,
      rakeFwd: { foot: rake * hU, lean: rake * BULWARK_H, over: STEM_OVER },
    },
    {
      id: "prom-house",
      x0: P0,
      x1: P1,
      deck: "Promenade",
      h: hP,
      inset: PROM_INSET,
      wall: "white",
      roof: "pine",
      roundFwd: ROUND.promFwd,
      roundAft: ROUND.promAft,
    },
    {
      id: "sun-house",
      x0: S0,
      x1: S1,
      deck: "Boat",
      h: hS,
      inset: SUN_INSET,
      wall: "white",
      roof: "pine",
      roundFwd: ROUND.sunFwd,
      roundAft: ROUND.sunAft,
    },
  ];

  // -------------------------------------------------------------------------
  // Houses on the Sun Deck: the wheelhouse and chart room forward, the
  // funnel's casing, a deckhouse abaft it (ours).
  function house(
    id: string,
    x0: number,
    x1: number,
    hw: number,
    h: number,
    base: (x: number) => number
  ): House {
    return {
      id,
      x0,
      x1,
      y0: -hw,
      y1: hw,
      z0: base(x0),
      z1: base(x1),
      h,
      roof: "flat",
    };
  }
  const houses: House[] = [
    house("wheelhouse", WH0, WH1, WH_HW, WH_H, Sn),
    house(
      "funnel-casing",
      funnelX - FUNNEL.semiA - 1.2,
      funnelX + FUNNEL.semiA + 0.8,
      FUNNEL.semiB + 1.1,
      1.0,
      Sn
    ),
    house("sun-deckhouse", S0 + 5, funnelX - FUNNEL.semiA - 4, 5.2, 2.4, Sn),
  ];

  // -------------------------------------------------------------------------
  // The funnel (R13): white, a thin black cap with fins either side, a
  // wide red band, thin white and green lines under it; a little rake.
  const fs = spec.funnels[0];
  const H = fs.topZ - fs.baseZ;
  const redTo = H - FUNNEL.cap;
  const redFrom = redTo - FUNNEL.red;
  const greenTo = redFrom - FUNNEL.white;
  const greenFrom = greenTo - FUNNEL.green;
  const funnels: FunnelRecipe[] = [
    {
      index: 0,
      x: fs.x,
      baseZ: fs.baseZ,
      topZ: fs.topZ,
      dummy: fs.dummy,
      semiA: FUNNEL.semiA,
      semiB: FUNNEL.semiB,
      rake: 4 * TO_RAD,
      taper: 0.88,
      blackTop: FUNNEL.cap,
      bands: [],
      stripes: [
        {
          from: greenFrom / H,
          to: greenTo / H,
          color: DORIA_FUNNEL.green,
          realOnly: true,
        },
        {
          from: redFrom / H,
          to: redTo / H,
          color: DORIA_FUNNEL.red,
          realOnly: true,
        },
      ],
      wing: { span: 1.1, chord: 3.8, thick: 0.45 },
      pipes: [{ y: 0, r: 0.22 }],
      hasWhistle: true,
    },
  ];

  // -------------------------------------------------------------------------
  // Masts: the thin foremast on the forecastle between the kingposts, the
  // tall mast over the bridge (with the radar that saw the Stockholm).
  const masts: MastRecipe[] = [
    {
      id: "fore",
      x: foreX,
      baseZ: Pr(foreX),
      topZ: Pr(foreX) + 17,
      r0: 0.3,
      r1: 0.1,
      rake: 3 * TO_RAD,
    },
    {
      id: "main",
      x: mainX,
      baseZ: Sn(mainX),
      topZ: 52,
      r0: 0.5,
      r1: 0.14,
      rake: 3 * TO_RAD,
    },
  ];
  const mastAt = (m: MastRecipe, z: number): V3 => [
    m.x - Math.tan(m.rake) * (z - m.baseZ),
    0,
    z,
  ];
  const [fore, main] = masts;

  // -------------------------------------------------------------------------
  // Kingposts and derricks (fixed rig parts: round posts in her mast
  // paint, no draws of their own), on the forecastle's centre line: the
  // forward one's derricks topped up over the hatch ahead of it, the after
  // one's stowed low, reaching forward (her photographs).
  const rig: RigPart[] = [];
  const derrickHeads: { foot: V3; head: V3 }[] = [];
  for (const [kx, len, pitchDeg, height, id] of [
    [kingFwdX, 7, 26, 9.5, "fwd"],
    [kingAftX, 8.5, 7, 9, "aft"],
  ] as const) {
    const z0 = Pr(kx);
    const top: V3 = [kx, 0, z0 + height];
    const spars: RigPart["spars"] = [
      { a: [kx, 0, z0], b: top, r0: 0.42, r1: 0.3, paint: "mast" },
      // The cap on its head (a ventilator's, as hers).
      {
        a: [kx, 0, top[2]],
        b: [kx, 0, top[2] + 0.6],
        r0: 0.48,
        r1: 0.48,
        paint: "mast",
      },
    ];
    const boxes: RigPart["boxes"] = [
      // The crosstree its topping lifts hang from.
      {
        c: [kx, 0, top[2] - 1.2],
        size: [0.35, 3.2, 0.3],
        paint: "mast",
      },
    ];
    for (const s of sides) {
      const p = pitchDeg * TO_RAD;
      const heel: V3 = [kx + 0.45, s * 0.55, z0 + 1.5];
      const head: V3 = [
        heel[0] + len * Math.cos(p),
        s * 0.9,
        heel[2] + len * Math.sin(p),
      ];
      spars.push({ a: heel, b: head, r0: 0.17, r1: 0.1, paint: "mast" });
      derrickHeads.push({ foot: [kx, s * 1.5, top[2] - 1.2], head });
      // A winch either side of the post's foot (high and medium only).
      boxes.push({
        c: [kx - 1.5, s * 1.4, z0 + 0.45],
        size: [1.1, 1.2, 0.9],
        paint: 0x3a3c3e,
        lod: 1,
      });
    }
    rig.push({
      id: `kingpost-${id}`,
      pivot: [kx, 0, z0],
      spars,
      boxes,
      fixed: true,
    });
  }

  // -------------------------------------------------------------------------
  // Boats: eight a side on the Boat Deck from just forward of the funnel,
  // stowed in gravity davits: each davit an arm rising from its foot
  // inboard of the boat and curving out over her outboard gunwale (drawn
  // as a fixed rig part, white; the recipe's own `davits` stay empty).
  const boatAft = P0 + 0.6 + BOAT.length / 2;
  const perSide = DORIA_BOAT_COUNT / 2;
  const boats: BoatRecipe[] = [];
  for (let k = 0; k < perSide; k += 1) {
    const x = boatAft + BOAT_STEP * (perSide - 1 - k);
    for (const side of ["starboard", "port"] as const) {
      const s = side === "port" ? 1 : -1;
      const e = edge(x) - PROM_INSET;
      boats.push({
        index: boats.length,
        label: String(2 * k + (side === "starboard" ? 1 : 2)),
        kind: "lifeboat",
        side,
        x,
        y: s * (e - BOAT.beam / 2 - 0.25),
        z: Bt(x) + 0.75,
        ...BOAT,
        hasDavits: true,
        edgeY: s * (e - 0.15),
        deckZ: Bt(x),
      });
    }
  }
  const davits: DavitRecipe[] = [];
  rig.push(gravityDavits(boats, WHITE));

  // -------------------------------------------------------------------------
  // Lights.
  const lights: LightSpot[] = [];
  let serial = 0;
  const seed = () => hash01(serial++, 1956);
  const dSun = deckIndex("Sun");
  const dBoat = deckIndex("Boat");
  const dProm = deckIndex("Promenade");
  const dUpper = deckIndex("Upper");
  const dFoyer = deckIndex("Foyer");
  const dA = deckIndex("A");

  function hullPort(x: number, z: number, s: 1 | -1, deck: number): void {
    const hb = hull.halfBreadth(x, z);
    if (hb < 1.2) return;
    const d = 0.25;
    const hx =
      (hull.halfBreadth(x + d, z) - hull.halfBreadth(x - d, z)) / (2 * d);
    const hz =
      (hull.halfBreadth(x, z + d) - hull.halfBreadth(x, z - d)) / (2 * d);
    const n = normalize([-hx, s, -hz]);
    lights.push({
      kind: "porthole",
      p: [x + n[0] * 0.03, s * hb + n[1] * 0.03, z + n[2] * 0.03],
      n,
      w: 0.42,
      h: 0.42,
      deck,
      seed: seed(),
    });
  }
  /** A pane in a tier's side wall, whose half-breadth is `half(x)`. */
  function tierLight(
    kind: LightSpot["kind"],
    x: number,
    z: number,
    s: 1 | -1,
    half: (x: number) => number,
    w: number,
    h: number,
    deck: number
  ): void {
    const e = half(x);
    if (e < 1.5) return;
    const d = 0.4;
    const slope = (half(x + d) - half(x - d)) / (2 * d);
    const n = normalize([-slope, s, 0]);
    lights.push({
      kind,
      p: [x + n[0] * 0.03, s * e + n[1] * 0.03, z],
      n,
      w,
      h,
      deck,
      seed: seed(),
    });
  }
  function wallLight(
    kind: LightSpot["kind"],
    p: V3,
    n: V3,
    w: number,
    h: number,
    deck: number
  ): void {
    lights.push({
      kind,
      p: [p[0] + n[0] * 0.03, p[1] + n[1] * 0.03, p[2] + n[2] * 0.03],
      n,
      w,
      h,
      deck,
      seed: seed(),
    });
  }
  function row(
    x0: number,
    x1: number,
    step: number,
    gap: number,
    rowId: number,
    at: (x: number) => void
  ): void {
    const n = Math.floor((x1 - x0) / step);
    for (let i = 0; i <= n; i += 1) {
      if (hash01(i, rowId) < gap) continue;
      at(x0 + i * step);
    }
  }
  /**
   * Windows round a tier's rounded end (`x1`, rounded over `R`, `W` its
   * half-breadth where the rounding starts), facing out of the curve.
   */
  function roundEnd(
    x1: number,
    R: number,
    W: number,
    fwd: 1 | -1,
    z: number,
    w: number,
    h: number,
    deck: number,
    count: number
  ): void {
    const xc = x1 - fwd * R;
    for (let i = 0; i < count; i += 1) {
      const phi = -Math.PI / 2 + (Math.PI * (i + 0.5)) / count;
      const c = Math.cos(phi);
      const sn = Math.sin(phi);
      const n = normalize([(fwd * c) / R, sn / W, 0]);
      wallLight("window", [xc + fwd * R * c, W * sn, z], n, w, h, deck);
    }
  }

  // The hull's portholes: the Foyer Deck's over the white line and A
  // Deck's under it, end to end.
  for (const s of sides) {
    const k = s > 0 ? 0 : 1;
    for (const [over, deckName, deck, rowId] of [
      [1.35, "Foyer", dFoyer, 1],
      [1.35, "A", dA, 3],
    ] as const)
      row(stern + 7, stem - 9, 1.7, 0.1, rowId + k, (x) => {
        if (Math.abs(x - anchorX) < 3.5) return;
        hullPort(x, deckZ(deckName, x) + over, s, deck);
      });
  }
  const upperFlat0 = U0 + ROUND.upperAft;
  const promFlat0 = P0 + ROUND.promAft;
  const promFlat1 = P1 - ROUND.promFwd;
  const sunFlat0 = S0 + ROUND.sunAft;
  const sunFlat1 = S1 - ROUND.sunFwd;
  for (const s of sides) {
    const k = s > 0 ? 0 : 1;
    // The Upper Deck's tier: cabin windows, close set, to the
    // promenade's front; portholes on along the forecastle, clear of her
    // name.
    row(upperFlat0 + 0.6, P1, 1.75, 0.08, 20 + k, (x) =>
      tierLight("window", x, Up(x) + 1.5, s, upperHalf, 0.9, 0.8, dUpper)
    );
    row(P1 + 1.8, stem - 5, 1.9, 0.15, 24 + k, (x) => {
      if (Math.abs(x - nameX) < 7.5) return;
      tierLight("porthole", x, Up(x) + 1.55, s, upperHalf, 0.42, 0.42, dUpper);
    });
    // The glazed promenade: big panes, end to end.
    row(promFlat0 + 0.5, promFlat1 - 0.5, 2.0, 0, 30 + k, (x) =>
      tierLight("window", x, Pr(x) + 1.45, s, promHalf, 1.65, 1.35, dProm)
    );
    // The Sun Deck's house.
    row(sunFlat0 + 0.5, sunFlat1 - 0.5, 2.2, 0.12, 40 + k, (x) =>
      tierLight("window", x, Bt(x) + 1.45, s, sunHalf, 1.0, 0.9, dBoat)
    );
  }
  // Round the tiers' fronts and after ends.
  roundEnd(
    U0,
    ROUND.upperAft,
    upperHalf(upperFlat0),
    -1,
    Up(U0) + 1.5,
    0.9,
    0.8,
    dUpper,
    11
  );
  roundEnd(
    P1,
    ROUND.promFwd,
    promHalf(promFlat1),
    1,
    Pr(P1) + 1.45,
    1.5,
    1.35,
    dProm,
    11
  );
  roundEnd(
    P0,
    ROUND.promAft,
    promHalf(promFlat0),
    -1,
    Pr(P0) + 1.45,
    1.5,
    1.35,
    dProm,
    9
  );
  roundEnd(
    S1,
    ROUND.sunFwd,
    sunHalf(sunFlat1),
    1,
    Bt(S1) + 1.45,
    1.0,
    0.9,
    dBoat,
    7
  );
  roundEnd(
    S0,
    ROUND.sunAft,
    sunHalf(sunFlat0),
    -1,
    Bt(S0) + 1.45,
    1.0,
    0.9,
    dBoat,
    7
  );
  // The wheelhouse's front: a row of panes across; its sides.
  for (let y = -WH_HW + 0.8; y <= WH_HW - 0.79; y += 1.1)
    wallLight("window", [WH1, y, Sn(WH1) + 1.65], [1, 0, 0], 0.85, 0.8, dSun);
  for (const [y, ny] of [
    [WH_HW, 1],
    [-WH_HW, -1],
  ] as const)
    for (let x = WH0 + 1; x <= WH1 - 0.9; x += 1.6)
      wallLight("window", [x, y, Sn(x) + 1.6], [0, ny, 0], 0.8, 0.7, dSun);
  const dh = houses[2];
  for (const [y, ny] of [
    [dh.y1, 1],
    [dh.y0, -1],
  ] as const)
    for (let x = dh.x0 + 1; x <= dh.x1 - 0.9; x += 2)
      wallLight("window", [x, y, Sn(x) + 1.45], [0, ny, 0], 0.8, 0.7, dSun);

  // -------------------------------------------------------------------------
  // Ventilators: low cowls on the foredeck, drums round the funnel's
  // casing and on the terraces.
  const vents: Placement[] = [];
  const drums: Placement[] = [];
  for (const s of sides) {
    vents.push({
      p: [P1 + 2.5, s * 5.5, Pr(P1 + 2.5)],
      yaw: s * 0.75 * Math.PI,
      scale: 0.9,
    });
    vents.push({
      p: [stem - 11, s * 3.6, Pr(stem - 11)],
      yaw: 0,
      scale: 0.75,
    });
    for (const dx of [-FUNNEL.semiA - 3, FUNNEL.semiA + 2.5])
      drums.push({
        p: [funnelX + dx, s * 5.6, Sn(funnelX + dx)],
        yaw: 0,
        scale: 0.95,
      });
    drums.push({ p: [P0 + 3, s * 4.5, Bt(P0 + 3)], yaw: 0, scale: 0.8 });
  }

  // Deck chairs and benches on the terraces round the pools.
  const benches: Placement[] = [];
  const pools: DoriaPool[] = [
    { id: "first", deck: "Boat", x: (P0 + S0) / 2 + 1, size: [9, 5.5] },
    { id: "cabin", deck: "Promenade", x: (U0 + P0) / 2, size: [7, 5] },
    { id: "tourist", deck: "Upper", x: U0 - 8, size: [6.5, 4.5] },
  ];
  for (const p of pools)
    for (const s of sides)
      for (const dx of [-p.size[0] / 2 - 1.5, p.size[0] / 2 + 1.5])
        benches.push({
          p: [p.x + dx, s * (p.size[1] / 2 + 1.6), deckZ(p.deck, p.x + dx)],
          yaw: s > 0 ? Math.PI : 0,
          scale: 1,
        });

  const bollards: Placement[] = [];
  for (const s of sides) {
    for (const x of [stem - 4.5, stem - 9.5, P1 + 3])
      bollards.push({
        p: [x, s * (edge(x) - 0.9), Pr(x)],
        yaw: 0,
        scale: 1.1,
      });
    for (const x of [stern + 3, stern + 7])
      bollards.push({ p: [x, s * (edge(x) - 0.9), Up(x)], yaw: 0, scale: 1 });
  }
  // The windlass and capstans on the foredeck, the stern capstans.
  const capstans: Placement[] = [];
  for (const s of sides) {
    capstans.push({
      p: [stem - 6.5, s * 1.4, Pr(stem - 6.5)],
      yaw: 0,
      scale: 1.2,
    });
    capstans.push({
      p: [stern + 4.5, s * 1.8, Up(stern + 4.5)],
      yaw: 0,
      scale: 0.9,
    });
  }
  // Hatches (ours): ahead of the forward kingpost, between it and the
  // foremast, and between the foremast and the after kingpost.
  const hatch = (x0: number, x1: number, hw: number): Hatch => ({
    x0,
    x1,
    hw,
    z: Pr((x0 + x1) / 2),
    h: 0.8,
    color: TARP,
  });
  const hatches: Hatch[] = [
    hatch(kingFwdX + 2.2, kingFwdX + 6.6, 2.5),
    hatch(foreX + 1.6, kingFwdX - 2.4, 2.8),
    hatch(kingAftX + 2.6, foreX - 1.6, 2.8),
  ];

  // -------------------------------------------------------------------------
  // Painted boxes: the bridge wings, the radar, the pools, deck chairs, the
  // tiers' rails' stanchions and the promenade's mullions.
  const boxes: BoxPart[] = [];
  {
    // Bridge wings out to her sides at the wheelhouse front, open cabs at
    // their ends, struts down to the Boat Deck.
    const x = WH1 - 1.2;
    const z = Sn(x);
    const e = edge(x) + 0.3;
    boxes.push({
      c: [x, 0, z + 0.12],
      size: [2.0, 2 * e, 0.24],
      color: WHITE,
    });
    for (const s of sides) {
      boxes.push({
        c: [x + 0.85, s * (WH_HW + (e - WH_HW) / 2), z + 0.65],
        size: [0.15, e - WH_HW, 1.1],
        color: WHITE,
      });
      boxes.push({
        c: [x, s * (e - 0.9), z + 1.3],
        size: [1.8, 1.8, 2.2],
        color: WHITE,
      });
      boxes.push({
        c: [x, s * (e - 0.9), z + 2.45],
        size: [2.0, 2.0, 0.12],
        color: ROOF,
      });
      boxes.push({
        c: [x, s * (e - 0.6), (Bt(x) + z) / 2],
        size: [0.22, 0.22, z - Bt(x)],
        color: WHITE,
        lod: 1,
      });
    }
  }
  {
    // The radar scanner on a platform on the mast, over the bridge.
    const z = Sn(mainX) + 9;
    const [mx] = mastAt(main, z);
    boxes.push({ c: [mx, 0, z], size: [1.8, 2.4, 0.18], color: WHITE });
    boxes.push({
      c: [mx + 0.2, 0, z + 0.55],
      size: [0.4, 3.6, 0.45],
      color: SCANNER,
    });
    boxes.push({
      c: [mx + 0.2, 0, z + 0.2],
      size: [0.3, 0.3, 0.4],
      color: SCANNER,
    });
  }
  // The pools: a white coping, the blue water, a pale rim inside.
  for (const p of pools) {
    const z = deckZ(p.deck, p.x);
    boxes.push({
      c: [p.x, 0, z + 0.06],
      size: [p.size[0] + 1.4, p.size[1] + 1.4, 0.12],
      color: WHITE,
    });
    boxes.push({
      c: [p.x, 0, z + 0.1],
      size: [p.size[0] + 0.3, p.size[1] + 0.3, 0.1],
      color: POOL_EDGE,
    });
    boxes.push({
      c: [p.x, 0, z + 0.12],
      size: [p.size[0], p.size[1], 0.1],
      color: POOL,
    });
    // Deck chairs either side (high quality only).
    for (const s of sides)
      for (let i = -2; i <= 2; i += 1) {
        const x = p.x + i * 1.6;
        boxes.push({
          c: [
            x,
            s * Math.min(p.size[1] / 2 + 3.2, edge(x) - 1.2),
            deckZ(p.deck, x) + 0.25,
          ],
          size: [0.7, 1.8, 0.3],
          color: CHAIR,
          lod: 2,
        });
      }
  }
  // The promenade's mullions between its big panes (medium and high).
  for (const s of sides)
    row(promFlat0 + 1.5, promFlat1 - 1.5, 2.0, 0, 90, (x) => {
      const e = promHalf(x);
      boxes.push({
        c: [x, s * (e + 0.04), Pr(x) + hP / 2 - 0.15],
        size: [0.14, 0.08, hP - 0.6],
        color: WHITE,
        lod: 1,
      });
    });

  // -------------------------------------------------------------------------
  // Railings along every open deck edge: round the terraces aft, the
  // tiers' fronts, the Boat and Sun Decks.
  const rails: RailRun[] = [];
  function run(
    x0: number,
    x1: number,
    z: (x: number) => number,
    half: (x: number) => number
  ): void {
    for (const s of sides) {
      const pts: V3[] = [];
      const n = Math.max(2, Math.ceil((x1 - x0) / 1.4));
      for (let i = 0; i <= n; i += 1) {
        const x = x0 + ((x1 - x0) * i) / n;
        pts.push([x, s * Math.max(0, half(x) - 0.1), z(x)]);
      }
      rails.push({ points: pts });
    }
  }
  // The Promenade Deck's terrace aft, and the forecastle's edges abaft the
  // bow's bulwark (the Upper Deck tier's roof).
  run(U0 + 0.3, P0 + 1, Pr, upperHalf);
  run(P1 - 1, stem - BULWARK_RUN, Pr, upperHalf);
  // The Boat Deck: aft of the Sun house, round its terrace, and forward.
  run(P0 + 0.3, S0, Bt, promHalf);
  run(boats[0].x + BOAT.length / 2 + 0.6, P1 - 0.3, Bt, promHalf);
  // The Sun Deck round its edges.
  run(S0 + 0.3, S1 - 0.3, Sn, sunHalf);

  // -------------------------------------------------------------------------
  // Rigging: the forestay, the main mast's shrouds and stay, the aerial
  // between the mastheads, the derricks' topping lifts. Her funnel stands
  // unstayed (a welded funnel; ours).
  const wires: Wire[] = [];
  const top = (m: MastRecipe, below = 0.6) => mastAt(m, m.topZ - below);
  wires.push({
    a: top(fore, 1.5),
    b: [stem - 0.8, 0, Pr(stem - 0.8) + BULWARK_H],
    kind: "rig",
  });
  wires.push({
    a: top(main, 2),
    b: [foreX + 0.5, 0, Pr(foreX) + 13],
    kind: "rig",
  });
  for (const s of sides) {
    for (const dx of [-1.5, -3.2]) {
      const x = main.x + dx;
      wires.push({
        a: mastAt(main, main.baseZ + (main.topZ - main.baseZ) * 0.7),
        b: [x, s * (sunHalf(x) - 0.3), Sn(x) + 0.2],
        kind: "rig",
      });
    }
    wires.push({
      a: mastAt(fore, fore.baseZ + (fore.topZ - fore.baseZ) * 0.7),
      b: [fore.x - 1.2, s * (edge(fore.x) - 0.4), Pr(fore.x) + 1],
      kind: "rig",
    });
  }
  for (const { foot, head } of derrickHeads)
    wires.push({ a: foot, b: head, kind: "rig" });
  {
    const a = top(fore);
    const b = top(main);
    const sag = 1.6;
    const at = (t: number, y: number): V3 => [
      a[0] + (b[0] - a[0]) * t,
      y,
      a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t),
    ];
    for (const y of [-0.5, 0.5])
      for (let i = 0; i < 10; i += 1)
        wires.push({
          a: at(i / 10, y),
          b: at((i + 1) / 10, y),
          kind: "aerial",
        });
  }
  const funnelGuys: Wire[][] = funnels.map(() => []);

  // -------------------------------------------------------------------------
  // Under water: twin screws on open shafts (ours: four blades), one
  // rudder under the cruiser stern.
  const AP = -spec.lbp / 2;
  const hubX = AP + 6;
  const hubZ = 3.6;
  const propR = 2.6;
  const hubY = Math.max(4, hull.halfBreadth(hubX, hubZ) + propR + 0.4);
  const propellers: Propeller[] = [
    { hub: [hubX, hubY, hubZ], radius: propR, blades: 4, phase: 0.3 },
    { hub: [hubX, -hubY, hubZ], radius: propR, blades: 4, phase: 1.0 },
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
  const bossings = [1, -1].map((s) =>
    bossing(s * hubY, hubZ, hubX + 0.6, 0.9, 0.55)
  );
  const lead = AP - 0.4;
  const chord = 4.4;
  const trail = lead - chord;
  const corner = (
    cx: number,
    cz: number,
    r: number,
    a0: number,
    a1: number
  ): [number, number][] =>
    [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const a = a0 + (a1 - a0) * t;
      return [cx + r * Math.cos(a), cz + r * Math.sin(a)];
    });
  const rudder: ShipRecipe["rudder"] = {
    outline: [
      [lead, 1.0],
      ...corner(trail + 1.1, 2.1, 1.1, -Math.PI / 2, -Math.PI),
      ...corner(trail + 1.3, 7.6, 1.3, Math.PI, Math.PI / 2),
      [lead, 8.9],
    ],
    thickness: 0.6,
    taper: { lead: 0.6, trail: 0.16 },
    centre: [lead - chord / 2, 0, 5],
    stock: { x: lead, z0: 0.8, z1: 10.5, r: 0.32 },
  };

  const anchors = (["port", "starboard"] as const).map((side) => {
    const s = side === "port" ? 1 : -1;
    const z = spec.sheerZ(anchorX) - 1.6;
    return {
      p: [anchorX, s * hull.halfBreadth(anchorX, z), z] as V3,
      side,
      stockless: { size: 3.0 },
    };
  });

  // Her name on the white top strake forward, and on the counter with her
  // port.
  const names: NameBoard[] = [
    ...(["port", "starboard"] as const).map((side) => ({
      where: "bow" as const,
      x: nameX,
      z: Up(nameX) + hU / 2,
      side,
      width: 15,
      height: 1.5,
    })),
    {
      where: "stern",
      x: stern,
      z: spec.sheerZ(stern) - 1.6,
      side: "aft",
      width: 8,
      height: 1.4,
      rows: 4,
    },
  ];

  const jackX = stem + rake * hU - 1.2;
  const jack: V3 = [jackX, 0, Pr(stem) + 0.02];
  const ensign: V3 = [stern + 0.9, 0, Up(stern + 0.9) + 0.02];
  const staffs = [
    { foot: jack, top: [jack[0] + 0.4, 0, jack[2] + 6] as V3 },
    { foot: ensign, top: [ensign[0] - 0.7, 0, ensign[2] + 7] as V3 },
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
    benches,
    bollards,
    capstans,
    cranes: [],
    hatches,
    rails,
    wires,
    funnelGuys,
    propellers,
    rudder,
    bossings,
    anchors,
    names,
    paint,
    blocks,
    boxes,
    drums,
    rig,
    ledgeDecks: ["Upper", "Foyer", "A", "B", "C", "D"],
    staffs,
    sheerLineZ: (x) => spec.sheerZ(x) - DORIA_LINE_DROP,
  };
}
