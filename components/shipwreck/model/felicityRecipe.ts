import {
  FELICITY_CAR_DECKS,
  FELICITY_COLOURS,
  FELICITY_FUNNEL_PAINT,
  FELICITY_TOP_Z,
} from "@/lib/shipwreck/ships/felicity";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { createHullSurface } from "./hullSurface";
import type {
  Block,
  BoxPart,
  FunnelRecipe,
  NameBoard,
  Propeller,
  ShipLayout,
  ShipPaint,
  ShipRecipe,
  V3,
} from "./titanicRecipe";

/**
 * The Felicity Ace, a stand-in model (her plan's Task 1): her blue hull
 * from her lines, her car decks' tall ivory box over it, her bridge on top
 * forward, her small funnel aft, one screw and one rudder, so every
 * ship's model test, the line-up and ram mode can build her. Her real
 * model (her vents, lifeboat, stern ramp, masts, the scorch, three tiers;
 * her spec's R13) is Task 2's `felicityRecipe.ts`, which replaces this
 * one. No logo and no people.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel at
 * midships. Her decks (`spec.decks`): Top, then car decks 12 to 1; deck 5
 * is the top of her hull.
 */

/** Under the water: anti-fouling red (ours). */
const BOTTOM = 0x6e2a22;
const GLASS = 0x1b242c;
/** Her top deck's grey paint (ours). */
const ROOF = 0x7d8378;

export function felicityRecipe(spec: ShipSpec): ShipRecipe {
  const hull = createHullSurface(spec);
  const deckByName = new Map(spec.decks.map((d, i) => [d.name, i]));
  const deckIndex = (name: string): number => {
    const i = deckByName.get(name);
    if (i === undefined) throw new Error(`no deck ${name}`);
    return i;
  };
  const deckZ = (name: string, x: number): number =>
    spec.decks[deckIndex(name)].z + (spec.sheerZ(x) - spec.depth);
  const stem = hull.xMax;
  const stern = hull.xMin;
  const box = spec.superstructure.find((b) => b.id === FELICITY_CAR_DECKS)!;
  const bridge = spec.superstructure.find((b) => b.id === "bridge")!;

  const paint: ShipPaint = {
    funnel: FELICITY_FUNNEL_PAINT.funnel,
    funnelTop: FELICITY_FUNNEL_PAINT.top,
    sheerLine: null,
    name: "FELICITY ACE",
    mast: FELICITY_COLOURS.ivory,
    letters: { bow: 0xf2efe6, stern: 0xf2efe6, font: "sans", weight: "heavy" },
    hull: {
      topsides: FELICITY_COLOURS.blue,
      bottom: BOTTOM,
      boot: FELICITY_COLOURS.green,
      relief: 0.2,
    },
    boat: { hull: 0xe87722, bottom: 0xe87722 },
  };

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: box.toX,
    poopTo: box.fromX,
    bridgeDeckFrom: box.fromX,
    bridgeDeckTo: box.toX,
    boatDeckFrom: box.fromX,
    boatDeckTo: box.toX,
    promenadeEnclosedFrom: box.toX,
    aHouseInset: 0.5,
    loadWaterline: spec.draught,
    bootTop: 0.9,
  };

  // Her car decks' plated sides from the top of her hull to her top deck.
  const blocks: Block[] = [
    {
      id: FELICITY_CAR_DECKS,
      x0: box.fromX,
      x1: box.toX,
      deck: "5",
      h: FELICITY_TOP_Z - spec.depth,
      inset: 0.05,
      wall: "white",
      wallColor: FELICITY_COLOURS.ivory,
      roof: "paint",
      roofColor: ROOF,
    },
  ];
  // Her bridge on the top deck forward, its windows a dark strip in front.
  const half = Math.min(bridge.halfBreadthM ?? spec.beam / 2, spec.beam / 2);
  const bz0 = bridge.baseZ ?? FELICITY_TOP_Z;
  const boxes: BoxPart[] = [
    {
      c: [(bridge.fromX + bridge.toX) / 2, 0, (bz0 + bridge.topZ) / 2],
      size: [bridge.toX - bridge.fromX, 2 * half, bridge.topZ - bz0],
      color: FELICITY_COLOURS.ivory,
    },
    {
      c: [bridge.toX + 0.03, 0, bridge.topZ - 1.6],
      size: [0.06, 2 * half - 2, 1.1],
      color: GLASS,
    },
  ];

  const funnels: FunnelRecipe[] = spec.funnels.map((f, i) => ({
    index: i,
    x: f.x,
    baseZ: f.baseZ,
    topZ: f.topZ,
    dummy: f.dummy,
    semiA: (f.lengthM ?? 6) / 2,
    semiB: 2.2,
    rake: 0,
    blackTop: 1.2,
    bands: [],
    pipes: [],
    hasWhistle: false,
  }));

  // One propeller [WP] and one rudder behind it (their size ours).
  const AP = -spec.lbp / 2;
  const propellers: Propeller[] = [
    { hub: [AP + 4, 0, 3.6], radius: 3.3, blades: 5, phase: 0.2 },
  ];
  const lead = AP + 0.4;
  const chord = 3.9;
  const trail = lead - chord;
  const rudder: ShipRecipe["rudder"] = {
    outline: [
      [lead, 0.8],
      [trail + 0.6, 0.8],
      [trail, 1.6],
      [trail, 7.2],
      [lead, 7.4],
    ],
    thickness: 0.7,
    taper: { lead: 0.6, trail: 0.16 },
    centre: [lead - chord / 2, 0, 4.1],
    stock: { x: lead - 1.2, z0: 0.8, z1: 8.6, r: 0.4 },
  };

  const anchors = (["port", "starboard"] as const).map((side) => {
    const s = side === "port" ? 1 : -1;
    const x = stem - 10;
    const z = spec.sheerZ(x) - 1.6;
    return {
      p: [x, s * hull.halfBreadth(x, z), z] as V3,
      side,
      stockless: { size: 2.6 },
    };
  });

  // Her name across her stern (her bow's is the paint's own).
  const names: NameBoard[] = [
    {
      where: "stern",
      x: stern,
      z: spec.sheerZ(stern) - 1.4,
      side: "aft",
      width: 11,
      height: 1.1,
      rows: 1,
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
    ledgeDecks: ["5", "4"],
    sheerLineZ: () => 1000,
    staffs: [],
    paintedBoxes: true,
  };
}
