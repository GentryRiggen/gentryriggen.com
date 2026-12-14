import {
  LEXINGTON_LIVERIES,
  LEXINGTON_SUPERSTRUCTURE,
} from "@/lib/shipwreck/ships/lexington";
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
 * USS Lexington (CV-2), a stand-in model (her plan's Task 1): her hull
 * from her lines, the hangar's box to the flight deck, the flight deck,
 * the island and her one great funnel, her four screws and her rudder, so
 * every ship's model test, the line-up and ram mode can build her. Her
 * real model (the flight deck's planks and lifts, the galleries, the
 * guns, the planes on deck, three tiers; her spec's R9) is Task 2's
 * `lexingtonRecipe.ts`, which replaces this one. No people, no planes yet.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel at
 * midships. Her decks (`spec.decks`): Flight, Hangar (the top of the
 * hull), Second, Third, First platform, Second platform, Hold.
 */

/** Under the water: anti-fouling red (ours). */
const BOTTOM = 0x5e2219;
/** Her boot-top (ours). */
const BOOT = 0x18191b;
/** The flight deck's stained planks (ours, the 1942 Deck Blue). */
const DECK = 0x3e4858;
const TEAK = 0xb08a5a;
const GLASS = 0x1b242c;

/** Her hull and funnel colours in each real paint (`LEXINGTON_LIVERIES`). */
function colours(livery: string): { hull: number; deck: number } {
  const l =
    LEXINGTON_LIVERIES.find((v) => v.id === livery) ?? LEXINGTON_LIVERIES[0];
  return {
    hull: l.look?.hull ?? 0x323b48,
    deck: l.id === "light-grey-1938" ? TEAK : DECK,
  };
}

export function lexingtonRecipe(
  spec: ShipSpec,
  livery: string = "navy-blue-1942"
): ShipRecipe {
  const { hull: HULL, deck: DECK_PAINT } = colours(livery);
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
  const [hangar, island] = LEXINGTON_SUPERSTRUCTURE;
  const flightZ = deckZ("Flight", 0);
  const hangarZ = deckZ("Hangar", 0);

  const paint: ShipPaint = {
    funnel: HULL,
    funnelTop: BOOT,
    sheerLine: null,
    name: "LEXINGTON",
    mast: HULL,
    letters: { bow: 0xf2efe6, stern: 0xf2efe6, font: "sans", weight: "heavy" },
    hull: { topsides: HULL, bottom: BOTTOM, boot: BOOT, relief: 0.25 },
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

  // The hangar's sides from her hangar deck up to the flight deck, and the
  // flight deck over it, a little wider (ours, her photographs).
  const blocks: Block[] = [
    {
      id: "hangar",
      x0: hangar.fromX,
      x1: hangar.toX,
      deck: "Hangar",
      h: flightZ - hangarZ,
      inset: 0.4,
      wall: "white",
      wallColor: HULL,
      roof: "paint",
      roofColor: DECK_PAINT,
    },
  ];
  const boxes: BoxPart[] = [];
  // The island on her starboard deck edge (`LEXINGTON_SUPERSTRUCTURE`).
  const iHW = island.halfBreadthM ?? 2.5;
  const iz0 = island.baseZ ?? flightZ;
  boxes.push({
    c: [
      (island.fromX + island.toX) / 2,
      -(spec.beam / 2 - iHW),
      (iz0 + island.topZ) / 2,
    ],
    size: [island.toX - island.fromX, 2 * iHW, island.topZ - iz0],
    color: HULL,
  });
  boxes.push({
    c: [island.toX + 0.03, -(spec.beam / 2 - iHW), island.topZ - 2],
    size: [0.06, 2 * iHW - 0.6, 1],
    color: GLASS,
  });

  // Her one great funnel (look only; drawn on the centre line until her
  // own model puts it on her starboard side).
  const funnels: FunnelRecipe[] = spec.funnels.map((f, i) => ({
    index: i,
    x: f.x,
    baseZ: f.baseZ,
    topZ: f.topZ,
    dummy: f.dummy,
    semiA: 12,
    semiB: 2.6,
    rake: 0,
    blackTop: 1.0,
    bands: [],
    pipes: [],
    hasWhistle: false,
  }));

  // Four screws on four shafts and one rudder (ours, her photographs).
  const AP = -spec.lbp / 2;
  const propellers: Propeller[] = [
    { hub: [AP + 10, 4.5, 3.0], radius: 2.2, blades: 3, phase: 0.2 },
    { hub: [AP + 10, -4.5, 3.0], radius: 2.2, blades: 3, phase: 0.9 },
    { hub: [AP + 30, 10, 3.2], radius: 2.2, blades: 3, phase: 0.5 },
    { hub: [AP + 30, -10, 3.2], radius: 2.2, blades: 3, phase: 1.2 },
  ];
  const lead = AP - 0.4;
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
      width: 12,
      height: 1.3,
      rows: 3,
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
    ledgeDecks: ["Hangar", "Second", "Third", "First platform"],
    sheerLineZ: () => 1000,
    staffs: [],
    paintedBoxes: true,
  };
}
