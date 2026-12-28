import {
  TOKIO_BLACK,
  TOKIO_BOTTOM,
  TOKIO_DRAUGHT,
  TOKIO_FUNNEL_PAINT,
  TOKIO_HOUSE,
  TOKIO_ORANGE,
  TOKIO_STACKS,
} from "@/lib/shipwreck/ships/tokio";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { CARGO } from "@/lib/shipwreck/toys/cargo";
import { createHullSurface } from "./hullSurface";
import type {
  BoxPart,
  FunnelRecipe,
  Hatch,
  LightSpot,
  MastRecipe,
  NameBoard,
  Propeller,
  RailRun,
  ShipLayout,
  ShipPaint,
  ShipRecipe,
  V3,
} from "./titanicRecipe";

/**
 * The Tokio Express, from a photograph of her off Calshot in 1988 (her
 * spec's [PH]): a long black hull with a raked bow, a white house five
 * decks high well aft, a tall narrow orange funnel with a black top on it,
 * an orange foremast on her forecastle and containers stacked along her
 * deck. The boxes are data of their own (`toys/cargo.ts`), drawn as one
 * instanced mesh (`cargoGeometry`, `TitanicHandles.cargo`), so the storm
 * can take them away. No logo is drawn on her or on any box.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel at midships.
 */

const WHITE = 0xe9e8e1;
const SHADE = 0xc9c9c2;
const DECK = 0x6f4a3a;
const HATCH = 0x7b5140;
const GLASS = 0x18222b;
const STEEL = 0x8d9190;
const EXHAUST = 0x17171a;
const ORANGE_BOAT = 0xe2581f;
const SIDES = [1, -1] as const;

export function tokioRecipe(spec: ShipSpec): ShipRecipe {
  const hull = createHullSurface(
    spec,
    // Her counter, squared off at the transom.
    {
      fromX: -118,
      exponent: 5,
      zFrom: spec.draught + 1,
      zTo: spec.draught + 6,
      blend: 1,
    },
    undefined,
    // Her propeller turns in open water under the counter.
    { fromX: -1000, toX: -129, zTop: 10.2 }
  );
  const deckByName = new Map(spec.decks.map((d, i) => [d.name, i]));
  const deckIndex = (name: string): number => {
    const i = deckByName.get(name);
    if (i === undefined) throw new Error(`no deck ${name}`);
    return i;
  };
  const deckZ = (name: string, x: number): number =>
    spec.decks[deckIndex(name)].z + (spec.sheerZ(x) - spec.depth);
  const Z = (name: string) => spec.decks[deckIndex(name)].z;
  const stem = hull.xMax;
  const stern = hull.xMin;
  const main = spec.depth;

  const paint: ShipPaint = {
    funnel: TOKIO_FUNNEL_PAINT.funnel,
    funnelTop: TOKIO_FUNNEL_PAINT.top,
    sheerLine: null,
    name: "TOKIO EXPRESS",
    port: "HAMBURG",
    mast: TOKIO_ORANGE,
    fittings: WHITE,
    letters: { bow: WHITE, stern: WHITE, font: "sans", condensed: true },
    hull: { topsides: TOKIO_BLACK, bottom: TOKIO_BOTTOM, relief: 0.35 },
    boat: { hull: ORANGE_BOAT, bottom: ORANGE_BOAT, cover: ORANGE_BOAT },
  };

  const H = TOKIO_HOUSE;
  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: 116,
    poopTo: H.fromX,
    bridgeDeckFrom: H.fromX,
    bridgeDeckTo: H.toX,
    boatDeckFrom: H.fromX,
    boatDeckTo: H.toX,
    promenadeEnclosedFrom: stem,
    aHouseInset: 1,
    loadWaterline: TOKIO_DRAUGHT,
    bootTop: 0,
  };

  const boxes: BoxPart[] = [];
  const lights: LightSpot[] = [];
  const add = (c: V3, size: V3, color: number, lod?: 1 | 2) =>
    boxes.push(lod ? { c, size, color, lod } : { c, size, color });
  const wall = (
    x0: number,
    x1: number,
    half: number,
    z0: number,
    z1: number,
    color = WHITE
  ) =>
    add([(x0 + x1) / 2, 0, (z0 + z1) / 2], [x1 - x0, 2 * half, z1 - z0], color);
  let serial = 0;
  const pane = (p: V3, n: V3, w: number, h: number, deck: string) => {
    serial += 1;
    lights.push({
      kind: "window",
      p: [p[0] + n[0] * 0.03, p[1] + n[1] * 0.03, p[2] + n[2] * 0.03],
      n,
      w,
      h,
      deck: deckIndex(deck),
      seed: (serial * 0.61803) % 1,
    });
  };

  // -------------------------------------------------------------------------
  // Her deck edge to edge, painted red-brown, and the hatches the boxes
  // stand on: a coaming and a steel lid under every bay.
  const blocks: NonNullable<ShipRecipe["blocks"]> = [
    {
      id: "main-deck",
      x0: stern + 0.4,
      x1: stem - 0.4,
      deck: "Upper",
      dz: -0.04,
      h: 0.04,
      wall: "white",
      wallColor: DECK,
      roof: "paint",
      roofColor: DECK,
      ends: false,
    },
    // Her bulwark round the bow, carried up in the hull's own plating.
    {
      id: "bow-bulwark",
      x0: 116,
      x1: stem - 0.02,
      deck: "Upper",
      h: 1.5,
      wall: "plating",
      roof: "none",
      strip: 0.3,
    },
  ];
  const hatches: Hatch[] = [];
  const bayX = CARGO.filter((b) => b.length > 10).reduce<Map<number, number>>(
    (m, b) => m.set(b.x, Math.max(m.get(b.x) ?? 0, Math.abs(b.y) + 1.22)),
    new Map()
  );
  for (const [x, half] of bayX) {
    const lift = spec.sheerZ(x) - main;
    const z0 = main + lift;
    const top = TOKIO_STACKS.baseZ + lift;
    add(
      [x, 0, (z0 + top - 0.5) / 2],
      [12.9, 2 * half - 2.6, top - 0.5 - z0],
      WHITE
    );
    add([x, 0, top - 0.25], [13.2, 2 * half, 0.48], HATCH);
    // The lashing bridge's posts at its after end, seen between the stacks.
    for (let y = -half + 0.6; y <= half; y += (2 * half - 1.2) / 4)
      add([x - 6.95, y, top + 1.2], [0.28, 0.28, 3.4], STEEL, 1);
    add([x - 6.95, 0, top + 2.8], [0.6, 2 * half - 0.8, 0.16], STEEL, 1);
  }

  // -------------------------------------------------------------------------
  // Her house: five decks stepping in, the wheelhouse and its wings on top.
  const x0 = H.fromX;
  const x1 = H.toX;
  const tiers: [string, number, number, number, number][] = [
    // deck, after end, forward end, half-breadth, top
    ["Upper", x0, x1, 15.4, Z("Boat")],
    ["Boat", x0 + 1, x1, 12.6, Z("Crew")],
    ["Crew", x0 + 2.5, x1, 12.6, Z("Officers'")],
    ["Officers'", x0 + 4, x1, 12.6, Z("Captain's")],
    ["Captain's", x0 + 5, x1, 12.6, Z("Bridge")],
  ];
  for (const [deck, a, b, half, top] of tiers) {
    const z0 = Z(deck);
    wall(a, b, half, z0, top);
    // The next deck's edge, a thin shaded line round it.
    add(
      [(a + b) / 2 - 0.4, 0, top - 0.08],
      [b - a + 1.4, 2 * half + 1.6, 0.18],
      SHADE
    );
    const z = z0 + (top - z0) * 0.58;
    if (deck === "Upper") {
      for (const s of SIDES)
        for (let x = a + 3; x < b - 1; x += 4)
          pane([x, s * half, z], [0, s, 0], 0.7, 0.7, "Upper");
      continue;
    }
    for (const s of SIDES)
      for (let x = a + 2; x < b - 0.8; x += 2.6)
        pane([x, s * half, z], [0, s, 0], 1, 0.9, deck);
    for (let y = -half + 1.5; y <= half - 1.4; y += 2.35)
      pane([b, y, z], [1, 0, 0], 1.1, 0.9, deck);
    for (let y = -half + 2.5; y <= half - 2.4; y += 5)
      pane([a, y, z], [-1, 0, 0], 1, 0.9, deck);
  }
  // The wheelhouse, a band of dark glass round it, and the open wings out
  // to her sides on their brackets.
  const zb = Z("Bridge");
  wall(-54, x1 + 0.6, 10.4, zb, H.topZ);
  add([x1 + 0.62, 0, zb + 1.7], [0.1, 19.6, 1.05], GLASS);
  for (const s of SIDES) {
    add([-45.5, s * 10.42, zb + 1.7], [13.4, 0.1, 1.05], GLASS);
    add([-42, s * 13.6, zb + 0.05], [5.4, 6.4, 0.3], WHITE);
    add([-39.4, s * 13.6, zb + 0.75], [0.16, 6.4, 1.2], WHITE);
    add([-44.6, s * 13.6, zb + 0.75], [0.16, 6.4, 1.2], WHITE);
    add([-42, s * 16.75, zb + 0.75], [5.4, 0.16, 1.2], WHITE);
    add([-42, s * 13.6, zb - 1.4], [0.5, 4, 2.6], WHITE, 1);
  }
  for (let y = -8.4; y <= 8.5; y += 2.1)
    add([x1 + 0.68, y, zb + 1.7], [0.1, 0.16, 1.1], WHITE, 1);
  add([-46.5, 0, H.topZ + 0.1], [16.4, 21.8, 0.2], SHADE);
  // The funnel's casing on the after part of her house.
  wall(-65, -54, 5.2, zb, H.topZ);
  for (const s of SIDES)
    for (let k = 0; k < 4; k += 1)
      add([-60 + k * 1.5, s * 5.24, zb + 1.5], [0.9, 0.08, 1.4], 0x5a5f61, 1);

  // Ventilators and lockers on her deck beside the house, and the store
  // cranes abaft it.
  for (const s of SIDES) {
    add([-72.6, s * 9.5, main + 1.6], [2.4, 3.2, 3.2], WHITE);
    add([-73, s * 6.5, main + 4.4], [0.7, 0.7, 5.6], TOKIO_ORANGE);
    add([-75.4, s * 6.5, main + 7.1], [5.4, 0.42, 0.42], TOKIO_ORANGE);
  }

  // The forecastle: two windlasses, bitts and a low wave wall abaft them.
  const zf = (x: number) => spec.sheerZ(x);
  add([115.6, 0, zf(115.6) + 1.7], [0.5, 23.4, 3.4], WHITE);
  for (const s of SIDES) {
    add([126, s * 4, zf(126) + 1], [3.2, 2.4, 2], STEEL);
    add([129, s * 3.4, zf(129) + 0.5], [2.6, 0.7, 1], EXHAUST, 1);
    for (const x of [121, 133])
      add(
        [x, s * (x > 130 ? 4.5 : 8), zf(x) + 0.45],
        [1.6, 0.6, 0.9],
        EXHAUST,
        1
      );
    // Winches on her poop, right aft.
    add([-138, s * 7, main + 0.9], [2.8, 3, 1.8], STEEL);
  }

  // Masts: the orange foremast on her forecastle, the radar mast on the
  // wheelhouse and the stern light's pole.
  const mast = (
    id: MastRecipe["id"],
    x: number,
    baseZ: number,
    topZ: number,
    r0: number,
    yard = false
  ): MastRecipe => ({
    id,
    x,
    baseZ,
    topZ,
    r0,
    r1: r0 * 0.55,
    rake: 0,
    yard,
  });
  const masts: MastRecipe[] = [
    mast("fore", 119.5, zf(119.5), zf(119.5) + 17, 0.75),
    mast("main", -47, H.topZ, H.topZ + 10, 0.5),
  ];
  add([-47, 0, H.topZ + 5.2], [0.5, 7, 0.5], TOKIO_ORANGE);
  add([-46.4, 0, H.topZ + 7], [0.4, 4.8, 0.45], WHITE, 1);
  add([119.5, 0, zf(119.5) + 12.4], [0.6, 5, 0.4], TOKIO_ORANGE);

  const funnels: FunnelRecipe[] = spec.funnels.map((f, i) => ({
    index: i,
    x: f.x,
    baseZ: f.baseZ,
    topZ: f.topZ - 1.6,
    dummy: f.dummy,
    semiA: (f.lengthM ?? 8) / 2,
    semiB: 2.7,
    rake: 0.05,
    blackTop: 2.2,
    bands: [],
    pipes: [],
    hasWhistle: false,
    shape: 4,
  }));
  // Her exhausts, a dark cluster standing out of the top.
  const f0 = spec.funnels[0];
  for (const [dx, y] of [
    [-1.6, 0.9],
    [-1.6, -0.9],
    [0.4, 0],
    [1.9, 0.9],
    [1.9, -0.9],
  ])
    add([f0.x + dx - 0.6, y, f0.topZ - 1], [0.9, 0.9, 2.4], EXHAUST);

  // One enclosed boat each side of her house.
  const boatX = -58;
  const boatY = 14.2;
  const zBoat = Z("Boat");
  const boats: ShipRecipe["boats"] = SIDES.map((s, i) => ({
    index: i,
    label: s > 0 ? "Port lifeboat" : "Starboard lifeboat",
    kind: "lifeboat" as const,
    side: s > 0 ? ("port" as const) : ("starboard" as const),
    x: boatX,
    y: s * boatY,
    z: zBoat + 1.2,
    length: 9,
    beam: 3,
    depth: 2,
    hasDavits: true,
    edgeY: s * 15.4,
    deckZ: zBoat,
  }));
  const davits: ShipRecipe["davits"] = SIDES.flatMap((s, i) =>
    [-3.8, 3.8].map((dx) => ({
      boat: i,
      x: boatX + dx,
      footY: s * 15.4,
      headY: s * boatY,
      z: zBoat,
    }))
  );

  const railX: number[] = [];
  for (let x = stern + 0.8; x < 116; x += 4) railX.push(x);
  const rails: RailRun[] = SIDES.map((s) => ({
    points: railX.map((x): V3 => [
      x,
      s * Math.max(0.2, hull.topHalfBreadth(x) - 0.25),
      spec.sheerZ(x),
    ]),
  }));

  // One propeller drawn (she had two after her refit by one account; ours).
  const propellers: Propeller[] = [
    { hub: [-131.4, 0, 4.6], radius: 3.7, blades: 5, phase: 0.2 },
  ];
  const lead = -134.4;
  const chord = 5;
  const trail = lead - chord;
  const rudder: ShipRecipe["rudder"] = {
    outline: [
      [lead, 0.8],
      [trail + 0.8, 0.8],
      [trail, 1.8],
      [trail + 0.4, 9.2],
      [lead, 9.4],
    ],
    thickness: 0.8,
    taper: { lead: 0.7, trail: 0.18 },
    centre: [lead - chord / 2, 0, 5],
    stock: { x: lead - 1.4, z0: 0.8, z1: 11, r: 0.45 },
  };

  const anchors = (["port", "starboard"] as const).map((side) => {
    const s = side === "port" ? 1 : -1;
    const x = 133;
    const z = spec.sheerZ(x) - 5.6;
    return {
      p: [x, s * hull.halfBreadth(x, z), z] as V3,
      side,
      stockless: { size: 3.6 },
    };
  });

  const names: NameBoard[] = [
    ...(["port", "starboard"] as const).map((side): NameBoard => ({
      where: "bow",
      x: 116,
      z: spec.sheerZ(116) - 2.6,
      side,
      width: 22,
      height: 2.4,
      rows: 3,
    })),
    {
      where: "stern",
      x: stern,
      z: main - 3.4,
      side: "aft",
      width: 14,
      height: 2.6,
      plane: stern - 0.06,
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
    davits,
    lights,
    vents: [],
    benches: [],
    bollards: [],
    capstans: [],
    cranes: [],
    hatches,
    rails,
    wires: [],
    funnelGuys: funnels.map(() => []),
    propellers,
    rudder,
    bossings: [],
    anchors,
    names,
    paint,
    blocks,
    boxes,
    radomes: [{ p: [-49, 4.5, H.topZ + 1.6], r: 1 }],
    ledgeDecks: ["Second", "Tank top"],
    sheerLineZ: () => 1000,
    staffs: [],
    cargo: CARGO,
  };
}
