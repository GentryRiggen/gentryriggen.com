import { MARY_SEA_GRAY, MARY_WAR_BOTTOM } from "@/lib/shipwreck/ships/mary";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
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
  type ShipLayout,
  type ShipPaint,
  type ShipRecipe,
  type V3,
  type Wire,
} from "./titanicRecipe";

/**
 * RMS Queen Mary's details (Cunard, 1936), from her particulars and her
 * photographs (README, "The Queen Mary"): a straight stem, less raked than
 * her sister's, a cruiser stern, no bulb; a raised forecastle and a well
 * deck forward of her houses; the long white tiers stepping up to her
 * rounded front with the bridge across it, and down in terraces aft; three
 * oval funnels, a little raked, guyed at their bands, each on a stepped
 * casing; two masts; a row of lifeboats along each side of the boat deck;
 * QUEEN MARY on her bows and LIVERPOOL on her counter. Built from her
 * sister's recipe (`elizabethRecipe.ts`, copied, never shared): the same
 * kit, her own forecastle, funnels, boats and paints. Pure data and
 * placement maths; `buildShip.ts` turns it into geometry.
 *
 * Every tier's ends are her data's boxes (`MARY_SUPERSTRUCTURE`) and her
 * funnels stand where the data puts them. What the data has no field for
 * (the forecastle, the masts, the boats, the funnels' plan, rake, bands and
 * guys, the windows) is a ruling from her photographs, each with its range
 * here and in the README.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel at
 * midships. Her decks (`spec.decks`): Sun, Boat, Promenade, Main (the top
 * of the hull), A … H, Tank top.
 */

/**
 * Her paints (`MARY_LIVERIES`): `grey-1942` (default, her story's): "Light
 * Sea Gray" hull, houses, funnels, masts and boats over a dark red bottom;
 * QUEEN MARY still on her bows in black letters (her May 1940 photograph in
 * grey shows it; no photograph in hand shows it painted out by 1942: ours,
 * kept). `cunard-1936`: a black hull over a red boot-topping, white
 * upperworks (the forecastle's white strake carrying QUEEN MARY in black),
 * Cunard red funnels with black tops and two thin black bands, buff masts.
 */
export type MaryLivery = "grey-1942" | "cunard-1936";

/** Paint (sRGB), kept free of three.js here (as `COLORS` in buildShip). */
const WHITE = 0xe8e4d8;
const ROOF = 0xb4b2aa;
const BLACK = 0x16171a;
/** Her masts in Cunard paint: buff (ours, from her colour photographs). */
const MAST_BUFF = 0xc2a06a;
/** Her wartime roofs: the grey a shade darker (ours). */
const GREY_ROOF = 0x84868a;
const TO_RAD = Math.PI / 180;

/** Cunard's: black over a red boot-topping, white above, Cunard red. */
export const MARY_CUNARD_PAINT: ShipPaint = {
  funnel: 0xcc5a28,
  funnelTop: BLACK,
  sheerLine: null,
  name: "QUEEN MARY",
  port: "LIVERPOOL",
  mast: MAST_BUFF,
  // Black capitals on the white forecastle strake (her photographs), white
  // on her black counter. The same lettering in grey (the name boards share
  // one texture across her paints): black on the grey bows (her 1940
  // photograph), white on the grey counter (ours).
  letters: { bow: BLACK, stern: 0xf2efe6, font: "serif" },
  nameGround: WHITE,
  hull: {
    topsides: BLACK,
    bottom: 0x7a2620,
    boot: 0xb3342b,
    relief: 0.7,
  },
};

/**
 * Wartime grey, 1942: Light Sea Gray everywhere above the dark red bottom
 * (no boot-topping band: the red runs to the paint line), the funnels'
 * tops grey too.
 */
export const MARY_GREY_PAINT: ShipPaint = {
  ...MARY_CUNARD_PAINT,
  funnel: MARY_SEA_GRAY,
  funnelTop: MARY_SEA_GRAY,
  mast: MARY_SEA_GRAY,
  nameGround: MARY_SEA_GRAY,
  walls: MARY_SEA_GRAY,
  // Her boats, davits and fittings grey too (her wartime photographs).
  fittings: MARY_SEA_GRAY,
  vent: MARY_SEA_GRAY,
  boat: { hull: MARY_SEA_GRAY, bottom: MARY_SEA_GRAY },
  hull: {
    topsides: MARY_SEA_GRAY,
    bottom: MARY_WAR_BOTTOM,
    boot: MARY_WAR_BOTTOM,
    relief: 0.8,
  },
};

/** The boot-topping: red from her paint line to just over her design
 *  draught (11.8 m): ours, 0.5–1 m. */
const PAINT_LINE = 11.0;
const BOOT_TOP = 0.8;

/**
 * Her funnels in plan and side (ours, from her photographs: no drawing
 * with their sizes was found): oval, about 13.6 by 9.2 m at the foot
 * (12–17 by 8–11 m: smaller than her sister's), narrowing to 0.92 of the
 * foot at the top, raked 2.5° aft (1.5–4°). The black top 4.5 m deep, a
 * quarter of the funnel (her Long Beach photograph: 4–5 m, deeper than her
 * sister's); Cunard's two thin black bands about 3.4 m apart under it
 * (fractions of the height from the foot), the guys made fast at the upper
 * one (her photographs: two bands show over her houses on each funnel).
 */
export const MARY_FUNNEL = {
  semiA: 6.8,
  semiB: 4.6,
  taper: 0.92,
  rakeDeg: 2.5,
  blackTop: 4.5,
  bands: [0.34, 0.54] as const,
  /** The stepped casing at each funnel's foot: this much wider all round
   *  and this high over the sun house's roof (ours, 1–2 m; 1–2 m). */
  casingOut: 1.4,
  casingH: 1.5,
};

/** Her raised forecastle: this long from her stem (ours, 34–46 m, from her
 *  photographs: about an eighth of her length) and one deck high. */
export const FORECASTLE_M = 40;
const FORECASTLE_H = 2.8;

/** The forecastle's breakwater: this far aft of her stem (ours, 18–26 m). */
export const BREAKWATER_AFT_M = 22;

/** Her cruiser stern drawn round in plan over this length (ours, 8–14 m). */
export const STERN_ROUND_M = 11;

/** Her lifeboats (ours: 24, 12 a side, 20–28; her photographs show a
 *  dozen along each side of the boat deck). */
export const MARY_BOATS_A_SIDE = 12;
const BOAT = { length: 10.0, beam: 3.3, depth: 1.3 };

export function maryRecipe(
  spec: ShipSpec,
  livery: string = "grey-1942"
): ShipRecipe {
  const grey = livery !== "cunard-1936";
  // Her offsets end in a flat transom (fine for the sim's volumes): drawn
  // round in plan over her last metres, a cruiser stern.
  const hull = createHullSurface(
    spec,
    undefined,
    undefined,
    undefined,
    STERN_ROUND_M
  );
  const paint = grey ? MARY_GREY_PAINT : MARY_CUNARD_PAINT;
  /** White upperworks in Cunard paint, grey in the war's. */
  const wallC = grey ? MARY_SEA_GRAY : WHITE;
  const roofC = grey ? GREY_ROOF : ROOF;
  const deckByName = new Map(spec.decks.map((d, i) => [d.name, i]));
  const deckIndex = (name: string): number => {
    const i = deckByName.get(name);
    if (i === undefined) throw new Error(`no deck ${name}`);
    return i;
  };
  const deckZ = (name: string, x: number): number =>
    spec.decks[deckIndex(name)].z + (spec.sheerZ(x) - spec.depth);
  const edge = (x: number): number => hull.topHalfBreadth(x);
  /** The top of her hull (the main deck) and the promenade deck over it. */
  const Top = (x: number) => deckZ("Main", x);
  const Prom = (x: number) => deckZ("Promenade", x);
  const Boat = (x: number) => deckZ("Boat", x);
  const Sun = (x: number) => deckZ("Sun", x);
  const hPB = Boat(0) - Top(0);
  const hBS = Sun(0) - Boat(0);
  const slab = 0.32;
  const SUN_HOUSE_H = 2.8;
  const sunRoof = (x: number) => Sun(x) + SUN_HOUSE_H;
  const sides: (1 | -1)[] = [1, -1];

  const box = (id: string) => {
    const b = spec.superstructure.find((s) => s.id === id);
    if (!b) throw new Error(`the Queen Mary has no box ${id}`);
    return b;
  };
  const promBox = box("promenade");
  const boatBox = box("boat");
  const sunBox = box("sun");
  const bridgeBox = box("bridge");
  const aftBox = box("aft");
  /** The superstructure's front and its after end on the promenade deck. */
  const F = promBox.toX;
  const A = promBox.fromX;
  const stem = hull.xMax;
  const stern = hull.xMin;
  /** The forecastle's breakwater (ours, from her photographs). */
  const wbX0 = stem - BREAKWATER_AFT_M;
  /** Her raised forecastle's after end, and its deck over the main deck;
   *  between it and her houses the well deck (the main deck). */
  const FC0 = stem - FORECASTLE_M;
  const Fc = (x: number) => Top(x) + FORECASTLE_H;
  /** Her stem's rake at the top of the hull, carried up the forecastle's
   *  sides (the block leans forward at the stem, as the Andrea Doria's). */
  const stemAt = (z: number): number => {
    let x = stem;
    while (x > stem - 12 && hull.halfBreadth(x, z) < 0.05) x -= 0.05;
    return x;
  };
  const zt = hull.zTop(stem) - 0.3;
  const stemRake = (stemAt(zt) - stemAt(zt - 3)) / 3;
  /** The after house over her stern terraces (inside the aft box). */
  const AH0 = aftBox.fromX + 16;
  const AH1 = aftBox.toX;
  const AH_INSET = 1.2;
  /** Its half-width at x (it follows her narrowing stern). */
  const ahHW = (x: number) =>
    Math.min(aftBox.halfBreadthM ?? 15, edge(x) - AH_INSET);

  /** Her promenade house's front, rounded in plan over this length (ours,
   *  12–18 m: broader than the bridge tier's over it, so her front steps). */
  const PROM_ROUND = 16;
  /** Her forward block's top tier: its front set back from the bridge
   *  tier's (ours, 2–5 m), its half-width and its front's rounding (ours). */
  const FWD_X1 = bridgeBox.toX - 3;
  const FWD_HW = (boatBox.halfBreadthM ?? 13.5) - 1.5;
  const FWD_ROUND = 10;

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: F,
    poopTo: A,
    bridgeDeckFrom: A,
    bridgeDeckTo: F,
    boatDeckFrom: A,
    boatDeckTo: F,
    promenadeEnclosedFrom: A,
    aHouseInset: 0.3,
    loadWaterline: PAINT_LINE,
    bootTop: BOOT_TOP,
  };

  // -------------------------------------------------------------------------
  // Tiers: the hull's plating to the main deck; forward of her houses the
  // well deck and the raised forecastle (its sides flush with hers, the
  // white strake her name is painted on); over the hull the long
  // promenade deck house flush with her sides (the lounges, the enclosed
  // promenades), the boat deck over it, the boat deck's house inboard of
  // her boats running forward into the rounded bridge front, the sun
  // deck's house round her funnels, and aft the terraces stepping down to
  // the after house and the open stern deck. Her front steps: the
  // promenade house's broad round front, the bridge's tier rounded tighter
  // over it, the wheelhouse set back on top.
  const blocks: Block[] = [
    {
      // From inside the promenade house's round front, so the deck runs
      // into its corners.
      id: "well-deck",
      x0: F - PROM_ROUND,
      x1: FC0 + 0.5,
      deck: "Main",
      h: 0.02,
      wall: "white",
      wallColor: wallC,
      roof: "pitch",
      ends: false,
    },
    {
      id: "forecastle",
      x0: FC0,
      x1: stem - 0.02,
      deck: "Main",
      h: FORECASTLE_H,
      wall: "white",
      wallColor: wallC,
      roof: "pitch",
      rakeFwd: { lean: stemRake * FORECASTLE_H, over: 7 },
    },
    {
      id: "stern-deck",
      x0: stern + 0.02,
      x1: A,
      deck: "Main",
      h: 0.02,
      wall: "white",
      wallColor: wallC,
      roof: "pine",
      ends: false,
    },
    {
      id: "promenade-house",
      x0: A,
      x1: F,
      deck: "Main",
      h: hPB - slab,
      inset: 0.3,
      roundFwd: PROM_ROUND,
      wall: "white",
      wallColor: wallC,
      roof: "none",
    },
    {
      id: "boat-deck",
      x0: A,
      x1: F,
      deck: "Boat",
      dz: -slab,
      h: slab,
      inset: 0.02,
      roundFwd: PROM_ROUND,
      wall: "white",
      wallColor: wallC,
      roof: "pine",
      under: true,
    },
    {
      // The boat deck's house runs forward into the bridge's front.
      id: "boat-house",
      x0: boatBox.fromX,
      x1: bridgeBox.toX,
      deck: "Boat",
      h: hBS,
      halfWidth: boatBox.halfBreadthM ?? 13,
      roundFwd: bridgeBox.toX - bridgeBox.fromX,
      wall: "white",
      wallColor: wallC,
      roof: "pine",
    },
    {
      id: "sun-house",
      x0: sunBox.fromX,
      x1: sunBox.toX,
      deck: "Sun",
      h: SUN_HOUSE_H,
      halfWidth: sunBox.halfBreadthM ?? 10.5,
      roundFwd: 7,
      wall: "white",
      wallColor: wallC,
      roof: "paint",
    },
    {
      // Her forward block's top tier (her photographs: the tall white
      // front, a deck higher than her boat deck, the bridge on its roof):
      // the sun deck's house carried forward, wider, from her first funnel
      // to just short of the bridge tier's front. Look only: her data's
      // sun box ends at its x (README, "Departures").
      id: "forward-house",
      x0: sunBox.toX - 8,
      x1: FWD_X1,
      deck: "Sun",
      h: SUN_HOUSE_H,
      halfWidth: FWD_HW,
      roundFwd: FWD_ROUND,
      wall: "white",
      wallColor: wallC,
      roof: "paint",
    },
    {
      id: "after-house",
      x0: AH0,
      x1: AH1,
      deck: "Main",
      h: hPB,
      inset: AH_INSET,
      wall: "white",
      wallColor: wallC,
      roof: "pine",
    },
  ];

  // -------------------------------------------------------------------------
  // Houses: the wheelhouse on the bridge front, a lantern over the Grand
  // Salon's stair and the sun deck's after shelter.
  function house(
    id: string,
    x0: number,
    x1: number,
    hw: number,
    h: number,
    base: (x: number) => number,
    roof: House["roof"] = "flat"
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
      roof,
    };
  }
  const FN = MARY_FUNNEL;
  // The wheelhouse on the forward block's roof, at its front.
  const WH1 = FWD_X1 - 3;
  const WH0 = WH1 - 7;
  const houses: House[] = [
    house("wheelhouse", WH0, WH1, 6.5, 2.6, sunRoof),
    house("sun-shelter", sunBox.fromX - 14, sunBox.fromX - 2, 6, 2.4, Sun),
    house(
      "lounge-lantern",
      spec.funnels[1].x + 9,
      spec.funnels[0].x - 10,
      4.0,
      1.2,
      sunRoof,
      "skylight"
    ),
    // Each funnel's stepped casing on the sun house's roof.
    ...spec.funnels.map((f, i) =>
      house(
        `casing-${i}`,
        f.x - FN.semiA - FN.casingOut,
        f.x + FN.semiA + FN.casingOut,
        FN.semiB + FN.casingOut,
        FN.casingH,
        sunRoof
      )
    ),
  ].map((h) => ({ ...h, wallColor: wallC }));

  // -------------------------------------------------------------------------
  // Funnels (MARY_FUNNEL): three, oval, a little raked, the same size, each
  // on its casing; guyed at the upper band. Cunard's two thin black bands
  // on the red (none in grey: paint, the guys stay).
  const funnels: FunnelRecipe[] = spec.funnels.map((f, i) => {
    return {
      index: i,
      x: f.x,
      baseZ: f.baseZ,
      topZ: f.topZ,
      dummy: f.dummy,
      semiA: FN.semiA,
      semiB: FN.semiB,
      rake: FN.rakeDeg * TO_RAD,
      blackTop: FN.blackTop,
      bands: grey ? [] : [...FN.bands],
      pipes: [],
      hasWhistle: !f.dummy,
      taper: FN.taper,
    };
  });

  // -------------------------------------------------------------------------
  // Masts (ours, from her photographs): the foremast in the well deck just
  // forward of her houses (10–16 m), its crow's nest; the mainmast at the
  // boat deck's after end, over the terraces; both raked as the funnels,
  // mastheads about 70 and 66 m over the keel (ours, 64–72 m: higher than
  // her funnels in her photographs).
  const foreX = F + 12;
  const mainX = boatBox.fromX - 6;
  const masts: MastRecipe[] = [
    {
      id: "fore",
      x: foreX,
      baseZ: Top(foreX),
      topZ: 70,
      r0: 0.6,
      r1: 0.18,
      rake: FN.rakeDeg * TO_RAD,
      crowsNest: { z: Top(foreX) + 15, r: 1.0, h: 1.7 },
    },
    {
      id: "main",
      x: mainX,
      baseZ: deckZ("Boat", mainX),
      topZ: 66,
      r0: 0.55,
      r1: 0.17,
      rake: FN.rakeDeg * TO_RAD,
    },
  ];
  const mastAt = (m: MastRecipe, z: number): V3 => [
    m.x - Math.tan(m.rake) * (z - m.baseZ),
    0,
    z,
  ];

  // -------------------------------------------------------------------------
  // Boats: 12 a side on the boat deck between its house and its edge,
  // under davits; stowed (her photographs: one row from abaft the bridge
  // tier to the boat deck's after end).
  const boats: BoatRecipe[] = [];
  const BX0 = boatBox.fromX + 7;
  const BX1 = spec.funnels[0].x + 4;
  for (const side of ["starboard", "port"] as const) {
    const s = side === "port" ? 1 : -1;
    for (let k = 0; k < MARY_BOATS_A_SIDE; k += 1) {
      const x =
        Math.round((BX0 + ((BX1 - BX0) * k) / (MARY_BOATS_A_SIDE - 1)) * 10) /
        10;
      const e = edge(x);
      const deck = Boat(x);
      boats.push({
        index: boats.length,
        label: `${side === "port" ? "P" : "S"}${k + 1}`,
        kind: "lifeboat",
        side,
        x,
        y: s * (e - 2.0),
        z: deck + 1.1,
        ...BOAT,
        hasDavits: true,
        edgeY: s * (e - 0.15),
        deckZ: deck,
      });
    }
  }
  const davits: DavitRecipe[] = [];
  for (const b of boats)
    for (const dx of [-1, 1]) {
      const x = b.x + dx * (b.length / 2 - 0.5);
      davits.push({ boat: b.index, x, footY: b.edgeY, headY: b.y, z: Boat(x) });
    }

  // -------------------------------------------------------------------------
  // Lights.
  const lights: LightSpot[] = [];
  let serial = 0;
  const seed = () => hash01(serial++, 1936);
  const dSun = deckIndex("Sun");
  const dBoat = deckIndex("Boat");
  const dTop = deckIndex("Main");
  const dProm = deckIndex("Promenade");
  const anchorX = stem - 11;
  const nameX = stem - 30;

  function hullPort(
    x: number,
    z: number,
    s: 1 | -1,
    deck: number,
    open = false
  ): void {
    const hb = hull.halfBreadth(x, z);
    if (hb < 1.5) return;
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
      ...(open ? { open: true } : {}),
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
  /** Windows along a straight wall at |y| = hw (or the deck edge). */
  function sideRow(
    x0: number,
    x1: number,
    step: number,
    z: (x: number) => number,
    hw: ((x: number) => number) | number,
    w: number,
    h: number,
    deck: number,
    rowId: number
  ): void {
    for (const s of sides)
      row(x0, x1, step, 0.06, rowId + (s > 0 ? 0 : 1), (x) => {
        const y = typeof hw === "number" ? hw : hw(x);
        if (y < 1.5) return;
        let n: V3 = [0, s, 0];
        if (typeof hw !== "number") {
          const dd = 0.4;
          n = normalize([-(hw(x + dd) - hw(x - dd)) / (2 * dd), s, 0]);
        }
        wallLight("window", [x, s * y, z(x)], n, w, h, deck);
      });
  }
  /** Windows round a block's rounded front (the curve's own normals). */
  function roundFront(
    x1: number,
    R: number,
    hw: (x: number) => number,
    z: number,
    w: number,
    h: number,
    deck: number
  ): void {
    const at = (x: number) => {
      const t = Math.min(1, (x - (x1 - R)) / R);
      return hw(x) * Math.sqrt(Math.max(0, 1 - t * t));
    };
    for (const t of [0.15, 0.35, 0.55, 0.72, 0.86, 0.95])
      for (const s of sides) {
        const x = x1 - R + R * t;
        const d = 0.05;
        const slope = (at(x + d) - at(x - d)) / (2 * d);
        wallLight(
          "window",
          [x, s * at(x), z],
          normalize([-slope, s, 0]),
          w,
          h,
          deck
        );
      }
    wallLight("window", [x1, 0, z], [1, 0, 0], w, h, deck);
  }

  // The hull's portholes: her Main, A and D deck rows end to end, and the
  // C and B deck rows exactly where the sim's scuttles are
  // (spec.portholes), following the sheer; one in thirty of those stands
  // open (the sim's open share, `openM2PerM`), drawn as a dark hole.
  const fixedRows: [string, number][] = [
    ["Main", 1.3],
    ["A", 1.3],
    ["D", 1.3],
  ];
  fixedRows.forEach(([deck, up], ri) => {
    for (const s of sides)
      row(
        stern + 14,
        stem - 16,
        2.0,
        0.1,
        100 + ri * 2 + (s > 0 ? 0 : 1),
        (x) => {
          if (Math.abs(x - anchorX) < 4) return;
          if (deck === "Main" && Math.abs(x - nameX) < 8.5) return;
          hullPort(x, deckZ(deck, x) + up, s, deckIndex(deck));
        }
      );
  });
  (spec.portholes ?? []).forEach((r, ri) => {
    const s = r.side === "port" ? 1 : -1;
    const deck = r.z < deckZ("B", 0) ? deckIndex("C") : deckIndex("B");
    row(r.fromX, r.toX, 2.0, 0, 120 + ri, (x) =>
      hullPort(
        x,
        r.followsSheer ? r.z + spec.sheerZ(x) - spec.depth : r.z,
        s,
        deck,
        (r.openM2PerM ?? 0) > 0 && hash01(Math.round(x * 10), 130 + ri) < 1 / 30
      )
    );
  });

  // The promenade deck's tall windows (her enclosed promenades and the
  // lounges, two rows: the main deck's and the promenade deck's), the boat
  // house's and the sun house's, the round fronts.
  const promHW = (x: number) => Math.max(0, edge(x) - 0.3);
  sideRow(A + 2, F - 13, 2.6, (x) => Top(x) + 1.7, promHW, 1.6, 1.8, dTop, 40);
  roundFront(F, 12, promHW, Top(F) + 1.7, 1.4, 1.6, dTop);
  sideRow(
    A + 2,
    F - 13,
    2.6,
    (x) => Prom(x) + 1.7,
    promHW,
    1.6,
    1.8,
    dProm,
    44
  );
  roundFront(F, 12, promHW, Prom(F) + 1.7, 1.4, 1.6, dProm);
  const boatHW = boatBox.halfBreadthM ?? 13;
  sideRow(
    boatBox.fromX + 1.5,
    bridgeBox.fromX - 1,
    2.2,
    (x) => Boat(x) + 1.5,
    boatHW,
    0.9,
    1.0,
    dBoat,
    50
  );
  roundFront(
    bridgeBox.toX,
    bridgeBox.toX - bridgeBox.fromX,
    () => boatHW,
    Boat(bridgeBox.toX) + 1.6,
    1.2,
    1.2,
    dBoat
  );
  const sunHW = sunBox.halfBreadthM ?? 10.5;
  sideRow(
    sunBox.fromX + 1.5,
    sunBox.toX - 7,
    2.4,
    (x) => Sun(x) + 1.4,
    sunHW,
    1.0,
    1.0,
    dSun,
    60
  );
  sideRow(
    sunBox.toX - 6,
    FWD_X1 - FWD_ROUND,
    2.4,
    (x) => Sun(x) + 1.4,
    FWD_HW,
    1.2,
    1.1,
    dSun,
    64
  );
  roundFront(
    FWD_X1,
    FWD_ROUND,
    () => FWD_HW,
    Sun(FWD_X1) + 1.4,
    1.2,
    1.1,
    dSun
  );
  sideRow(
    AH0 + 1.5,
    AH1 - 1.5,
    2.4,
    (x) => Top(x) + 1.7,
    ahHW,
    1.2,
    1.4,
    dTop,
    70
  );
  // The wheelhouse's front windows.
  for (let y = -5; y <= 5.01; y += 1.25)
    wallLight(
      "window",
      [WH1, y, sunRoof(WH1) + 1.6],
      [1, 0, 0],
      0.9,
      0.9,
      dSun
    );
  // The terraces' after faces: the promenade house's, the boat house's
  // and the sun house's ends.
  for (let y = -12; y <= 12.01; y += 3)
    wallLight("window", [A, y, Top(A) + 1.7], [-1, 0, 0], 1.6, 1.8, dTop);
  for (let y = -10; y <= 10.01; y += 2.5)
    wallLight(
      "window",
      [boatBox.fromX, y, Boat(boatBox.fromX) + 1.5],
      [-1, 0, 0],
      1.4,
      1.3,
      dBoat
    );
  for (let y = -8; y <= 8.01; y += 2)
    wallLight(
      "window",
      [sunBox.fromX, y, Sun(sunBox.fromX) + 1.4],
      [-1, 0, 0],
      1.0,
      1.0,
      dSun
    );

  // -------------------------------------------------------------------------
  // Ventilators: few (her houses were clean); low cowls round the funnels,
  // drums on the sun deck, mushrooms on the foredeck and aft.
  const vents: Placement[] = [];
  const drums: Placement[] = [];
  spec.funnels.forEach((f) => {
    for (const s of sides) {
      vents.push({
        p: [f.x - 9.5, s * 6.5, sunRoof(f.x - 9.5)],
        yaw: s * Math.PI,
        scale: 1.1,
      });
      drums.push({
        p: [f.x + 9, s * 7.5, sunRoof(f.x + 9)],
        yaw: 0,
        scale: 1,
      });
    }
  });
  for (const s of sides) {
    vents.push({ p: [F + 4, s * 7, Top(F + 4)], yaw: 0, scale: 1.2 });
    vents.push({ p: [FC0 + 3, s * 6, Fc(FC0 + 3)], yaw: 0, scale: 1.1 });
    vents.push({
      p: [AH0 - 4, s * 6, Top(AH0 - 4)],
      yaw: s * Math.PI,
      scale: 1.1,
    });
  }

  // Benches on the sun deck and the after house's terrace.
  const benches: Placement[] = [];
  for (const s of sides) {
    for (const x of [sunBox.fromX - 20, sunBox.fromX - 24, boatBox.fromX + 3])
      benches.push({
        p: [x, s * 8, Sun(x)],
        yaw: s > 0 ? Math.PI : 0,
        scale: 1,
      });
    for (const x of [AH0 + 4, AH0 + 8, AH0 + 12])
      benches.push({
        p: [x, s * (ahHW(x) - 1.2), Boat(x)],
        yaw: s > 0 ? Math.PI : 0,
        scale: 1,
      });
  }

  const bollards: Placement[] = [];
  for (const s of sides) {
    for (const x of [wbX0 - 2, FC0 + 6])
      bollards.push({
        p: [x, s * (edge(x) - 1.0), Fc(x)],
        yaw: 0,
        scale: 1.2,
      });
    bollards.push({
      p: [F + 9, s * (edge(F + 9) - 1.0), Top(F + 9)],
      yaw: 0,
      scale: 1.2,
    });
    for (const x of [stern + 8, stern + 16, AH0 - 8])
      bollards.push({
        p: [x, s * (edge(x) - 1.0), Top(x)],
        yaw: 0,
        scale: 1.2,
      });
  }
  // Capstans on the forecastle abaft her breakwater and on the stern deck.
  const capstans: Placement[] = [];
  for (const s of sides) {
    capstans.push({ p: [wbX0 - 4, s * 4, Fc(wbX0 - 4)], yaw: 0, scale: 1.1 });
    capstans.push({
      p: [stern + 11, s * 3.5, Top(stern + 11)],
      yaw: 0,
      scale: 1,
    });
  }
  // Her two electric cargo cranes in the well deck, either side of the
  // foremast (her photographs; places ours), and a hatch fore and aft of
  // it, another on the forecastle.
  const cranes: Placement[] = [
    { p: [foreX + 5, 4.5, Top(foreX + 5)], yaw: 0, scale: 1.1 },
    { p: [foreX - 5, -4.5, Top(foreX - 5)], yaw: Math.PI, scale: 1.1 },
  ];
  const hatches: Hatch[] = [
    { x0: F + 2, x1: F + 8, hw: 3.0, z: Top(F + 5), h: 0.8 },
    { x0: foreX + 3, x1: FC0 - 2, hw: 3.0, z: Top(foreX + 6), h: 0.8 },
    { x0: FC0 + 5, x1: FC0 + 11, hw: 2.6, z: Fc(FC0 + 8), h: 0.7 },
  ];

  // -------------------------------------------------------------------------
  // Painted boxes: the bridge's wings out to her sides and their cabs, the
  // forecastle's breakwater, the docking bridge aft.
  const boxes: BoxPart[] = [];
  {
    const x = WH1 - 1.2;
    const z = sunRoof(x);
    const e = edge(x) + 0.4;
    boxes.push({ c: [x, 0, z + 0.12], size: [2.2, 2 * e, 0.24], color: wallC });
    boxes.push({
      c: [x + 1.0, 0, z + 0.7],
      size: [0.18, 2 * e, 1.1],
      color: wallC,
    });
    for (const s of sides) {
      boxes.push({
        c: [x - 0.2, s * (e - 1.1), z + 1.3],
        size: [2.2, 2.2, 2.2],
        color: wallC,
      });
      boxes.push({
        c: [x - 0.2, s * (e - 1.1), z + 2.45],
        size: [2.4, 2.4, 0.14],
        color: roofC,
      });
    }
  }
  for (const s of sides) {
    // The forecastle's breakwater: a low wall in a shallow V, its point
    // forward, edge to edge across her forecastle.
    const x = wbX0;
    const e = edge(x) - 0.2;
    const len = Math.hypot(e, 3);
    boxes.push({
      c: [x + 1.5, (s * e) / 2, Fc(x) + 0.7],
      size: [0.25, len, 1.4],
      color: wallC,
      yaw: s * Math.atan2(3, e),
    });
  }
  {
    // The docking bridge across the after house's after end.
    const x = AH0 + 1.2;
    const z = Boat(x) + 2.4;
    const e = edge(x) + 0.3;
    boxes.push({ c: [x, 0, z], size: [1.4, 2 * e, 0.22], color: wallC });
    for (const s of sides)
      boxes.push({
        c: [x, s * (e - 0.4), (Boat(x) + z) / 2],
        size: [0.2, 0.2, z - Boat(x)],
        color: wallC,
      });
  }

  // -------------------------------------------------------------------------
  // Railings along every open deck edge.
  const rails: RailRun[] = [];
  const railC: number | undefined = undefined;
  function edgeRun(
    x0: number,
    x1: number,
    z: (x: number) => number,
    y: (x: number) => number
  ): void {
    for (const s of sides) {
      const pts: V3[] = [];
      const n = Math.max(2, Math.ceil((x1 - x0) / 1.6));
      for (let i = 0; i <= n; i += 1) {
        const x = x0 + ((x1 - x0) * i) / n;
        pts.push([x, s * Math.max(0, y(x)), z(x)]);
      }
      rails.push({ points: pts, ...(railC ? { color: railC } : {}) });
    }
  }
  function acrossRun(x: number, z: number, halfWidth: number): void {
    const pts: V3[] = [];
    const n = Math.ceil((2 * halfWidth) / 1.6);
    for (let i = 0; i <= n; i += 1)
      pts.push([x, -halfWidth + (2 * halfWidth * i) / n, z]);
    rails.push({ points: pts, ...(railC ? { color: railC } : {}) });
  }
  const inEdge = (d: number) => (x: number) => edge(x) - d;
  edgeRun(F + 0.5, FC0, Top, inEdge(0.08));
  edgeRun(FC0, stem - 1, Fc, inEdge(0.08));
  acrossRun(FC0 - 0.1, Fc(FC0), edge(FC0) - 0.1);
  edgeRun(A, F - 10, Boat, inEdge(0.1));
  acrossRun(A + 0.1, Boat(A), edge(A) - 0.1);
  edgeRun(stern + 0.6, A, Top, inEdge(0.08));
  edgeRun(boatBox.fromX, bridgeBox.fromX, Sun, () => boatHW - 0.1);
  acrossRun(boatBox.fromX + 0.1, Sun(boatBox.fromX), boatHW - 0.1);
  edgeRun(AH0, AH1, Boat, (x) => ahHW(x) - 0.1);
  acrossRun(AH0 + 0.1, Boat(AH0), ahHW(AH0 + 0.1) - 0.1);

  // -------------------------------------------------------------------------
  // Rigging: the forestay over the forecastle to the stem, shrouds, the
  // backstays, the wireless aerial between the mastheads and its lead to
  // the wheelhouse.
  const wires: Wire[] = [];
  const [fore, main] = masts;
  const foreTop = mastAt(fore, fore.topZ - 0.6);
  const mainTop = mastAt(main, main.topZ - 0.6);
  wires.push({
    a: mastAt(fore, fore.topZ - 3),
    b: [stem - 1, 0, Fc(stem - 1) + 1.2],
    kind: "rig",
  });
  for (const s of sides) {
    for (const dx of [-2, -4.5]) {
      const x = fore.x + dx;
      wires.push({
        a: mastAt(fore, Top(fore.x) + 18),
        b: [x, s * (edge(x) - 0.2), Top(x) + 0.9],
        kind: "rig",
      });
    }
    for (const dx of [2, -3]) {
      const x = main.x + dx;
      wires.push({
        a: mastAt(main, main.baseZ + 14),
        b: [x, s * (ahHW(x) - 0.3), Boat(x) + 0.9],
        kind: "rig",
      });
    }
    wires.push({
      a: mastAt(main, main.topZ - 4),
      b: [stern + 6, s * (edge(stern + 6) - 0.3), Top(stern + 6) + 0.9],
      kind: "rig",
    });
  }
  const sag = 3;
  const aerialAt = (t: number, y: number): V3 => [
    foreTop[0] + (mainTop[0] - foreTop[0]) * t,
    y,
    foreTop[2] + (mainTop[2] - foreTop[2]) * t - sag * 4 * t * (1 - t),
  ];
  for (const y of [-1, 1])
    for (let i = 0; i < 14; i += 1)
      wires.push({
        a: aerialAt(i / 14, y),
        b: aerialAt((i + 1) / 14, y),
        kind: "aerial",
      });
  const leadX = WH0 + 1;
  const leadT = (foreTop[0] - leadX) / (foreTop[0] - mainTop[0]);
  wires.push({
    a: aerialAt(leadT, 0),
    b: [leadX, 0, sunRoof(leadX) + 2.6],
    kind: "aerial",
  });
  // Her funnels' guys (her photographs): made fast at the upper band, two
  // a side forward and two aft, down to the sun house's roof edges. Rigging,
  // not paint: the same in every livery.
  const funnelGuys: Wire[][] = funnels.map((f) => {
    const guys: Wire[] = [];
    const zBand = f.baseZ + (f.topZ - f.baseZ) * FN.bands[1];
    const lean = Math.tan(f.rake);
    for (const s of sides)
      for (const [ang, dx] of [
        [0.4, 7.5],
        [1.1, 3.0],
        [Math.PI - 1.1, -3.0],
        [Math.PI - 0.4, -7.5],
      ] as const) {
        const ax = f.x - lean * (zBand - f.baseZ) + f.semiA * Math.cos(ang);
        const ay = s * f.semiB * Math.sin(ang);
        const x = f.x + dx;
        guys.push({
          a: [ax, ay, zBand],
          b: [x, s * (sunHW - 0.3), sunRoof(x) + 0.1],
          kind: "rig",
        });
      }
    return guys;
  });

  // -------------------------------------------------------------------------
  // Under water: four four-bladed propellers (four-bladed from 1936), the
  // inner pair under the counter, the outer pair forward on long bossings;
  // one rudder abaft the rudder post, under the cruiser stern (ours: from
  // her photographs in dry dock; positions 2–4 m either way).
  const AP = -spec.lbp / 2;
  const propellers: Propeller[] = [
    { hub: [AP + 12, 5.2, 3.2], radius: 2.3, blades: 4, phase: 0.3 },
    { hub: [AP + 12, -5.2, 3.2], radius: 2.3, blades: 4, phase: 1.0 },
    { hub: [AP + 36, 11.6, 3.6], radius: 2.3, blades: 4, phase: 0.6 },
    { hub: [AP + 36, -11.6, 3.6], radius: 2.3, blades: 4, phase: 1.3 },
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
    bossing(s * 5.2, 3.2, AP + 12.7, 1.4, 0.55),
    bossing(s * 11.6, 3.6, AP + 36.7, 1.8, 0.6),
  ]);
  const lead = AP - 0.3;
  const chord = 5.6;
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
      ...corner(trail + 1.4, 2.4, 1.4, -Math.PI / 2, -Math.PI),
      [trail, 9.6],
      [lead, 9.6],
    ],
    thickness: 0.7,
    taper: { lead: 0.7, trail: 0.18 },
    centre: [lead - chord / 2, 0, 5],
    stock: { x: lead, z0: 0.8, z1: 10.5, r: 0.35 },
  };

  const anchors = (["port", "starboard"] as const).map((side) => {
    const s = side === "port" ? 1 : -1;
    const x = anchorX;
    const z = spec.sheerZ(x) - 3.6;
    return {
      p: [x, s * hull.halfBreadth(x, z), z] as V3,
      side,
      stockless: { size: 3.6 },
    };
  });

  // QUEEN MARY on the forecastle's strake at her bows and on her counter
  // over LIVERPOOL, in both her paints (her 1940 photograph in grey shows
  // the bow's).
  const names: NameBoard[] = [
    ...(["port", "starboard"] as const).map((side) => ({
      where: "bow" as const,
      x: nameX,
      z: Top(nameX) + FORECASTLE_H / 2,
      side,
      width: 16,
      height: 1.6,
    })),
    {
      where: "stern" as const,
      x: stern,
      z: spec.sheerZ(stern) - 2.4,
      side: "aft" as const,
      width: 9,
      height: 1.5,
      rows: 3,
    },
  ];

  const jack: V3 = [stem - 0.6, 0, Fc(stem - 0.6)];
  const ensign: V3 = [stern + 0.9, 0, Top(stern + 0.9)];
  const staffs = [
    { foot: jack, top: [jack[0] + 0.5, 0, jack[2] + 6] as V3 },
    { foot: ensign, top: [ensign[0] - 0.8, 0, ensign[2] + 7.5] as V3 },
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
    cranes,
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
    ledgeDecks: ["Main", "A", "B", "C", "D", "E", "F", "G"],
    staffs,
  };
}
