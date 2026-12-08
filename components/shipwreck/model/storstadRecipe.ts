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
 * SS Storstad's details in May 1914 (spec R12): a laden shelter-deck
 * collier. A black hull with a short forecastle, the forward well with
 * holds 1 and 2 and the foremast, the white bridge house amidships with
 * her boats on its deck and one black funnel just abaft it on the engine
 * casing, the after deck with holds 3 and 4 and the mainmast, and a small
 * deckhouse aft; cargo derricks at both masts. The cargo kit's parts (the
 * Carpathia's and the Fitzgerald's); pure data and placement maths.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel at
 * midships. Her decks (`spec.decks`): Forecastle and Bridge (one tier over
 * the shelter deck), Shelter (the top of the hull), Upper, Tank top.
 *
 * Her forecastle, bridge house, after house, funnel and decks are her
 * data's; the rest (masts, hatches, boats, the casing) is ours: no plan or
 * clear photograph of her is known (README, "The Storstad").
 */

const FT = 0.3048;
const TO_RAD = Math.PI / 180;
// Paint (sRGB): R12, ours where no source gives it.
const WHITE = 0xe8e4d8;
const BLACK = 0x121315;
const RED_BOTTOM = 0x6a2419;
/** Her boot-top: a brighter red along her laden waterline (R12). */
const RED_BOOT = 0x8c2c20;
/** Masts and derricks: brown (period practice for a tramp; ours). */
const MAST = 0x6e5236;
const TARPAULIN = 0x3f4441;
const WINCH = 0x2b2c2e;

/** Her boats: four, two a side on the bridge deck (ours), 22 by 7 ft. */
export const STORSTAD_BOAT_COUNT = 4;
const BOAT = { length: 22 * FT, beam: 7 * FT, depth: 2.75 * FT };
/** The engine casing under her funnel (ours): half its breadth. */
const CASING_HW = 4.4;
/** The bridge deck's cabins (chart room, master's), half their breadth. */
const CABIN_HW = 4.6;
const CABIN_H = 2.4;
/** The propeller aperture (a single screw, the Fitzgerald's way). */
const APERTURE = { fwd: 2.6, top: 6.1 } as const;

export function storstadRecipe(spec: ShipSpec): ShipRecipe {
  const AP = -spec.lbp / 2;
  const hull = createHullSurface(
    spec,
    { fromX: AP + 5, exponent: 2.4, zFrom: 8.2, zTo: 11 },
    undefined,
    { fromX: -1000, toX: AP + APERTURE.fwd, zTop: APERTURE.top }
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
  const Sh = (x: number) => deckZ("Shelter", x);
  const Br = (x: number) => deckZ("Bridge", x);
  const Fc = (x: number) => deckZ("Forecastle", x);
  const tier = Br(0) - Sh(0);
  const sides: (1 | -1)[] = [1, -1];

  // Her data's boxes: the after house, the bridge house, the forecastle.
  const [aftBox, bridgeBox, fcBox] = spec.superstructure;
  const stem = hull.xMax;
  const stern = hull.xMin;
  const BR0 = bridgeBox.fromX;
  const BR1 = bridgeBox.toX;
  const FC = fcBox.fromX;
  const AH0 = aftBox.fromX;
  const AH1 = aftBox.toX;
  const AHW = aftBox.halfBreadthM ?? 5;
  const funnelX = spec.funnels[0].x;
  /** The casing from abaft the funnel to the bridge house. */
  const CS0 = funnelX - 4.5;
  /** The cabins on the bridge deck, the wheelhouse on their roof. */
  const CB0 = BR0 + 2;
  const CB1 = BR1 - 3;
  const cabinRoof = (x: number) => Br(x) + CABIN_H;
  /** The masts: amid the forward well and amid the after deck. */
  const foreX = (BR1 + FC) / 2;
  const mainX = (CS0 + AH1) / 2;
  const anchorX = stem - 6;
  const nameX = stem - 12;

  const paint: ShipPaint = {
    funnel: spec.funnelPaint?.funnel ?? BLACK,
    funnelTop: spec.funnelPaint?.top ?? BLACK,
    sheerLine: null,
    name: "STORSTAD",
    mast: MAST,
    ventLining: 0x2a1a14,
    // Registered at Kristiania [WS]; white painted letters (ours).
    port: "KRISTIANIA",
    letters: { bow: WHITE, stern: WHITE, font: "sans" },
    hull: { topsides: BLACK, bottom: RED_BOTTOM, boot: RED_BOOT },
  };

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: FC,
    poopTo: stern,
    bridgeDeckFrom: BR0,
    bridgeDeckTo: BR1,
    boatDeckFrom: BR0,
    boatDeckTo: BR1,
    promenadeEnclosedFrom: BR1,
    aHouseInset: CABIN_HW,
    // The paint line a little under her laden 25½ ft (spec.draught), the
    // red boot-top over it to clear the water.
    loadWaterline: 7.6,
    bootTop: 0.7,
  };

  // -------------------------------------------------------------------------
  // Tiers: the forecastle her plating carried up a tier; the wells (the
  // shelter deck behind black bulwarks); the bridge house flush with her
  // sides, white; the casing and the after house inboard on the deck.
  const face = (id: string, x0: number, x1: number): Block => ({
    id,
    x0,
    x1,
    deck: "Shelter",
    h: tier,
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
      roofColor: 0x5b4a3c,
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
  const blocks: Block[] = [
    {
      id: "forecastle",
      x0: FC,
      x1: stem - 0.02,
      deck: "Shelter",
      h: tier,
      wall: "plating",
      roof: "pitch",
    },
    face("forecastle-back", FC, FC + 0.15),
    ...well("forward-well", BR1, FC),
    // From the counter's very end, so the bulwark closes round it.
    ...well("after-deck", stern, BR0),
    {
      id: "bridge-house",
      x0: BR0,
      x1: BR1,
      deck: "Shelter",
      h: tier,
      wall: "white",
      roof: "pine",
    },
  ];

  // -------------------------------------------------------------------------
  // Houses: the engine casing (the funnel stands on it), the after house,
  // the cabins on the bridge deck and the wheelhouse on their roof.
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
    house("engine-casing", CS0, BR0, CASING_HW, tier, Sh),
    house("after-house", AH0, AH1, AHW, tier, Sh),
    house("bridge-cabins", CB0, CB1, CABIN_HW, CABIN_H, Br),
    house("wheelhouse", CB1 - 2.8, CB1 - 0.2, 2.6, 2.3, cabinRoof),
    house(
      "skylight",
      AH0 + 3,
      AH1 - 3,
      1.6,
      0.7,
      (x) => Sh(x) + tier,
      "skylight"
    ),
  ];

  // -------------------------------------------------------------------------
  // The funnel: one, round-ish, a little raked; black all over (R12).
  const funnels: FunnelRecipe[] = spec.funnels.map((f, i) => ({
    index: i,
    x: f.x,
    baseZ: f.baseZ,
    topZ: f.topZ,
    dummy: f.dummy,
    semiA: (14 * FT) / 2,
    semiB: (13 * FT) / 2,
    rake: 4 * TO_RAD,
    blackTop: 0.8,
    bands: [],
    pipes: [{ y: 0, r: 0.16 }],
    hasWhistle: true,
  }));

  // -------------------------------------------------------------------------
  // Masts: two, nearly upright, a crow's nest on the foremast; no
  // wireless (none is recorded for her).
  const masts: MastRecipe[] = [
    {
      id: "fore",
      x: foreX,
      baseZ: Sh(foreX),
      topZ: Sh(foreX) + 24,
      r0: 0.4,
      r1: 0.13,
      rake: 2 * TO_RAD,
      crowsNest: { z: Sh(foreX) + 12, r: 0.75, h: 1.3 },
      yard: false,
    },
    {
      id: "main",
      x: mainX,
      baseZ: Sh(mainX),
      topZ: Sh(mainX) + 22,
      r0: 0.38,
      r1: 0.13,
      rake: 2 * TO_RAD,
      yard: false,
    },
  ];
  const mastAt = (m: MastRecipe, z: number): V3 => [
    m.x - Math.tan(m.rake) * (z - m.baseZ),
    0,
    z,
  ];

  // -------------------------------------------------------------------------
  // Boats: two a side on the bridge deck's edges, abaft the bridge wings,
  // stowed in chocks under their davits.
  const chock = 0.25;
  const wingX = CB1 - 1.0;
  const boatXs = [wingX - 1.2 - BOAT.length / 2, BR0 + 0.4 + BOAT.length / 2];
  const boats: BoatRecipe[] = [];
  boatXs.forEach((x, k) => {
    for (const side of ["starboard", "port"] as const) {
      const s = side === "port" ? 1 : -1;
      const e = edge(x);
      boats.push({
        index: boats.length,
        label: String(2 * k + (side === "starboard" ? 1 : 2)),
        kind: "lifeboat",
        side,
        x,
        y: s * (e - 1.4),
        z: Br(x) + chock,
        ...BOAT,
        hasDavits: true,
        edgeY: s * (e - 0.15),
        deckZ: Br(x),
      });
    }
  });
  const davits: DavitRecipe[] = [];
  for (const b of boats)
    for (const dx of [-1, 1]) {
      const x = b.x + dx * (b.length / 2 - 0.35);
      davits.push({ boat: b.index, x, footY: b.edgeY, headY: b.y, z: Br(x) });
    }

  // -------------------------------------------------------------------------
  // Lights: portholes in the forecastle (the crew), the bridge house and
  // the after house; windows in the bridge cabins and the wheelhouse.
  const lights: LightSpot[] = [];
  let serial = 0;
  const seed = () => hash01(serial++, 1910);
  const dSh = deckIndex("Shelter");
  const dBr = deckIndex("Bridge");
  const dFc = deckIndex("Forecastle");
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
  for (const s of sides) {
    const k = s > 0 ? 0 : 1;
    row(FC + 1.2, stem - 5, 1.8, 0.2, 1 + k, (x) => {
      if (Math.abs(x - nameX) < 4.5 || Math.abs(x - anchorX) < 2.5) return;
      edgeLight("porthole", x, Sh(x) + 1.3, s, 0, 0.38, 0.38, dFc);
    });
    row(BR0 + 0.8, BR1 - 0.8, 1.7, 0.12, 3 + k, (x) =>
      edgeLight("porthole", x, Sh(x) + 1.3, s, 0, 0.38, 0.38, dSh)
    );
  }
  for (const h of houses) {
    if (h.roof === "skylight" || h.id === "engine-casing") continue;
    const cabin = h.id === "bridge-cabins" || h.id === "wheelhouse";
    const step = cabin ? 1.6 : 1.8;
    const deck = cabin ? dBr : dSh;
    const kind: LightSpot["kind"] = cabin ? "window" : "porthole";
    const [w, ht] = cabin ? [0.65, 0.75] : [0.38, 0.38];
    for (const [y, ny] of [
      [h.y1, 1],
      [h.y0, -1],
    ] as const) {
      const n = Math.floor((h.x1 - h.x0 - 1) / step);
      for (let i = 0; i <= n; i += 1) {
        const x = h.x0 + 0.5 + (h.x1 - h.x0 - 1 - n * step) / 2 + i * step;
        const z = h.z0 + ((h.z1 - h.z0) * (x - h.x0)) / (h.x1 - h.x0) + 1.35;
        wallLight(kind, [x, y, z], [0, ny, 0], w, ht, deck);
      }
    }
  }
  // The bridge house's front over the well, the cabins' and wheelhouse's.
  for (let y = -6; y <= 6.01; y += 2)
    wallLight("porthole", [BR1, y, Sh(BR1) + 1.3], [1, 0, 0], 0.38, 0.38, dSh);
  for (let y = -3.6; y <= 3.61; y += 1.2)
    wallLight("window", [CB1, y, Br(CB1) + 1.35], [1, 0, 0], 0.6, 0.7, dBr);
  for (let y = -1.8; y <= 1.81; y += 0.9)
    wallLight(
      "window",
      [CB1 - 0.2, y, cabinRoof(CB1) + 1.5],
      [1, 0, 0],
      0.55,
      0.65,
      dBr
    );

  // -------------------------------------------------------------------------
  // Ventilators: big cowls round the funnel (stokehold air) and smaller
  // ones in the wells by the hatches.
  const vents: Placement[] = [];
  const vent = (
    x: number,
    y: number,
    z: number,
    scale: number,
    turn: number,
    s: 1 | -1
  ) => vents.push({ p: [x, y, z], yaw: s * turn * Math.PI, scale });
  for (const s of sides) {
    vent(funnelX - 0.6, s * 3.4, Sh(funnelX) + tier, 1.25, 0, s);
    vent(CS0 - 1.6, s * 3.0, Sh(CS0 - 1.6), 1.2, 1, s);
    vent(BR0 + 1.0, s * 6.0, Br(BR0 + 1), 1.0, 0.75, s);
    vent(BR1 + 1.6, s * 4.8, Sh(BR1 + 1.6), 0.9, 0.25, s);
    vent(FC - 1.4, s * 3.6, Sh(FC - 1.4), 0.85, 0, s);
    vent(AH1 + 1.4, s * 3.8, Sh(AH1 + 1.4), 0.85, 1, s);
  }

  const bollards: Placement[] = [];
  for (const s of sides) {
    for (const x of [stem - 4, stem - 8])
      bollards.push({ p: [x, s * (edge(x) - 0.9), Fc(x)], yaw: 0, scale: 1 });
    for (const x of [stern + 2, stern + 5, BR1 + 3, FC - 3, BR0 - 2.5])
      bollards.push({ p: [x, s * (edge(x) - 1.0), Sh(x)], yaw: 0, scale: 1 });
  }
  const capstans: Placement[] = [];
  for (const s of sides) {
    capstans.push({
      p: [stem - 6.5, s * 1.4, Fc(stem - 6.5)],
      yaw: 0,
      scale: 1.0,
    });
    capstans.push({
      p: [stern + 3.4, s * 1.4, Sh(stern + 3.4)],
      yaw: 0,
      scale: 0.8,
    });
  }

  // Hatches: holds 1 and 2 forward of and abaft the foremast, holds 3 and
  // 4 either side of the mainmast; tarpaulined (ours: her plan is lost).
  /** At most 11 m long (36 ft), in the middle of the deck between. */
  const hatchAt = (from: number, to: number): Hatch => {
    const mid = (from + to) / 2;
    const half = Math.min(5.5, (to - from) / 2);
    return {
      x0: mid - half,
      x1: mid + half,
      hw: 3.0,
      z: Sh(mid),
      h: 0.9,
      color: TARPAULIN,
    };
  };
  const hatches: Hatch[] = [
    hatchAt(foreX + 3, FC - 2.5),
    hatchAt(BR1 + 3.5, foreX - 3),
    hatchAt(mainX + 3, CS0 - 3.5),
    hatchAt(AH1 + 3, mainX - 3),
  ];

  // -------------------------------------------------------------------------
  // Painted boxes: the navigating bridge and its wings, the derricks
  // (two a mast, laid down over the hatches they work) and their winches.
  const boxes: BoxPart[] = [];
  {
    const x = wingX;
    const z = cabinRoof(x);
    const e = edge(x) + 0.3;
    boxes.push({ c: [x, 0, z - 0.1], size: [1.6, 2 * e, 0.2], color: WHITE });
    boxes.push({
      c: [x + 0.7, 0, z + 0.55],
      size: [0.16, 2 * e, 1.1],
      color: WHITE,
    });
    for (const s of sides)
      boxes.push({
        c: [x, s * (e - 0.4), (Br(x) + z) / 2],
        size: [0.18, 0.18, z - Br(x)],
        color: WHITE,
      });
  }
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
  for (const m of masts)
    for (const dir of [1, -1] as const) {
      derrick(m, dir, 10, 28);
      boxes.push({
        c: [m.x + dir * 1.6, 0, m.baseZ + 0.45],
        size: [1.2, 1.6, 0.9],
        color: WINCH,
      });
    }
  // -------------------------------------------------------------------------
  // Railings: the forecastle, the bridge deck's open edges, the after
  // house's roof.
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
  edgeRun(BR0 + 0.1, BR1 - 0.1, Br, 0.08);
  acrossRun(BR1 - 0.1, Br(BR1), edge(BR1) - 0.1);
  acrossRun(BR0 + 0.1, Br(BR0), edge(BR0) - 0.1);
  acrossRun(AH0 + 0.1, Sh(AH0) + tier, AHW - 0.1);
  acrossRun(AH1 - 0.1, Sh(AH1) + tier, AHW - 0.1);

  // -------------------------------------------------------------------------
  // Rigging: the stays fore and aft, shrouds, topping lifts to the
  // derricks, a triatic stay between the mastheads; the funnel's guys.
  const wires: Wire[] = [];
  const [fore, main] = masts;
  const top = (m: MastRecipe, below = 0.6) => mastAt(m, m.topZ - below);
  wires.push({
    a: top(fore, 1.5),
    b: [stem - 0.6, 0, Fc(stem - 0.6) + 1],
    kind: "rig",
  });
  wires.push({
    a: top(main, 1.5),
    b: [stern + 1.2, 0, Sh(stern + 1.2) + 1],
    kind: "rig",
  });
  wires.push({ a: top(fore, 1), b: top(main, 1), kind: "rig" });
  for (const m of masts)
    for (const s of sides)
      for (const dx of [-1.0, -2.2, -3.4]) {
        const x = m.x + dx;
        wires.push({
          a: mastAt(m, m.baseZ + (m.topZ - m.baseZ) * 0.7),
          b: [x, s * (edge(x) - 0.2), Sh(x) + 1.0],
          kind: "rig",
        });
      }
  for (const { mast: m, head } of derrickHeads)
    wires.push({ a: mastAt(m, m.baseZ + 14), b: head, kind: "rig" });
  const funnelGuys: Wire[][] = funnels.map((f) => {
    const guys: Wire[] = [];
    const zBand = f.baseZ + (f.topZ - f.baseZ) * 0.6;
    const lean = Math.tan(f.rake);
    for (const s of sides)
      for (const [ang, dx, deck] of [
        [0.5, 5.0, Br],
        [Math.PI - 0.5, -6.5, (x: number) => Sh(x) + 1.1],
      ] as const) {
        const ax = f.x - lean * (zBand - f.baseZ) + f.semiA * Math.cos(ang);
        const ay = s * f.semiB * Math.sin(ang);
        const x = f.x + dx;
        guys.push({
          a: [ax, ay, zBand],
          b: [x, s * (edge(x) - 0.3), deck(x) + 0.2],
          kind: "rig",
        });
      }
    return guys;
  });

  // -------------------------------------------------------------------------
  // Under water: one screw in an aperture between the sternpost and the
  // rudder post, the rudder hung at the after perpendicular under the
  // counter, its heel on the sole piece (a tramp's stern, as the
  // Fitzgerald's).
  const prop: Propeller = {
    hub: [AP + APERTURE.fwd - 0.75, 0, 3.4],
    radius: 2.45,
    blades: 4,
    phase: Math.PI / 4,
  };
  const lead = AP - 0.1;
  const chord = 2.6;
  const trail = lead - chord;
  const corner = (
    cx: number,
    cz: number,
    rr: number,
    a0: number,
    a1: number
  ): [number, number][] =>
    [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const a = a0 + (a1 - a0) * t;
      return [cx + rr * Math.cos(a), cz + rr * Math.sin(a)];
    });
  const rudder: ShipRecipe["rudder"] = {
    outline: [
      [lead, 0.55],
      ...corner(trail + 0.8, 1.15, 0.8, -Math.PI / 2, -Math.PI),
      ...corner(trail + 0.9, 6.3, 0.9, Math.PI, Math.PI / 2),
      [lead, 7.2],
    ],
    thickness: 0.5,
    taper: { lead: 0.5, trail: 0.14 },
    centre: [lead - chord / 2, 0, 3.8],
    stock: { x: lead, z0: 0.45, z1: 9.6, r: 0.26 },
    posts: [
      {
        c: [(AP + APERTURE.fwd + lead - 0.4) / 2, 0, 0.24],
        size: [AP + APERTURE.fwd - (lead - 0.4), 0.55, 0.48],
      },
    ],
  };

  const anchors = (["port", "starboard"] as const).map((side) => {
    const s = side === "port" ? 1 : -1;
    const z = spec.sheerZ(anchorX) - 1.0;
    return {
      p: [anchorX, s * hull.halfBreadth(anchorX, z), z] as V3,
      side,
      stockless: { size: 2.5 },
    };
  });

  // Her name on her bows (R12) and on the counter over her port.
  const names: NameBoard[] = [
    ...(["port", "starboard"] as const).map((side) => ({
      where: "bow" as const,
      x: nameX,
      z: spec.sheerZ(nameX) + 1.3,
      side,
      width: 6.4,
      height: 0.85,
    })),
    {
      where: "stern",
      x: stern,
      z: spec.sheerZ(stern) - 1.3,
      side: "aft",
      width: 4.4,
      height: 1.1,
      // Rows up the board, so the letters follow the counter's curve.
      rows: 4,
    },
  ];

  const jack: V3 = [stem - 0.5, 0, Fc(stem - 0.5)];
  const ensign: V3 = [stern + 0.9, 0, Sh(stern + 0.9)];
  const staffs = [
    { foot: jack, top: [jack[0] + 0.4, 0, jack[2] + 5] as V3 },
    { foot: ensign, top: [ensign[0] - 0.6, 0, ensign[2] + 6] as V3 },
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
    wires,
    funnelGuys,
    propellers: [prop],
    rudder,
    bossings: [],
    anchors,
    names,
    paint,
    blocks,
    boxes,
    drums: [],
    ledgeDecks: ["Shelter", "Upper"],
    staffs,
  };
}
