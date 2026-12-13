import { liveryOfSpec, type ShipSpec } from "@/lib/shipwreck/ships/types";
import { createHullSurface } from "./hullSurface";
import type {
  Block,
  MastRecipe,
  ShipLayout,
  ShipPaint,
  ShipRecipe,
} from "./titanicRecipe";

/**
 * The Vasa's model recipe: her hull, her castles as plain boxes and three
 * bare masts, in her livery's colours. A stand-in so she draws (the
 * Titanic's recipe needs a Boat deck she does not have); the full model
 * (gun decks and port lids, beakhead and lion, the carved stern, yards,
 * sails and rigging, three tiers) replaces it.
 */
export function vasaRecipe(spec: ShipSpec, livery?: string): ShipRecipe {
  const look = liveryOfSpec(spec, livery)?.look;
  const oak = look?.hull ?? 0x4a3524;
  const trim = look?.funnel ?? 0x9a2a22;
  const hull = createHullSurface(spec);
  const deckByName = new Map(spec.decks.map((d, i) => [d.name, i]));
  const deckIndex = (name: string): number => {
    const i = deckByName.get(name);
    if (i === undefined) throw new Error(`no deck ${name}`);
    return i;
  };
  const deckZ = (name: string, x: number): number =>
    spec.decks[deckIndex(name)].z + (spec.sheerZ(x) - spec.depth);
  const Sh = (x: number) => deckZ("Upper", x);
  const stern = hull.xMin;
  const stem = hull.xMax;

  const paint: ShipPaint = {
    funnel: trim,
    funnelTop: trim,
    sheerLine: look?.band ?? null,
    name: "VASA",
    mast: 0x6b4a2e,
    port: "",
    hull: { topsides: oak, bottom: 0x2a2118, relief: 0.3 },
  };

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
    bootTop: 0,
  };

  // Her castles: the data's boxes as blocks on her upper deck (the hull's
  // own planking), each from its own base where it has one.
  const blocks: Block[] = spec.superstructure.map((b, i) => {
    const mid = (b.fromX + b.toX) / 2;
    const top = b.topZ + (spec.sheerZ(mid) - spec.depth);
    const floor = b.baseZ === undefined ? Sh(mid) : top - (b.topZ - b.baseZ);
    return {
      id: `castle-${i}`,
      x0: b.fromX,
      x1: b.toX,
      deck: "Upper",
      dz: floor - Sh(mid),
      h: top - floor,
      ...(b.halfBreadthM === undefined ? {} : { halfWidth: b.halfBreadthM }),
      wall: "plating" as const,
      roof: "pine" as const,
    };
  });

  // Three bare masts (fore, main, mizzen), roughly where hers stood.
  const mast = (id: MastRecipe["id"], x: number, top: number): MastRecipe => ({
    id,
    x,
    baseZ: Sh(x),
    topZ: top,
    r0: 0.45,
    r1: 0.15,
    rake: 0,
  });
  const masts: MastRecipe[] = [
    mast("fore", 14, 44),
    mast("main", -1, 52),
    mast("mizzen", -15, 36),
  ];

  return {
    spec,
    hull,
    layout,
    deckIndex,
    deckZ,
    houses: [],
    domes: [],
    funnels: [],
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
    funnelGuys: [],
    propellers: [],
    rudder: {
      outline: [
        [stern + 0.4, 0.3],
        [stern - 1.0, 0.3],
        [stern - 0.4, Sh(stern) - 2],
        [stern + 0.4, Sh(stern) - 2],
      ],
      thickness: 0.35,
    },
    bossings: [],
    anchors: [],
    names: [],
    paint,
    blocks,
    // Her ensign staff over her stern (the Titanic's need a B deck).
    staffs: [
      {
        foot: [stern + 1, 0, Sh(stern + 1)],
        top: [stern + 0.2, 0, Sh(stern + 1) + 6],
      },
    ],
    planked: true,
  };
}
