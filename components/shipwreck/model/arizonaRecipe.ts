import {
  ARIZONA_MASTS,
  ARIZONA_SUPERSTRUCTURE,
  ARIZONA_TURRETS,
} from "@/lib/shipwreck/ships/arizona";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { createHullSurface } from "./hullSurface";
import type {
  Block,
  BoxPart,
  FunnelRecipe,
  MastRecipe,
  NameBoard,
  Placement,
  Propeller,
  RailRun,
  ShipLayout,
  ShipPaint,
  ShipRecipe,
  V3,
  Wire,
} from "./titanicRecipe";

/**
 * USS Arizona (BB-39) as on 7 December 1941, after her 1929–31 rebuild: a
 * Pennsylvania-class battleship, flush-decked, four triple 14-inch turrets
 * (two forward, two aft, the inner ones raised to fire over the outer),
 * one funnel amidships, a tripod mast with its fighting top over her
 * bridge and another aft of the funnel (spec R1, from her photographs).
 * Pure data and placement maths, like `titanicRecipe.ts`; `buildShip.ts`
 * turns it into geometry.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel at
 * midships. Her decks (`spec.decks`): Bridge, Superstructure, Main (the
 * top of the hull), Second, Third, First platform, Second platform, Hold.
 *
 * Her foremast's pole and fighting top are built apart (shipModel's
 * `apartMasts`) so the scene can tip it forward after the blast
 * (`mastWreck.ts`); its tripod legs stay with the paint mesh. No people,
 * no flags drawn on her (spec R9).
 */

/** Her paints (spec R8, from her photographs). */
export type ArizonaLivery = "dark-grey-1941" | "light-grey-1916";
/** Measure 1: dark grey below the funnel's top. */
const MEASURE_1 = 0x4f555c;
/** Measure 1's light grey, above the funnel's top (the fighting tops). */
const LIGHT_GREY = 0x8c9298;
/** The navy's peacetime light grey, all over (1916). */
const PEACE_GREY = 0x9a9fa3;
/** Under the water: anti-fouling red. */
const BOTTOM = 0x5e2219;
/** Her black boot-top. */
const BOOT = 0x18191b;
/** Her teak main deck, weathered grey-brown. */
const TEAK = 0x8a7a62;
/** House tops and the superstructure deck: deck grey. */
const DECK_GREY = 0x5b6066;
const GUN_STEEL = 0x2e3236;
const GLASS = 0x1b242c;
const BOAT_GREY = 0x7d838a;

const PAINTS: Record<ArizonaLivery, { hull: number; mast: number }> = {
  "dark-grey-1941": { hull: MEASURE_1, mast: LIGHT_GREY },
  "light-grey-1916": { hull: PEACE_GREY, mast: PEACE_GREY },
};

/** The cruiser stern's rounding in plan (m, drawing only). */
const STERN_ROUND_M = 9;
/** A turret's housing: length, half-breadth, height (her photographs). */
const TURRET = { l: 11.5, hw: 5.4, h: 3.1 } as const;
/** A raised turret's barbette over the deck. */
const BARBETTE_H = 2.8;
/** A 14-inch/45 gun's barrel: 45 calibres, about 16 m [WP-A]. */
const GUN_L = 16;

export function arizonaRecipe(
  spec: ShipSpec,
  livery: string = "dark-grey-1941"
): ShipRecipe {
  const colours = PAINTS[livery as ArizonaLivery] ?? PAINTS["dark-grey-1941"];
  const GREY = colours.hull;
  const hull = createHullSurface(
    spec,
    undefined,
    undefined,
    undefined,
    STERN_ROUND_M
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
  const Main = (x: number) => deckZ("Main", x);
  const Sup = (x: number) => deckZ("Superstructure", x);
  const sides: (1 | -1)[] = [1, -1];
  const stem = hull.xMax;
  const stern = hull.xMin;
  const [upper, bridge, afterHouse] = ARIZONA_SUPERSTRUCTURE;
  const U0 = upper.fromX;
  const U1 = upper.toX;
  const uHW = upper.halfBreadthM ?? 13.5;

  const paint: ShipPaint = {
    funnel: GREY,
    funnelTop: BOOT,
    sheerLine: null,
    name: "ARIZONA",
    mast: colours.mast,
    letters: { bow: 0xf2efe6, stern: 0xf2efe6, font: "sans", weight: "heavy" },
    hull: { topsides: GREY, bottom: BOTTOM, boot: BOOT, relief: 0.25 },
    boat: { hull: BOAT_GREY, bottom: BOAT_GREY },
  };

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: U1,
    poopTo: U0,
    bridgeDeckFrom: U0,
    bridgeDeckTo: U1,
    boatDeckFrom: U0,
    boatDeckTo: U1,
    promenadeEnclosedFrom: U1,
    aHouseInset: 0.5,
    loadWaterline: spec.draught,
    bootTop: 0.7,
  };

  // -------------------------------------------------------------------------
  // The decks and houses: her teak main deck end to end; the
  // superstructure deck's house amidships (her 5-inch guns behind its
  // sides); the bridge in tiers round the foremast's foot, the conning
  // tower at its front; the after house round the mainmast.
  const bridgeTop = deckZ("Bridge", bridge.toX) - Sup(bridge.toX);
  const blocks: Block[] = [
    {
      id: "main-deck",
      x0: stern + 0.02,
      x1: stem - 0.02,
      deck: "Main",
      h: 0.03,
      wall: "white",
      wallColor: GREY,
      roof: "pine",
      roofColor: TEAK,
      camber: 0.25,
      ends: false,
    },
    {
      id: "upper-house",
      x0: U0,
      x1: U1,
      deck: "Main",
      h: Sup(0) - Main(0),
      halfWidth: uHW,
      wall: "white",
      wallColor: GREY,
      roof: "paint",
      roofColor: DECK_GREY,
    },
    {
      id: "bridge-1",
      x0: bridge.fromX,
      x1: bridge.toX,
      deck: "Superstructure",
      h: bridgeTop * 0.5,
      halfWidth: bridge.halfBreadthM ?? 6,
      roundFwd: 3,
      wall: "white",
      wallColor: GREY,
      roof: "paint",
      roofColor: DECK_GREY,
    },
    {
      id: "bridge-2",
      x0: bridge.fromX + 3,
      x1: bridge.toX - 1,
      deck: "Superstructure",
      dz: bridgeTop * 0.5,
      h: bridgeTop * 0.5,
      halfWidth: (bridge.halfBreadthM ?? 6) - 1.2,
      roundFwd: 2.5,
      wall: "white",
      wallColor: GREY,
      roof: "paint",
      roofColor: DECK_GREY,
    },
    {
      id: "pilothouse",
      x0: bridge.toX - 7,
      x1: bridge.toX - 1.5,
      deck: "Bridge",
      h: 2.6,
      halfWidth: 3.4,
      roundFwd: 2,
      wall: "white",
      wallColor: GREY,
      roof: "paint",
      roofColor: DECK_GREY,
    },
    {
      id: "conning-tower",
      x0: U1,
      x1: U1 + 4.5,
      deck: "Main",
      h: Sup(U1) - Main(U1) + 3.2,
      halfWidth: 2.6,
      roundFwd: 2.2,
      wall: "white",
      wallColor: GREY,
      roof: "paint",
      roofColor: GREY,
    },
    {
      id: "after-house",
      x0: afterHouse.fromX,
      x1: afterHouse.toX,
      deck: "Superstructure",
      h: afterHouse.topZ - Sup(afterHouse.fromX),
      halfWidth: afterHouse.halfBreadthM ?? 5,
      wall: "white",
      wallColor: GREY,
      roof: "paint",
      roofColor: DECK_GREY,
    },
  ];

  const boxes: BoxPart[] = [];
  /** A straight member from `a` to `b`, `w` square (a tripod leg, a gun). */
  const strut = (a: V3, b: V3, w: number, color: number) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    boxes.push({
      c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      size: [Math.hypot(dx, dy, dz), w, w],
      color,
      yaw: Math.atan2(dy, dx),
      pitch: Math.atan2(dz, Math.hypot(dx, dy)),
    });
  };

  // -------------------------------------------------------------------------
  // Turrets (ARIZONA_TURRETS): a flat-topped housing with a sloped face,
  // three barrels; the raised ones on barbettes. Turrets 1–2 face forward,
  // 3–4 aft. Painted her topsides grey (they follow a fun paint).
  for (const t of ARIZONA_TURRETS) {
    const dir = t.x > 0 ? 1 : -1;
    const foot = Main(t.x);
    const base = t.raised ? foot + BARBETTE_H : foot;
    if (t.raised)
      boxes.push({
        c: [t.x, 0, foot + BARBETTE_H / 2],
        size: [8.6, 8.6, BARBETTE_H],
        color: GREY,
      });
    boxes.push({
      c: [t.x - dir * 0.8, 0, base + TURRET.h / 2],
      size: [TURRET.l - 1.6, 2 * TURRET.hw, TURRET.h],
      color: GREY,
    });
    // The sloped face plate.
    boxes.push({
      c: [t.x + dir * (TURRET.l / 2 - 1.1), 0, base + TURRET.h * 0.42],
      size: [2.0, 2 * TURRET.hw - 0.4, TURRET.h * 0.84],
      color: GREY,
      pitch: dir * 0.35,
    });
    // The rangefinder's arms across the back.
    boxes.push({
      c: [t.x - dir * (TURRET.l / 2 - 2.2), 0, base + TURRET.h + 0.35],
      size: [1.3, 2 * TURRET.hw + 1.6, 0.7],
      color: GREY,
    });
    for (const y of [-1.9, 0, 1.9]) {
      const from: V3 = [t.x + dir * (TURRET.l / 2 - 1.6), y, base + 1.35];
      strut(from, [from[0] + dir * GUN_L, y, from[2] + 0.35], 0.62, GUN_STEEL);
    }
  }

  // Her 5-inch guns: casemates down the superstructure's sides, a barrel
  // out of each (eight a side as rebuilt, ours: from her photographs).
  for (const s of sides)
    for (let i = 0; i < 6; i += 1) {
      const x = U0 + 8 + i * ((U1 - U0 - 16) / 5);
      const z = Main(x) + 1.9;
      const y = s * (uHW + 0.05);
      boxes.push({ c: [x, y, z], size: [2.2, 0.4, 1.6], color: GREY });
      strut([x, y, z], [x, s * (uHW + 6.5), z + 0.1], 0.22, GUN_STEEL);
    }
  // The anti-aircraft guns on the superstructure deck, four a side (ours).
  for (const s of sides)
    for (const x of [-12, -6, 10]) {
      const z = Sup(x);
      boxes.push({
        c: [x, s * (uHW - 2.2), z + 0.6],
        size: [1.8, 1.8, 1.2],
        color: GREY,
      });
      strut(
        [x, s * (uHW - 2.2), z + 1.1],
        [x + 2.4, s * (uHW - 2.2), z + 4.2],
        0.16,
        GUN_STEEL
      );
    }
  // The bridge's dark windows.
  for (const s of sides)
    boxes.push({
      c: [bridge.toX - 4.2, s * 3.42, deckZ("Bridge", 0) + 1.6],
      size: [4.5, 0.06, 0.9],
      color: GLASS,
    });
  boxes.push({
    c: [bridge.toX - 1.5 + 0.03, 0, deckZ("Bridge", 0) + 1.6],
    size: [0.06, 5.2, 0.9],
    color: GLASS,
  });

  // -------------------------------------------------------------------------
  // The funnel: one, oval, a black cap (her photographs).
  const funnels: FunnelRecipe[] = spec.funnels.map((f, i) => ({
    index: i,
    x: f.x,
    baseZ: f.baseZ,
    topZ: f.topZ,
    dummy: f.dummy,
    semiA: 4.2,
    semiB: 3.0,
    rake: 0,
    blackTop: 1.0,
    bands: [],
    pipes: [],
    hasWhistle: true,
  }));

  // -------------------------------------------------------------------------
  // Tripod masts: a pole with a fighting top (three-tier, drawn as one drum
  // and a roof), two legs splayed aft to the superstructure deck.
  const { fore: F, main: M } = ARIZONA_MASTS;
  const foreFoot = deckZ("Bridge", F.x);
  const mainFoot = afterHouse.topZ;
  const masts: MastRecipe[] = [
    {
      id: "fore",
      x: F.x,
      baseZ: foreFoot,
      topZ: F.topZ,
      r0: 0.75,
      r1: 0.3,
      rake: 0,
      yard: true,
      crowsNest: { z: F.fightingTopZ, r: 3.4, h: 4.4, mastPaint: true },
    },
    {
      id: "main",
      x: M.x,
      baseZ: mainFoot,
      topZ: M.topZ,
      r0: 0.7,
      r1: 0.3,
      rake: 0,
      yard: true,
      crowsNest: { z: M.fightingTopZ, r: 3.0, h: 3.8, mastPaint: true },
    },
  ];
  for (const [m, footZ, aft] of [
    [F, Sup(F.x - 9), 9],
    [M, Sup(M.x + 9), -9],
  ] as const) {
    for (const s of sides)
      strut(
        [m.x - aft, s * 4.4, footZ],
        [m.x, s * 0.5, m.fightingTopZ - 0.2],
        0.6,
        colours.mast
      );
  }

  // Boats on the superstructure deck beside the funnel, under two cranes
  // (boxes: no davits; ours, from her photographs).
  for (const s of sides)
    for (const x of [-10, -1, 9]) {
      const z = Sup(x) + 0.9;
      boxes.push({
        c: [x, s * (uHW - 5.5), z],
        size: [9.5, 2.6, 1.4],
        color: BOAT_GREY,
      });
    }
  const cranes: Placement[] = [];
  for (const s of sides) {
    const x = -5;
    const z = Sup(x);
    boxes.push({ c: [x, s * 7.5, z + 4.5], size: [1.2, 1.2, 9], color: GREY });
    strut([x, s * 7.5, z + 8.5], [x + 3, s * 12.5, z + 10.5], 0.55, GREY);
  }

  // -------------------------------------------------------------------------
  // Rails round her main deck and the superstructure deck.
  const rails: RailRun[] = [];
  function run(x0: number, x1: number, s: number, z: (x: number) => number) {
    const pts: V3[] = [];
    const n = Math.max(2, Math.ceil((x1 - x0) / 3));
    for (let i = 0; i <= n; i += 1) {
      const x = x0 + ((x1 - x0) * i) / n;
      pts.push([x, s * Math.max(0, edge(x) - 0.15), z(x)]);
    }
    rails.push({ points: pts });
  }
  for (const s of sides) {
    run(stern + 1.5, U0 - 0.5, s, Main);
    run(U1 + 5, stem - 2, s, Main);
  }

  // Stays from the mastheads.
  const wires: Wire[] = [];
  for (const s of sides) {
    wires.push({
      a: [F.x, 0, F.topZ - 1],
      b: [U1 + 6, s * (edge(U1 + 6) - 0.6), Main(U1 + 6) + 0.3],
      kind: "rig",
    });
    wires.push({
      a: [M.x, 0, M.topZ - 1],
      b: [U0 - 6, s * (edge(U0 - 6) - 0.6), Main(U0 - 6) + 0.3],
      kind: "rig",
    });
  }
  wires.push({
    a: [F.x, 0, F.topZ - 0.6],
    b: [M.x, 0, M.topZ - 0.6],
    kind: "aerial",
  });

  // -------------------------------------------------------------------------
  // Under water: four three-bladed screws on four shafts, the outer pair
  // forward on bossings; one rudder under the stern (ours, her photographs).
  const AP = -spec.lbp / 2;
  const propellers: Propeller[] = [
    { hub: [AP + 9, 4.2, 2.8], radius: 2.0, blades: 3, phase: 0.2 },
    { hub: [AP + 9, -4.2, 2.8], radius: 2.0, blades: 3, phase: 0.9 },
    { hub: [AP + 26, 9.6, 3.0], radius: 2.0, blades: 3, phase: 0.5 },
    { hub: [AP + 26, -9.6, 3.0], radius: 2.0, blades: 3, phase: 1.2 },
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
    bossing(s * 4.2, 2.8, AP + 9.6, 1.1, 0.5),
    bossing(s * 9.6, 3.0, AP + 26.6, 1.3, 0.5),
  ]);
  const lead = AP - 0.4;
  const chord = 4.6;
  const trail = lead - chord;
  const rudder: ShipRecipe["rudder"] = {
    outline: [
      [lead, 0.9],
      [trail + 1, 0.9],
      [trail, 2],
      [trail, 7.4],
      [lead, 7.8],
    ],
    thickness: 0.6,
    taper: { lead: 0.6, trail: 0.16 },
    centre: [lead - chord / 2, 0, 4.2],
    stock: { x: lead, z0: 0.8, z1: 9.6, r: 0.32 },
  };

  const anchors = (["port", "starboard"] as const).map((side) => {
    const s = side === "port" ? 1 : -1;
    const x = stem - 9;
    const z = spec.sheerZ(x) - 3.2;
    return {
      p: [x, s * hull.halfBreadth(x, z), z] as V3,
      side,
      stockless: { size: 3.4 },
    };
  });

  // ARIZONA across her stern (her photographs: no name on her bows).
  const names: NameBoard[] = [
    {
      where: "stern",
      x: stern,
      z: spec.sheerZ(stern) - 1.4,
      side: "aft",
      width: 8,
      height: 1.2,
      rows: 3,
    },
  ];

  const jack: V3 = [stem - 1.2, 0, Main(stem - 1.2)];
  const ensign: V3 = [stern + 1.2, 0, Main(stern + 1.2)];
  const staffs = [
    { foot: jack, top: [jack[0] + 0.3, 0, jack[2] + 5.5] as V3 },
    { foot: ensign, top: [ensign[0] - 0.4, 0, ensign[2] + 6.5] as V3 },
  ];

  const capstans: Placement[] = [];
  const bollards: Placement[] = [];
  for (const s of sides) {
    capstans.push({
      p: [stem - 13, s * 2, Main(stem - 13)],
      yaw: 0,
      scale: 1.2,
    });
    capstans.push({ p: [stern + 8, s * 3, Main(stern + 8)], yaw: 0, scale: 1 });
    for (const x of [70, 30, -40, -78])
      bollards.push({ p: [x, s * (edge(x) - 1), Main(x)], yaw: 0, scale: 1.1 });
  }
  const vents: Placement[] = [];
  for (const s of sides)
    for (const x of [U0 + 3, U1 - 3])
      vents.push({ p: [x, s * (uHW - 1.5), Sup(x)], yaw: 0, scale: 0.6 });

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
    vents,
    benches: [],
    bollards,
    capstans,
    cranes,
    hatches: [],
    rails,
    wires,
    funnelGuys: funnels.map(() => []),
    propellers,
    rudder,
    bossings,
    anchors,
    names,
    paint,
    blocks,
    boxes,
    ledgeDecks: ["Main", "Second", "Third", "First platform"],
    sheerLineZ: () => 1000,
    staffs,
    paintedBoxes: true,
  };
}
