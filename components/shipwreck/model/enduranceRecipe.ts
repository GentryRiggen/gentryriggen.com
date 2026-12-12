import { ENDURANCE_MASTS_X } from "@/lib/shipwreck/ships/endurance";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { createHullSurface } from "./hullSurface";
import type {
  Block,
  FunnelRecipe,
  MastRecipe,
  ShipLayout,
  ShipPaint,
  ShipRecipe,
} from "./titanicRecipe";

/**
 * A placeholder model of the Endurance (task 1 of her plan): her hull from
 * her data, her main deck behind a bulwark, her three deckhouses as plain
 * boxes, her funnel and three bare masts. Task 2 replaces it with her
 * barquentine's recipe (yards, gaffs, rigging, boats on davits, the star
 * and name on her counter).
 */

const BLACK = 0x161616;
const BUFF = 0xc8a96a;
const DECK = 0x8a7a5e;

export function enduranceRecipe(spec: ShipSpec): ShipRecipe {
  const hull = createHullSurface(spec);
  const deckByName = new Map(spec.decks.map((d, i) => [d.name, i]));
  const deckIndex = (name: string): number => {
    const i = deckByName.get(name);
    if (i === undefined) throw new Error(`no deck ${name}`);
    return i;
  };
  const deckZ = (name: string, x: number): number =>
    spec.decks[deckIndex(name)].z + (spec.sheerZ(x) - spec.depth);
  const stern = hull.xMin;
  const stem = hull.xMax;
  /** Her sternpost (the after perpendicular). */
  const AP = -spec.lbp / 2;

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: stem,
    poopTo: stern,
    bridgeDeckFrom: 0,
    bridgeDeckTo: 0,
    boatDeckFrom: 0,
    boatDeckTo: 0,
    promenadeEnclosedFrom: stem,
    aHouseInset: 0,
    loadWaterline: spec.draught,
    bootTop: 0.3,
  };

  const paint: ShipPaint = {
    funnel: spec.funnelPaint?.funnel ?? BUFF,
    funnelTop: spec.funnelPaint?.top ?? BLACK,
    sheerLine: null,
    name: "ENDURANCE",
    port: "LONDON",
    letters: { bow: 0xd8b25a, stern: 0xd8b25a, font: "serif" },
    hull: { topsides: BLACK, bottom: BLACK, boot: BLACK },
  };

  const blocks: Block[] = [
    {
      id: "main-deck",
      x0: stern,
      x1: stem - 0.02,
      deck: "Main",
      h: 0.02,
      wall: "white",
      wallColor: BLACK,
      roof: "pine",
      ends: false,
    },
    {
      id: "bulwark",
      x0: stern,
      x1: stem - 0.02,
      deck: "Main",
      h: 1.0,
      strip: 0.15,
      wall: "white",
      wallColor: BLACK,
      roof: "paint",
      roofColor: BLACK,
      ends: false,
    },
    ...spec.superstructure.map((box, i): Block => ({
      id: `house-${i}`,
      x0: box.fromX,
      x1: box.toX,
      deck: "Main",
      h: Math.max(0.5, box.topZ - deckZ("Main", (box.fromX + box.toX) / 2)),
      halfWidth: box.halfBreadthM ?? 2,
      wall: "white",
      wallColor: BUFF,
      roof: "paint",
      roofColor: DECK,
    })),
  ];

  const funnels: FunnelRecipe[] = spec.funnels.map((f, index) => ({
    index,
    x: f.x,
    baseZ: f.baseZ,
    topZ: f.topZ,
    dummy: false,
    semiA: 0.5,
    semiB: 0.5,
    rake: 0,
    blackTop: 0.8,
    bands: [],
    pipes: [],
    hasWhistle: false,
  }));

  const ids = ["fore", "main", "mizzen"] as const;
  const masts: MastRecipe[] = ENDURANCE_MASTS_X.map((x, i) => ({
    id: ids[i],
    x,
    baseZ: deckZ("Main", x),
    topZ: deckZ("Main", x) + (i === 0 ? 30 : 26),
    r0: 0.22,
    r1: 0.1,
    rake: 0,
    yard: false,
  }));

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
    propellers: [{ hub: [AP + 0.9, 0, 1.5], radius: 1.0, blades: 2, phase: 0 }],
    rudder: {
      outline: [
        [AP - 1.1, 0.3],
        [AP - 0.2, 0.3],
        [AP - 0.2, 3.6],
        [AP - 1.1, 3.6],
      ],
      thickness: 0.25,
    },
    bossings: [],
    anchors: [],
    names: [],
    paint,
    blocks,
    boxes: [],
    ledgeDecks: ["Main", "Lower"],
    staffs: [
      {
        foot: [stem - 0.4, 0, deckZ("Main", stem - 0.4)],
        top: [stem + 0.2, 0, deckZ("Main", stem - 0.4) + 3],
      },
      {
        foot: [stern + 0.4, 0, deckZ("Main", stern + 0.4)],
        top: [stern - 0.2, 0, deckZ("Main", stern + 0.4) + 4],
      },
    ],
  };
}
