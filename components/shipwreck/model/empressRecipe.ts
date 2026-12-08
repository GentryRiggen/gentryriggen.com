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
 * RMS Empress of Ireland's details on the night of 29 May 1914 (spec R11):
 * a black hull with a forecastle, a forward well with the foremast, the
 * long white superstructure (the shelter deck's house plated at her side,
 * the lower and upper promenades, the boat deck with her sixteen steel
 * boats), two buff funnels with black tops, the after well with the
 * mainmast and the poop. Pure data and placement maths, like
 * `lusitaniaRecipe.ts` (the liner kit she is drawn from); `buildShip.ts`
 * turns it into geometry.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel at
 * midships. Her decks (`spec.decks`): Boat, Upper promenade, Lower
 * promenade, Shelter (the top of the hull), Upper, Main, Lower, Orlop,
 * Tank top.
 *
 * Every tier's ends are her data's superstructure boxes and every deck is
 * her data's height, so the model moves with the data; the funnels stand
 * where the data puts them. The tiers' breadths are the model's: her
 * promenades open at the side under the deck above (the data's narrower
 * boxes are the sim's houses). The rest (boats, masts, wells' fittings)
 * is ours from her profile (README, "The Empress of Ireland").
 */

const FT = 0.3048;
const TO_RAD = Math.PI / 180;
/** Paint (sRGB), as `COLORS` in buildShip.ts (kept free of three.js here). */
const WHITE = 0xe8e4d8;
const ROOF = 0xb4b2aa;
/** Masts and derricks: buff (period practice; no source for hers). */
const MAST = 0xa9835a;
const BLACK = 0x121315;
const RED_BOTTOM = 0x6a2419;
/** Her boot-top: a brighter red along the waterline (R11, ours). */
const RED_BOOT = 0x8c2c20;
/** Her name's letters: gold (the gilt the liners' names were in; ours). */
const GOLD = 0xd8b45a;

/**
 * Her sixteen steel lifeboats, eight a side in radial davits along the
 * boat deck [Inq5] [WE]; their size is ours (28 by 8½ by 3½ ft). The
 * collapsibles stowed under them [WE] are not drawn. Numbered from
 * forward, odd to starboard, even to port; stowed inboard (no one swung
 * them out before the blow).
 */
export const EMPRESS_BOAT_COUNT = 16;
const BOAT = { length: 28 * FT, beam: 8.5 * FT, depth: 3.5 * FT };
const HOUSE_INSET = 3.6;
const HOUSE_H = 2.6;
/** The open walk outside each promenade's house (ours, as the data's). */
const WALK = 3;

export function empressRecipe(spec: ShipSpec): ShipRecipe {
  // Her counter: a broad ellipse in plan over the sternpost (as the
  // Lusitania's, scaled); the offsets' run comes to a point up there.
  const hull = createHullSurface(spec, {
    fromX: -62,
    exponent: 2.4,
    zFrom: 8,
    zTo: 12.5,
  });
  const deckByName = new Map(spec.decks.map((d, i) => [d.name, i]));
  const deckIndex = (name: string): number => {
    const i = deckByName.get(name);
    if (i === undefined) throw new Error(`no deck ${name}`);
    return i;
  };
  const deckZ = (name: string, x: number): number =>
    spec.decks[deckIndex(name)].z + (spec.sheerZ(x) - spec.depth);
  const edge = (x: number): number => hull.topHalfBreadth(x);
  const Sh = (x: number) => deckZ("Shelter", x);
  const LP = (x: number) => deckZ("Lower promenade", x);
  const UP = (x: number) => deckZ("Upper promenade", x);
  const Boat = (x: number) => deckZ("Boat", x);
  const hT = LP(0) - Sh(0);
  const hP = UP(0) - LP(0);
  const hB = Boat(0) - UP(0);
  const slab = 0.3;
  const roofZ = (x: number) => Boat(x) + HOUSE_H;
  const sides: (1 | -1)[] = [1, -1];

  // Her data's boxes: the poop, the shelter deck's house, the promenade
  // house, the boat deck's house, the forecastle.
  const [poopBox, houseBox, promBox, boatBox, fcBox] = spec.superstructure;
  const stem = hull.xMax;
  const stern = hull.xMin;
  const PO = poopBox.toX;
  const H0 = houseBox.fromX;
  const H1 = houseBox.toX;
  const P0 = promBox.fromX;
  const P1 = promBox.toX;
  const B0 = boatBox.fromX;
  /** The bridge front: the boat deck's forward end. */
  const B1 = boatBox.toX;
  const FC = fcBox.fromX;
  const fx = spec.funnels.map((f) => f.x);
  /** The foremast in the forward well, the mainmast in the after one. */
  const foreX = (H1 + FC) / 2 + 0.6;
  const mainX = (PO + H0) / 2;
  const anchorX = stem - 7;
  // The name on the forecastle's plating, clear of its after end.
  const nameX = FC + 7.4;

  const paint: ShipPaint = {
    funnel: spec.funnelPaint?.funnel ?? 0xbb7f3a,
    funnelTop: spec.funnelPaint?.top ?? 0x141416,
    sheerLine: null,
    name: "EMPRESS OF IRELAND",
    mast: MAST,
    ventLining: 0x5a241c,
    hull: { topsides: BLACK, bottom: RED_BOTTOM, boot: RED_BOOT },
    // Gold letters (ours), squeezed across so her long name keeps its
    // height on the bows; her port, Liverpool [WE], on the counter.
    port: "LIVERPOOL",
    letters: { bow: GOLD, stern: GOLD, font: "serif", condensed: true },
  };

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: FC,
    poopTo: PO,
    bridgeDeckFrom: H0,
    bridgeDeckTo: H1,
    boatDeckFrom: B0,
    boatDeckTo: B1,
    promenadeEnclosedFrom: P1 - 4,
    aHouseInset: HOUSE_INSET,
    // The paint line at her designed load line, 27½ ft [Inq1]; she
    // floated 0.15 m higher on the night (spec.draught), the red boot-top
    // over it.
    loadWaterline: 27.5 * FT,
    bootTop: 0.5,
  };

  // -------------------------------------------------------------------------
  // Tiers. The black plating runs up a tier over the shelter deck at the
  // forecastle, the shelter deck's house and the poop (one sheer line,
  // stem to stern, broken by the wells); white above: the lower
  // promenade, open at the side under the upper promenade, the upper
  // promenade under the boat deck, and the house on the boat deck.
  const face = (id: string, x0: number, x1: number, deck: string): Block => ({
    id,
    x0,
    x1,
    deck,
    h: hT,
    wall: "white",
    roof: "none",
  });
  const well = (id: string, x0: number, x1: number): Block[] => [
    {
      id: `${id}-deck`,
      x0,
      x1,
      deck: "Shelter",
      h: 0.02,
      wall: "white",
      wallColor: BLACK,
      roof: "pitch",
      ends: false,
    },
    {
      id: `${id}-bulwark`,
      x0,
      x1,
      deck: "Shelter",
      h: 1.1,
      strip: 0.2,
      wall: "white",
      wallColor: BLACK,
      roof: "paint",
      roofColor: 0x2a2a2c,
      ends: false,
    },
  ];
  /** A promenade tier: closed ends, the house set in, the deck over it. */
  const promenade = (
    id: string,
    x0: number,
    x1: number,
    deck: string,
    over: string,
    h: number
  ): Block[] => [
    {
      id: `${id}-aft`,
      x0,
      x1: x0 + 3,
      deck,
      h: h - slab,
      wall: "white",
      roof: "none",
    },
    {
      id: `${id}-house`,
      x0: x0 + 3,
      x1: x1 - 4,
      deck,
      h: h - slab,
      inset: WALK,
      wall: "shade",
      roof: "none",
      ends: false,
    },
    {
      id: `${id}-bulwark`,
      x0: x0 + 3,
      x1: x1 - 4,
      deck,
      h: 1.05,
      strip: 0.22,
      wall: "white",
      roof: "paint",
      ends: false,
    },
    {
      id: `${id}-front`,
      x0: x1 - 4,
      x1,
      deck,
      h: h - slab,
      wall: "white",
      roof: "none",
    },
    {
      id: `${id}-over`,
      x0,
      x1,
      deck: over,
      dz: -slab,
      h: slab,
      inset: 0.02,
      wall: "white",
      roof: "pine",
      under: true,
    },
  ];
  const blocks: Block[] = [
    {
      id: "forecastle",
      x0: FC,
      x1: stem - 0.02,
      deck: "Shelter",
      h: hT,
      wall: "plating",
      roof: "pitch",
    },
    face("forecastle-back", FC, FC + 0.15, "Shelter"),
    {
      id: "poop",
      // From the counter's very end, so the plating closes round it.
      x0: stern,
      x1: PO,
      deck: "Shelter",
      h: hT,
      wall: "plating",
      roof: "pitch",
    },
    face("poop-front", PO - 0.15, PO, "Shelter"),
    ...well("forward-well", H1, FC),
    ...well("after-well", PO, H0),
    {
      id: "shelter-house",
      x0: H0,
      x1: H1,
      deck: "Shelter",
      h: hT,
      wall: "plating",
      roof: "pine",
    },
    face("shelter-house-aft", H0, H0 + 0.15, "Shelter"),
    face("shelter-house-front", H1 - 0.15, H1, "Shelter"),
    ...promenade(
      "lower-prom",
      P0,
      P1,
      "Lower promenade",
      "Upper promenade",
      hP
    ),
    ...promenade("upper-prom", B0, B1, "Upper promenade", "Boat", hB),
    {
      id: "boat-house",
      x0: B0 + 4,
      x1: B1 - 3,
      deck: "Boat",
      h: HOUSE_H,
      inset: HOUSE_INSET,
      wall: "white",
      roof: "paint",
    },
  ];

  // -------------------------------------------------------------------------
  // Houses on the boat deck house's roof: the officers' house and the
  // wheelhouse at the front (the navigating bridge), skylights between
  // the funnels and abaft them, the funnels' casings.
  function house(
    id: string,
    x0: number,
    x1: number,
    hw: number,
    h: number,
    base: (x: number) => number,
    roof: House["roof"] = "flat"
  ): House {
    return { id, x0, x1, y0: -hw, y1: hw, z0: base(x0), z1: base(x1), h, roof };
  }
  const houses: House[] = [
    house("officers-house", B1 - 13, B1 - 4.6, 5.4, 2.4, roofZ),
    house("wheelhouse", B1 - 4.6, B1 - 2.7, 3.2, 2.5, roofZ),
    house(
      "lounge-skylight",
      fx[1] + 6.6,
      fx[0] - 6.6,
      3.4,
      1.2,
      roofZ,
      "skylight"
    ),
    house(
      "smoke-room-skylight",
      B0 + 6,
      fx[1] - 6.8,
      3.0,
      1.1,
      roofZ,
      "skylight"
    ),
  ];
  fx.forEach((x, i) =>
    houses.push(house(`funnel-casing-${i}`, x - 4.2, x + 4.2, 3.8, 1.0, roofZ))
  );

  // -------------------------------------------------------------------------
  // Funnels: two, oval, raked aft about 5° (her photographs); Canadian
  // Pacific buff with a black top, no bands (R11).
  const funnels: FunnelRecipe[] = spec.funnels.map((f, i) => ({
    index: i,
    x: f.x,
    baseZ: f.baseZ,
    topZ: f.topZ,
    dummy: f.dummy,
    semiA: (21 * FT) / 2,
    semiB: (17 * FT) / 2,
    rake: 5 * TO_RAD,
    blackTop: 3.4,
    bands: [],
    pipes: [
      { y: -0.6, r: 0.18 },
      { y: 0.6, r: 0.18 },
    ],
    hasWhistle: i === 0,
  }));

  // -------------------------------------------------------------------------
  // Masts: the foremast in the forward well, a crow's nest on it, the
  // mainmast in the after well; raked like the funnels, the wireless
  // aerial between them (her Marconi set sent the SOS).
  const masts: MastRecipe[] = [
    {
      id: "fore",
      x: foreX,
      baseZ: Sh(foreX),
      topZ: 48,
      r0: 0.48,
      r1: 0.15,
      rake: 5 * TO_RAD,
      crowsNest: { z: Sh(foreX) + 14, r: 0.85, h: 1.5 },
    },
    {
      id: "main",
      x: mainX,
      baseZ: Sh(mainX),
      topZ: 46,
      r0: 0.46,
      r1: 0.15,
      rake: 5 * TO_RAD,
    },
  ];
  const mastAt = (m: MastRecipe, z: number): V3 => [
    m.x - Math.tan(m.rake) * (z - m.baseZ),
    0,
    z,
  ];

  // -------------------------------------------------------------------------
  // Boats: eight a side along the boat deck's edges, abaft the bridge
  // wings, in chocks inboard of their davits.
  const chock = 0.25;
  const boatFwd = B1 - 2.9 - 0.4 - BOAT.length / 2;
  const boatAft = B0 + 0.4 + BOAT.length / 2;
  const perSide = EMPRESS_BOAT_COUNT / 2;
  const boats: BoatRecipe[] = [];
  for (let k = 0; k < perSide; k += 1) {
    const x = boatFwd - ((boatFwd - boatAft) * k) / (perSide - 1);
    for (const side of ["starboard", "port"] as const) {
      const s = side === "port" ? 1 : -1;
      const e = edge(x);
      boats.push({
        index: boats.length,
        label: String(2 * k + (side === "starboard" ? 1 : 2)),
        kind: "lifeboat",
        side,
        x,
        y: s * (e - 1.45),
        z: Boat(x) + chock,
        ...BOAT,
        hasDavits: true,
        edgeY: s * (e - 0.15),
        deckZ: Boat(x),
      });
    }
  }
  const davits: DavitRecipe[] = [];
  for (const b of boats)
    for (const dx of [-1, 1]) {
      const x = b.x + dx * (b.length / 2 - 0.45);
      // Stowed: the arms over the boat.
      davits.push({ boat: b.index, x, footY: b.edgeY, headY: b.y, z: Boat(x) });
    }

  // -------------------------------------------------------------------------
  // Lights.
  const lights: LightSpot[] = [];
  let serial = 0;
  const seed = () => hash01(serial++, 1914);
  const dBoat = deckIndex("Boat");
  const dUP = deckIndex("Upper promenade");
  const dLP = deckIndex("Lower promenade");
  const dSh = deckIndex("Shelter");
  const dUpper = deckIndex("Upper");
  const dMain = deckIndex("Main");
  const dLower = deckIndex("Lower");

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
      w: 0.4,
      h: 0.4,
      deck,
      seed: seed(),
    });
  }
  function edgeLight(
    kind: LightSpot["kind"],
    x: number,
    z: number,
    s: 1 | -1,
    inset: number,
    w: number,
    h: number,
    deck: number
  ): void {
    const e = edge(x) - inset;
    if (e < 1.5) return;
    const d = 0.4;
    const slope = (edge(x + d) - edge(x - d)) / (2 * d);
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
  /** Windows across a tier's front (or after) face. */
  function faceRow(
    x: number,
    z: number,
    halfWidth: number,
    nx: 1 | -1,
    kind: LightSpot["kind"],
    w: number,
    h: number,
    deck: number
  ): void {
    const n = Math.floor((2 * halfWidth) / 1.6);
    for (let i = 0; i <= n; i += 1) {
      const y = -halfWidth + (2 * halfWidth * i) / n;
      wallLight(kind, [x, y, z], [nx, 0, 0], w, h, deck);
    }
  }

  // The hull's portholes: the tweens under the shelter deck and under the
  // upper deck, end to end, and every row the sim floods through
  // (spec.portholes) exactly there, following the sheer from each row's
  // middle; an end-to-end row gives way where a sim row runs at its height.
  const rows = spec.portholes ?? [];
  const rowZ = (r: (typeof rows)[number], x: number) => {
    const mid = (r.fromX + r.toX) / 2;
    return r.followsSheer ? r.z + spec.sheerZ(x) - spec.sheerZ(mid) : r.z;
  };
  const clearOfRows = (x: number, z: number, s: 1 | -1) =>
    !rows.some(
      (r) =>
        (r.side === "port" ? 1 : -1) === s &&
        x >= r.fromX - 1 &&
        x <= r.toX + 1 &&
        Math.abs(rowZ(r, x) - z) < 0.6
    );
  for (const s of sides) {
    const k = s > 0 ? 0 : 1;
    for (const [over, deckName, deck, rowId] of [
      [1.4, "Upper", dUpper, 1],
      [1.5, "Main", dMain, 3],
    ] as const)
      row(stern + 6, stem - 9, 1.6, 0.12, rowId + k, (x) => {
        if (Math.abs(x - anchorX) < 3.5) return;
        const z = deckZ(deckName, x) + over;
        if (clearOfRows(x, z, s)) hullPort(x, z, s, deck);
      });
  }
  rows.forEach((r, ri) => {
    const s = r.side === "port" ? 1 : -1;
    const mid = (r.fromX + r.toX) / 2;
    const deck =
      r.z >= deckZ("Upper", mid)
        ? dUpper
        : r.z >= deckZ("Main", mid)
          ? dMain
          : dLower;
    row(r.fromX, r.toX, 1.6, 0, 10 + ri, (x) =>
      hullPort(x, rowZ(r, x), s, deck)
    );
  });

  for (const s of sides) {
    const k = s > 0 ? 0 : 1;
    // The plating over the shelter deck: the forecastle (clear of the
    // name and the anchors), the shelter deck's house, the poop.
    row(FC + 1, stem - 4, 1.5, 0.15, 20 + k, (x) => {
      if (Math.abs(x - nameX) < 7.5 || Math.abs(x - anchorX) < 3) return;
      edgeLight("porthole", x, Sh(x) + 1.35, s, 0, 0.4, 0.4, dSh);
    });
    row(H0 + 0.8, H1 - 0.8, 1.4, 0.1, 22 + k, (x) =>
      edgeLight("porthole", x, Sh(x) + 1.35, s, 0, 0.4, 0.4, dSh)
    );
    row(stern + 4, PO - 0.8, 1.5, 0.15, 24 + k, (x) =>
      edgeLight("porthole", x, Sh(x) + 1.35, s, 0, 0.4, 0.4, dSh)
    );
    // The promenades' houses: windows; their closed ends: portholes.
    for (const [x0, x1, Z, deck, rowId] of [
      [P0, P1, LP, dLP, 30],
      [B0, B1, UP, dUP, 40],
    ] as const) {
      row(x0 + 3.6, x1 - 4.6, 1.9, 0.08, rowId + k, (x) =>
        edgeLight("window", x, Z(x) + 1.4, s, WALK, 0.85, 1.0, deck)
      );
      for (const [a, b] of [
        [x0 + 0.6, x0 + 2.6],
        [x1 - 3.4, x1 - 0.6],
      ])
        row(a, b, 1.2, 0, rowId + 2 + k, (x) =>
          edgeLight("porthole", x, Z(x) + 1.4, s, 0, 0.4, 0.4, deck)
        );
    }
    // The boat deck's house: cabin windows.
    row(B0 + 4.6, B1 - 3.6, 2.1, 0.12, 50 + k, (x) =>
      edgeLight("window", x, Boat(x) + 1.45, s, HOUSE_INSET, 0.7, 0.85, dBoat)
    );
  }
  // The tiers' faces over the wells and the open decks.
  faceRow(H1, Sh(H1) + 1.35, edge(H1) - 1.2, 1, "porthole", 0.4, 0.4, dSh);
  faceRow(H0, Sh(H0) + 1.35, edge(H0) - 1.2, -1, "porthole", 0.4, 0.4, dSh);
  faceRow(P1, LP(P1) + 1.4, edge(P1) - 1.2, 1, "window", 0.8, 1.0, dLP);
  faceRow(P0, LP(P0) + 1.4, edge(P0) - 1.2, -1, "window", 0.8, 1.0, dLP);
  faceRow(B1, UP(B1) + 1.4, edge(B1) - 1.2, 1, "window", 0.8, 1.0, dUP);
  faceRow(B0, UP(B0) + 1.4, edge(B0) - 1.2, -1, "window", 0.8, 1.0, dUP);
  faceRow(
    B1 - 3,
    Boat(B1 - 3) + 1.45,
    edge(B1 - 3) - HOUSE_INSET - 0.8,
    1,
    "window",
    0.75,
    0.9,
    dBoat
  );
  // Houses on the roof: cabin windows, the skylights' clerestories; the
  // wheelhouse front.
  for (const h of houses) {
    if (h.id.startsWith("funnel-casing")) continue;
    const sky = h.roof === "skylight";
    const step = sky ? 1.6 : 1.9;
    const w = sky ? 1.1 : 0.7;
    const ht = sky ? 0.5 : 0.8;
    const zOff = sky ? h.h - 0.55 : 1.45;
    for (const [y, ny] of [
      [h.y1, 1],
      [h.y0, -1],
    ] as const) {
      const n = Math.floor((h.x1 - h.x0 - 1) / step);
      for (let i = 0; i <= n; i += 1) {
        const x = h.x0 + 0.5 + (h.x1 - h.x0 - 1 - n * step) / 2 + i * step;
        const z = h.z0 + ((h.z1 - h.z0) * (x - h.x0)) / (h.x1 - h.x0) + zOff;
        wallLight("window", [x, y, z], [0, ny, 0], w, ht, dBoat);
      }
    }
  }
  for (let y = -2.4; y <= 2.41; y += 0.8)
    wallLight(
      "window",
      [B1 - 2.7, y, roofZ(B1 - 2.7) + 1.7],
      [1, 0, 0],
      0.6,
      0.75,
      dBoat
    );

  // -------------------------------------------------------------------------
  // Ventilators: tall cowls round the funnels on the house roof (mouths
  // forward to draw air in, aft to let it out), drums beside the casings,
  // a few in the wells and on the open decks.
  const vents: Placement[] = [];
  const drums: Placement[] = [];
  const vent = (
    x: number,
    y: number,
    z: number,
    scale: number,
    turn: number,
    s: 1 | -1
  ) => vents.push({ p: [x, y, z], yaw: s * turn * Math.PI, scale });
  fx.forEach((x) => {
    for (const s of sides) {
      vent(x + 5.6, s * 2.6, roofZ(x + 5.6), 1.45, 0, s);
      vent(x - 5.6, s * 2.6, roofZ(x - 5.6), 1.4, 1, s);
      vent(x + 1.4, s * 5.4, roofZ(x + 1.4), 1.15, 0.25, s);
      vent(x - 2.6, s * 5.6, roofZ(x - 2.6), 1.05, 0.75, s);
      drums.push({ p: [x + 3.6, s * 5.6, roofZ(x + 3.6)], yaw: 0, scale: 0.9 });
    }
  });
  for (const s of sides) {
    vent(H1 + 2, s * 5.0, Sh(H1 + 2), 1.1, 0.75, s);
    vent(FC - 1.6, s * 3.2, Sh(FC - 1.6), 0.95, 0, s);
    vent(H0 - 1.4, s * 4.8, Sh(H0 - 1.4), 1.0, 0.25, s);
    vent(P0 - 4, s * 4.4, LP(P0 - 4), 1.0, 1, s);
    vent(B0 - 4, s * 4.0, UP(B0 - 4), 1.0, 0.5, s);
    vent(stern + 9, s * 3.0, LP(stern + 9), 0.85, 1, s);
  }

  // Benches on the open upper promenade aft of the boat deck.
  const benches: Placement[] = [];
  for (const s of sides)
    for (const x of [B0 - 3, B0 - 8, B0 - 13])
      benches.push({
        p: [x, s * (edge(x) - 1.2), UP(x)],
        yaw: s > 0 ? Math.PI : 0,
        scale: 1,
      });

  const Fc = LP;
  const bollards: Placement[] = [];
  for (const s of sides) {
    for (const x of [stem - 4.5, stem - 9, FC + 1.6])
      bollards.push({
        p: [x, s * (edge(x) - 0.9), Fc(x)],
        yaw: 0,
        scale: 1,
      });
    for (const x of [stern + 2.4, stern + 6, PO - 1.6])
      bollards.push({ p: [x, s * (edge(x) - 0.9), LP(x)], yaw: 0, scale: 1 });
    for (const x of [H1 + 1.6, FC - 1.4])
      bollards.push({ p: [x, s * (edge(x) - 1.0), Sh(x)], yaw: 0, scale: 1 });
  }
  // The windlass and capstans on the forecastle, the stern capstans.
  const capstans: Placement[] = [];
  for (const s of sides) {
    capstans.push({
      p: [stem - 7, s * 1.5, Fc(stem - 7)],
      yaw: 0,
      scale: 1.1,
    });
    capstans.push({
      p: [stem - 12, s * 3.0, Fc(stem - 12)],
      yaw: 0,
      scale: 0.85,
    });
    capstans.push({
      p: [stern + 4, s * 1.6, LP(stern + 4)],
      yaw: 0,
      scale: 0.85,
    });
  }
  // Hatches: two in the forward well either side of the foremast, one on
  // the poop (ours).
  const hatches: Hatch[] = [
    { x0: foreX + 2.4, x1: FC - 2.2, hw: 2.2, z: Sh(foreX + 4), h: 0.8 },
    { x0: H1 + 1.8, x1: foreX - 2.4, hw: 2.2, z: Sh(foreX - 4), h: 0.8 },
    { x0: PO - 6.5, x1: PO - 3.2, hw: 1.8, z: LP(PO - 5), h: 0.7 },
  ];

  // -------------------------------------------------------------------------
  // Painted boxes: the promenades' stanchions, the navigating bridge's
  // wings, the derricks and their winches.
  const boxes: BoxPart[] = [];
  function stanchions(
    x0: number,
    x1: number,
    z0: (x: number) => number,
    z1: (x: number) => number
  ): void {
    const n = Math.max(1, Math.round((x1 - x0) / 3.05));
    for (let i = 0; i <= n; i += 1) {
      const x = x0 + ((x1 - x0) * i) / n;
      for (const s of sides)
        boxes.push({
          c: [x, s * (edge(x) - 0.12), (z0(x) + z1(x)) / 2],
          size: [0.2, 0.2, z1(x) - z0(x)],
          color: WHITE,
        });
    }
  }
  stanchions(
    P0 + 3,
    P1 - 4,
    (x) => LP(x) + 1.05,
    (x) => UP(x) - slab
  );
  stanchions(
    B0 + 3,
    B1 - 4,
    (x) => UP(x) + 1.05,
    (x) => Boat(x) - slab
  );
  {
    // Bridge wings out to the ship's sides, a windbreak, the wing cabs,
    // struts down to the boat deck's edge.
    const x = B1 - 2.9;
    const z = roofZ(x);
    const e = edge(x) + 0.5;
    boxes.push({ c: [x, 0, z + 0.12], size: [1.4, 2 * e, 0.24], color: WHITE });
    boxes.push({
      c: [x + 0.6, 0, z + 0.8],
      size: [0.18, 2 * e, 1.1],
      color: WHITE,
    });
    for (const s of sides) {
      boxes.push({
        c: [x - 0.2, s * (e - 0.95), z + 1.35],
        size: [1.8, 1.8, 2.2],
        color: WHITE,
      });
      boxes.push({
        c: [x - 0.2, s * (e - 0.95), z + 2.5],
        size: [2.0, 2.0, 0.12],
        color: ROOF,
      });
      boxes.push({
        c: [x, s * (e - 0.6), (Boat(x) + z) / 2],
        size: [0.2, 0.2, z - Boat(x)],
        color: WHITE,
      });
    }
  }
  /** A derrick: heel at the mast, `len` long, toward `dir`, raised `pitch`. */
  const derrickHeads: { mast: MastRecipe; head: V3 }[] = [];
  function derrick(
    m: MastRecipe,
    dir: 1 | -1,
    len: number,
    pitchDeg: number
  ): void {
    const heel: V3 = [m.x + dir * 0.5, 0, m.baseZ + 1.6];
    const p = pitchDeg * TO_RAD;
    const head: V3 = [
      heel[0] + dir * len * Math.cos(p),
      0,
      heel[2] + len * Math.sin(p),
    ];
    boxes.push({
      c: [(heel[0] + head[0]) / 2, 0, (heel[2] + head[2]) / 2],
      size: [len, 0.3, 0.3],
      color: MAST,
      yaw: dir > 0 ? 0 : Math.PI,
      pitch: p,
    });
    derrickHeads.push({ mast: m, head });
  }
  const [fore, main] = masts;
  derrick(fore, 1, 7, 36);
  derrick(fore, -1, 6.5, 42);
  derrick(main, -1, 8, 42);
  derrick(main, 1, 6, 72);
  for (const m of masts)
    boxes.push({
      c: [m.x + 1.5, 0, m.baseZ + 0.45],
      size: [1.1, 1.5, 0.9],
      color: 0x2b2c2e,
    });

  // -------------------------------------------------------------------------
  // Railings along every open deck edge.
  const rails: RailRun[] = [];
  function edgeRun(
    x0: number,
    x1: number,
    z: (x: number) => number,
    inset: number
  ): void {
    for (const s of sides) {
      const pts: V3[] = [];
      const n = Math.max(2, Math.ceil((x1 - x0) / 1.6));
      for (let i = 0; i <= n; i += 1) {
        const x = x0 + ((x1 - x0) * i) / n;
        pts.push([x, s * Math.max(0, edge(x) - inset), z(x)]);
      }
      rails.push({ points: pts });
    }
  }
  function acrossRun(x: number, z: number, halfWidth: number): void {
    const pts: V3[] = [];
    const n = Math.ceil((2 * halfWidth) / 1.6);
    for (let i = 0; i <= n; i += 1)
      pts.push([x, -halfWidth + (2 * halfWidth * i) / n, z]);
    rails.push({ points: pts });
  }
  edgeRun(FC + 0.1, stem - 0.6, Fc, 0.08);
  acrossRun(FC + 0.1, Fc(FC), edge(FC) - 0.1);
  edgeRun(stern + 0.5, PO - 0.1, LP, 0.08);
  acrossRun(PO - 0.1, LP(PO), edge(PO) - 0.1);
  // The open lower promenade deck at the shelter deck house's ends.
  edgeRun(H0 + 0.1, P0, LP, 0.08);
  acrossRun(H0 + 0.1, LP(H0), edge(H0) - 0.1);
  edgeRun(P1, H1 - 0.1, LP, 0.08);
  acrossRun(H1 - 0.1, LP(H1), edge(H1) - 0.1);
  // The open upper promenade at the boat deck's ends; the boat deck.
  edgeRun(P0 + 0.1, B0, UP, 0.08);
  acrossRun(P0 + 0.1, UP(P0), edge(P0) - 0.1);
  edgeRun(B1, P1 - 0.1, UP, 0.08);
  acrossRun(P1 - 0.1, UP(P1), edge(P1) - 0.1);
  edgeRun(B0 + 0.1, B1 - 4, Boat, 0.1);
  acrossRun(B0 + 0.1, Boat(B0), edge(B0) - 0.1);
  // Round the boat deck house's roof at the bridge.
  acrossRun(B1 - 13.2, roofZ(B1 - 13.2), edge(B1 - 13.2) - HOUSE_INSET - 0.1);

  // -------------------------------------------------------------------------
  // Rigging: the forestay, the shrouds, the backstay, the aerial between
  // the mastheads and its lead to the Marconi room on the boat deck house,
  // topping lifts to the derricks, the funnels' guys.
  const wires: Wire[] = [];
  const top = (m: MastRecipe, below = 0.6) => mastAt(m, m.topZ - below);
  wires.push({
    a: top(fore, 3),
    b: [stem - 0.6, 0, Fc(stem - 0.6) + 1],
    kind: "rig",
  });
  wires.push({
    a: top(main, 3),
    b: [stern + 1.2, 0, LP(stern + 1.2) + 1],
    kind: "rig",
  });
  for (const s of sides) {
    for (const dx of [-1.2, -2.6, -4.0]) {
      const x = fore.x + dx;
      wires.push({
        a: mastAt(fore, fore.baseZ + (fore.topZ - fore.baseZ) * 0.62),
        b: [x, s * (edge(x) - 0.2), Sh(x) + 1.0],
        kind: "rig",
      });
    }
    for (const dx of [-1.0, -2.0, 1.4]) {
      const x = main.x + dx;
      wires.push({
        a: mastAt(main, main.baseZ + (main.topZ - main.baseZ) * 0.62),
        b: [x, s * (edge(x) - 0.2), Sh(x) + 1.0],
        kind: "rig",
      });
    }
  }
  for (const { mast: m, head } of derrickHeads)
    wires.push({ a: mastAt(m, m.baseZ + 12), b: head, kind: "rig" });
  {
    const a = top(fore);
    const b = top(main);
    const sag = 2.2;
    const at = (t: number, y: number): V3 => [
      a[0] + (b[0] - a[0]) * t,
      y,
      a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t),
    ];
    for (const y of [-1.2, -0.4, 0.4, 1.2])
      for (let i = 0; i < 12; i += 1)
        wires.push({
          a: at(i / 12, y),
          b: at((i + 1) / 12, y),
          kind: "aerial",
        });
    // The lead down to the Marconi room (its place is ours).
    const leadX = B0 + 9;
    const t = (a[0] - leadX) / (a[0] - b[0]);
    wires.push({
      a: at(t, 0),
      b: [leadX, 0, roofZ(leadX) + 1.2],
      kind: "aerial",
    });
  }
  const funnelGuys: Wire[][] = funnels.map((f) => {
    const guys: Wire[] = [];
    const zBand = f.baseZ + (f.topZ - f.baseZ) * 0.55;
    const lean = Math.tan(f.rake);
    for (const s of sides)
      for (const [ang, dx] of [
        [0.35, 6.4],
        [Math.PI / 2, -0.4],
        [Math.PI - 0.35, -6.8],
      ] as const) {
        const ax = f.x - lean * (zBand - f.baseZ) + f.semiA * Math.cos(ang);
        const ay = s * f.semiB * Math.sin(ang);
        const x = f.x + dx;
        guys.push({
          a: [ax, ay, zBand],
          b: [x, s * (edge(x) - HOUSE_INSET - 0.3), roofZ(x) + 0.2],
          kind: "rig",
        });
      }
    return guys;
  });

  // -------------------------------------------------------------------------
  // Under water: twin screws [WE], four-bladed (ours), on short bossings
  // either side of the sternpost; one rudder under the counter.
  const AP = -spec.lbp / 2;
  const hubX = AP + 3.6;
  const hubZ = 3.4;
  const propR = 2.2;
  const hubY = Math.max(3.4, hull.halfBreadth(hubX, hubZ) + propR + 0.35);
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
    bossing(s * hubY, hubZ, hubX + 0.6, 1.3, 0.5)
  );
  const lead = AP - 0.25;
  const chord = 3.8;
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
      [lead, 0.7],
      ...corner(trail + 1.0, 1.7, 1.0, -Math.PI / 2, -Math.PI),
      ...corner(trail + 1.2, 6.9, 1.2, Math.PI, Math.PI / 2),
      [lead, 8.1],
    ],
    thickness: 0.5,
    taper: { lead: 0.5, trail: 0.14 },
    centre: [lead - chord / 2, 0, 4.4],
    stock: { x: lead, z0: 0.5, z1: 9.8, r: 0.28 },
  };

  const anchors = (["port", "starboard"] as const).map((side) => {
    const s = side === "port" ? 1 : -1;
    const z = spec.sheerZ(anchorX) - 1.2;
    return {
      p: [anchorX, s * hull.halfBreadth(anchorX, z), z] as V3,
      side,
      stockless: { size: 2.8 },
    };
  });

  // Her name on the forecastle's plating and on the counter with her port.
  const names: NameBoard[] = [
    ...(["port", "starboard"] as const).map((side) => ({
      where: "bow" as const,
      x: nameX,
      z: spec.sheerZ(nameX) + 1.3,
      side,
      width: 12,
      height: 1.0,
    })),
    {
      where: "stern",
      x: stern,
      z: spec.sheerZ(stern) - 1.5,
      side: "aft",
      width: 6.0,
      height: 1.25,
      // Rows up the board, so the letters follow the counter's curve.
      rows: 4,
    },
  ];

  const jack: V3 = [stem - 0.5, 0, Fc(stem - 0.5)];
  const ensign: V3 = [stern + 0.9, 0, LP(stern + 0.9)];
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
    ledgeDecks: ["Shelter", "Upper", "Main", "Lower", "Orlop"],
    staffs,
  };
}
