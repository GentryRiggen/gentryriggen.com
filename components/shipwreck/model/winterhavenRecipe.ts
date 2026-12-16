import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  WINTERHAVEN_COLOURS,
  WINTERHAVEN_WINDOWS,
} from "@/lib/shipwreck/ships/winterhaven";
import { createHullSurface } from "./hullSurface";
import {
  hash01,
  normalize,
  type Block,
  type House,
  type LightSpot,
  type RailRun,
  type ShipLayout,
  type ShipPaint,
  type ShipRecipe,
  type V3,
} from "./titanicRecipe";

/**
 * The $1 Yacht, a stand-in: her own hull (its offsets are her data's), her
 * flat white deck, the saloon and flybridge as plain white boxes, the long
 * row of big dark windows, her rails and her name across her stern. Enough
 * to see her float, fill and sink; her real model takes its place.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel at
 * midships. Every size is her data's or ours (her builder and plans are
 * not known).
 */

const { white: WHITE, glass: GLASS } = WINTERHAVEN_COLOURS;
/** Her windows' size and step along the row (m). */
const PANE = { width: 1.1, step: 1.3 } as const;

export function winterhavenRecipe(spec: ShipSpec): ShipRecipe {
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
  const stem = hull.xMax;
  const stern = hull.xMin;
  const cabin = deckIndex("Cabin");

  const paint: ShipPaint = {
    funnel: WHITE,
    funnelTop: GLASS,
    sheerLine: null,
    name: "WINTER HAVEN",
    port: "",
    mast: WHITE,
    letters: { bow: GLASS, stern: GLASS, font: "sans" },
    hull: { topsides: WHITE, bottom: 0x2c3a44, boot: GLASS, relief: 0 },
  };

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: stem,
    poopTo: stern,
    bridgeDeckFrom: stern,
    bridgeDeckTo: stem,
    boatDeckFrom: stern,
    boatDeckTo: stem,
    promenadeEnclosedFrom: stem,
    aHouseInset: 0.5,
    loadWaterline: spec.draught,
    bootTop: 0.06,
  };

  const blocks: Block[] = [
    {
      id: "deck",
      x0: stern,
      x1: stem - 0.1,
      deck: "Deck",
      h: 0.02,
      wall: "white",
      wallColor: WHITE,
      roof: "paint",
      roofColor: WHITE,
    },
  ];

  const houses: House[] = spec.superstructure.map((b) => {
    const base = b.baseZ ?? spec.depth;
    const hw = b.halfBreadthM ?? spec.beam / 2;
    return {
      id: b.id ?? "house",
      x0: b.fromX,
      x1: b.toX,
      y0: -hw,
      y1: hw,
      z0: base,
      z1: base,
      h: b.topZ - base,
      roof: "flat",
      wallColor: WHITE,
    };
  });

  // Her long row of windows, each side; the saloon's smaller ones.
  const lights: LightSpot[] = [];
  let serial = 0;
  const seed = () => hash01(serial++, 2023);
  const { fromX, toX, zLow, zHigh } = WINTERHAVEN_WINDOWS;
  for (const s of [1, -1] as const) {
    for (let x = fromX + PANE.width / 2; x < toX; x += PANE.step) {
      const z = (zLow + zHigh) / 2;
      const d = 0.2;
      const slope =
        (hull.halfBreadth(x + d, z) - hull.halfBreadth(x - d, z)) / (2 * d);
      const n: V3 = normalize([-slope, s, 0]);
      lights.push({
        kind: "window",
        p: [x + n[0] * 0.02, s * hull.halfBreadth(x, z) + n[1] * 0.02, z],
        n,
        w: PANE.width,
        h: zHigh - zLow,
        deck: cabin,
        seed: seed(),
      });
    }
    const saloon = houses[0];
    if (!saloon) continue;
    for (let x = saloon.x0 + 0.9; x < saloon.x1 - 0.5; x += PANE.step)
      lights.push({
        kind: "window",
        p: [x, s * (saloon.y1 + 0.02), saloon.z0 + saloon.h * 0.6],
        n: [0, s, 0],
        w: PANE.width,
        h: 0.6,
        deck: deckIndex("Deck"),
        seed: seed(),
      });
  }

  // Her thin rails, right round her deck.
  const rails: RailRun[] = ([1, -1] as const).map((s) => {
    const points: V3[] = [];
    for (let i = 0; i <= 12; i += 1) {
      const x = stern + 0.2 + ((stem - 0.6 - stern) * i) / 12;
      points.push([x, s * Math.max(0, edge(x) - 0.1), deckZ("Deck", x)]);
    }
    return { points };
  });

  return {
    spec,
    hull,
    layout,
    deckIndex,
    deckZ,
    houses,
    domes: [],
    funnels: [],
    masts: [],
    boats: [],
    davits: [],
    lights,
    vents: [],
    benches: [],
    bollards: [],
    capstans: [],
    cranes: [],
    hatches: [],
    rails,
    wires: [],
    funnelGuys: [],
    propellers: [],
    rudder: { outline: [], thickness: 0.1, posts: [] },
    bossings: [],
    anchors: [],
    names: [
      {
        where: "stern",
        x: stern,
        z: 1.8,
        side: "aft",
        width: 3,
        height: 0.9,
        plane: stern - 0.03,
      },
    ],
    paint,
    blocks,
    boxes: [],
    drums: [],
    ledgeDecks: [],
    staffs: [],
  };
}
