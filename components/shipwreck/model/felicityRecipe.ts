import {
  FELICITY_COLOURS,
  FELICITY_FUNNEL_PAINT,
  FELICITY_TOP_Z,
  FELICITY_VENTS,
} from "@/lib/shipwreck/ships/felicity";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  BLUE_TOP_Z,
  KNUCKLE_Z,
  MOORING_TOP_Z,
  SHELL_P,
  felicityShell,
} from "./felicityShape";
import { createHullSurface } from "./hullSurface";
import type {
  BoxPart,
  FunnelRecipe,
  MastRecipe,
  NameBoard,
  Panel,
  Prism,
  Propeller,
  RailRun,
  ShipLayout,
  ShipPaint,
  ShipRecipe,
  V3,
} from "./titanicRecipe";

/**
 * The Felicity Ace (her spec's R13), from her photographs (shipwreck-shots/
 * felicity/ref-00 to ref-04): a tall closed box, blue below and ivory
 * above, with a big round nose over a sharp blue bow, the dark mooring
 * openings round it, her bridge and crew's house on top forward with one
 * orange lifeboat to starboard, a small red funnel aft, the side ramp
 * midships and the big stern ramp folded up on her starboard quarter. No
 * logo and no people. Her upper works are painted quads and boxes in the
 * paint list, so she costs no draws of her own.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel at
 * midships. Her decks (`spec.decks`): Top, then car decks 12 to 1; deck 5
 * is the top of her hull.
 */

/** Under the water: anti-fouling red (ours). */
const BOTTOM = 0x6e2a22;
const GLASS = 0x1b242c;
/** Her top deck's grey-green paint (ours). */
const ROOF = 0x7d8378;
/** Inside her openings. */
const DARK = 0x14181b;
const STEEL = 0x8c8f8a;
const ORANGE = 0xe2531f;
const RAMP = 0x24406b;
const SIDES = [1, -1] as const;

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
  const top = FELICITY_TOP_Z;
  const B = spec.beam / 2;
  const { ivory, blue } = FELICITY_COLOURS;
  const shell = felicityShell(hull, spec.beam);

  const paint: ShipPaint = {
    funnel: FELICITY_FUNNEL_PAINT.funnel,
    funnelTop: FELICITY_FUNNEL_PAINT.top,
    sheerLine: null,
    name: "FELICITY ACE",
    port: "PANAMA",
    mast: ivory,
    fittings: ivory,
    nameGround: blue,
    letters: { bow: 0xf2efe6, stern: 0xf2efe6, font: "sans", weight: "heavy" },
    hull: {
      topsides: blue,
      bottom: BOTTOM,
      boot: FELICITY_COLOURS.green,
      relief: 0.2,
    },
    boat: { hull: ORANGE, bottom: ORANGE, cover: ORANGE },
  };

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: stem - 1,
    poopTo: stern + 1,
    bridgeDeckFrom: stern + 1,
    bridgeDeckTo: stem - 1,
    boatDeckFrom: stern + 1,
    boatDeckTo: stem - 1,
    promenadeEnclosedFrom: stem - 1,
    aHouseInset: 0.5,
    loadWaterline: spec.draught,
    bootTop: 2,
  };

  // -------------------------------------------------------------------------
  // Her shell: rows of plates up her side, from her hull to her top deck.
  const panels: Panel[] = [];
  const prisms: Prism[] = [];
  const boxes: BoxPart[] = [];
  const box = (c: V3, size: V3, color: number, lod?: 1 | 2) =>
    boxes.push(lod ? { c, size, color, lod } : { c, size, color });

  const foot = (p: number) => hull.zTop(shell.point(p, 0)[0]) - 0.02;
  /** The mooring deck's openings round her bow, by plate: piers between. */
  const isMooring = (i: number) =>
    SHELL_P[i] >= 0.74 && ![27, 30, 34, 37].includes(i);
  const rows: {
    z0: (p: number) => number;
    z1: number;
    color: (i: number) => number;
  }[] = [
    { z0: foot, z1: 17, color: () => blue },
    { z0: () => 17, z1: BLUE_TOP_Z, color: () => blue },
    {
      z0: () => BLUE_TOP_Z,
      z1: MOORING_TOP_Z,
      color: (i) => (isMooring(i) ? DARK : ivory),
    },
    { z0: () => MOORING_TOP_Z, z1: KNUCKLE_Z, color: () => ivory },
    { z0: () => KNUCKLE_Z, z1: top, color: () => ivory },
  ];
  for (let i = 0; i < SHELL_P.length - 1; i += 1) {
    const p0 = SHELL_P[i];
    const p1 = SHELL_P[i + 1];
    for (const row of rows) {
      const a = shell.point(p0, row.z0(p0));
      const b = shell.point(p1, row.z0(p1));
      const c = shell.point(p1, row.z1);
      const d = shell.point(p0, row.z1);
      const n = shell.normal((p0 + p1) / 2, (row.z0(p0) + row.z1) / 2);
      for (const s of SIDES) {
        const m = (v: V3): V3 => [v[0], s * v[1], v[2]];
        panels.push({
          pts: [m(a), m(b), m(c), m(d)],
          n: m(n),
          color: row.color(i),
        });
      }
    }
  }
  // Her flat transom.
  for (const [z0, z1, color] of [
    [foot(0), BLUE_TOP_Z, blue],
    [BLUE_TOP_Z, top, ivory],
  ] as const) {
    const a = shell.point(0, z0);
    const b = shell.point(0, z1);
    panels.push({
      pts: [
        [a[0], a[1], a[2]],
        [a[0], -a[1], a[2]],
        [b[0], -b[1], b[2]],
        [b[0], b[1], b[2]],
      ],
      n: [-1, 0, 0],
      color,
    });
  }
  // Her top deck, one plate to the shell's edge.
  const edge = SHELL_P.map((p) => shell.point(p, top));
  prisms.push({
    o: [0, 0, top - 0.2],
    u: [1, 0, 0],
    v: [0, 1, 0],
    pts: [
      ...edge.map(([x, y]): [number, number] => [x, y]),
      ...edge
        .slice(0, -1)
        .reverse()
        .map(([x, y]): [number, number] => [x, -y]),
    ],
    depth: 0.4,
    color: ROOF,
  });

  /** A painted patch on her side, `x0..x1` by `z0..z1`, `off` m out. */
  const patch = (
    s: 1 | -1,
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    color: number,
    off = 0.06,
    lod?: 1 | 2
  ) => {
    const y = (x: number, z: number) =>
      s * ((z < hull.zTop(x) ? hull : shell).halfBreadth(x, z) + off);
    panels.push({
      pts: [
        [x0, y(x0, z0), z0],
        [x1, y(x1, z0), z0],
        [x1, y(x1, z1), z1],
        [x0, y(x0, z1), z1],
      ],
      n: [0, s, 0],
      color,
      ...(lod && { lod }),
    });
  };

  for (const s of SIDES) {
    // The mooring openings aft, over the blue, with their rails.
    patch(s, -95.5, -88, BLUE_TOP_Z + 0.3, BLUE_TOP_Z + 3, DARK);
    patch(s, -95.5, -88, BLUE_TOP_Z + 1.2, BLUE_TOP_Z + 1.35, ivory, 0.1, 1);
    // The long opening in her blue side aft, a gangway stowed in it, and
    // the small pilot door abaft it.
    patch(s, -48, -29, 15.1, 17.8, DARK);
    patch(s, -41, -31, 15.5, 16.5, ivory, 0.1);
    patch(s, -63, -60, 15.1, 17.1, DARK);
    // Her side ramp midships: the door, its guide rails and the sill.
    patch(s, 7, 15, 12.4, 25.6, blue, 0.1, 1);
    patch(s, 8, 14, BLUE_TOP_Z + 0.2, 25.4, 0xd8d3c2, 0.14);
    for (const x of [7, 14.6]) patch(s, x, x + 0.4, 11.6, 33.5, DARK, 0.16);
    patch(s, 7, 15, 11.2, 11.9, DARK, 0.16);
    // Plate seams down her ivory side, and rust under a few of them.
    for (let x = -85; x <= 60; x += 14.5)
      patch(s, x, x + 0.12, 24.8, top - 0.6, 0xd2ccb8, 0.07, 1);
    for (const x of [-92, -70.5, 5.2, 16.5])
      patch(s, x, x + 0.5, 24.5, 32.5, 0xc2a173, 0.08, 1);
  }
  // Her car decks' vents high in her sides (the sim's, `FELICITY_VENTS`):
  // three louvres at each.
  for (const v of FELICITY_VENTS) {
    const s = v.side === "port" ? 1 : -1;
    for (const dx of [-3.2, 0, 3.2])
      patch(s, v.x! + dx - 1.2, v.x! + dx + 1.2, v.zLow, v.zHigh, DARK);
  }

  // -------------------------------------------------------------------------
  // On her top deck, from aft.
  const wall = (
    x0: number,
    x1: number,
    half: number,
    z0: number,
    h: number,
    color: number = ivory
  ) => box([(x0 + x1) / 2, 0, z0 + h / 2], [x1 - x0, 2 * half, h], color);
  // The ventilator houses along her edges aft (the notches of her skyline).
  for (const s of SIDES) {
    for (const [x0, x1] of [
      [-96, -91.5],
      [-89.5, -85],
      [-83, -78.5],
      [-76.5, -63],
    ])
      box([(x0 + x1) / 2, s * (B - 2), top + 1.4], [x1 - x0, 4, 2.8], ivory);
    // A long low house either side midships, with little square windows.
    box([-9, s * (B - 1.2), top + 0.8], [34, 2.4, 1.6], ivory);
    box([24, s * (B - 1.2), top + 0.8], [12, 2.4, 1.6], ivory);
    for (let x = -60; x <= -30; x += 6)
      box([x, s * (B - 3), top + 0.6], [1.6, 1.6, 1.2], ivory, 1);
  }
  // The funnel's casing.
  const f0 = spec.funnels[0];
  wall(f0.x - 5, f0.x + 6, 4.5, top, 3.2);

  // The crew's house forward, the wheelhouse on it with its wings out to
  // her sides, and their windows.
  wall(46, 84, 10, top, 3);
  wall(62, 82, 9, top + 3, 2.6);
  wall(72, 83, 8, top + 5.6, 3);
  wall(74.5, 78.5, B - 0.4, top + 5.2, 1.3);
  for (const s of SIDES) {
    for (let x = 48; x <= 80; x += 3)
      box([x, s * 10.02, top + 1.8], [0.9, 0.1, 0.9], GLASS, 1);
    for (let x = 63.5; x <= 80; x += 3)
      box([x, s * 9.02, top + 4.5], [0.9, 0.1, 0.9], GLASS, 1);
    box([79, s * 8.02, top + 7.3], [7, 0.1, 1.1], GLASS);
    box([50, s * 10.05, top + 1.1], [1, 0.1, 2], 0x2c7a56, 2);
    box([86, s * 5, top + 0.5], [3, 2, 1], ivory, 1);
  }
  for (let y = -6.9; y <= 7; y += 2.3)
    box([83.05, y, top + 7.3], [0.12, 1.9, 1.2], GLASS);
  // Radar scanner on its frame.
  box([76, 0, top + 11.4], [0.4, 5, 0.4], STEEL, 1);
  box([76, 0, top + 10], [1.6, 1.6, 2.4], ivory);

  // Her big stern ramp, folded up against her starboard quarter: the
  // ramp's two leaves, ribs across them and the post that swings it.
  const transom = shell.point(0, 20)[0];
  const rampY = -(B - 7.5);
  box([transom - 0.6, rampY, 21.6], [1, 11, 17], RAMP);
  box([transom - 1.4, rampY, 27.6], [0.8, 9.6, 12], RAMP);
  for (let z = 14; z <= 33; z += 2.4)
    box([transom - 1.9, rampY, z], [0.3, 10, 0.4], STEEL, 1);
  box([transom - 0.8, rampY + 6.6, 24], [1.2, 0.9, 21], ivory);
  box([transom - 0.8, rampY - 6.4, 24], [1.2, 0.9, 21], ivory);

  // Masts and poles: radar and signal masts on the bridge, the midships
  // light mast, the after one, the derrick posts.
  const mast = (x: number, baseZ: number, topZ: number, r0: number) => ({
    id: "fore" as const,
    x,
    baseZ,
    topZ,
    r0,
    r1: r0 * 0.6,
    rake: 0,
    yard: false,
  });
  const masts: MastRecipe[] = [
    mast(79, top + 8.6, top + 14, 0.2),
    mast(-17, top, top + 7.5, 0.25),
  ];
  const slides: ShipRecipe["slides"] = [
    // The derrick's boom midships and the one aft (her photographs).
    {
      points: [
        [21, -11, top + 0.5],
        [27, -11, top + 5.5],
      ],
      r: 0.28,
      color: ivory,
      lod: 1,
    },
    {
      points: [
        [-80, 9, top + 2.8],
        [-86, 9, top + 8],
      ],
      r: 0.3,
      color: ivory,
      lod: 1,
    },
  ];

  const funnels: FunnelRecipe[] = spec.funnels.map((f, i) => ({
    index: i,
    x: f.x,
    baseZ: f.baseZ + 3,
    topZ: f.topZ,
    dummy: f.dummy,
    semiA: (f.lengthM ?? 6) / 2,
    semiB: 2.4,
    rake: 0.08,
    blackTop: 2.4,
    bands: [],
    pipes: [],
    hasWhistle: false,
    shape: 4,
  }));

  // Her one lifeboat, enclosed and orange, by the bridge to starboard.
  const boatX = 58;
  const boatY = -(B - 2.2);
  const boats: ShipRecipe["boats"] = [
    {
      index: 0,
      label: "Lifeboat",
      kind: "lifeboat",
      side: "starboard",
      x: boatX,
      y: boatY,
      z: top + 1.6,
      length: 8,
      beam: 2.9,
      depth: 1.9,
      hasDavits: true,
      edgeY: -(B - 0.5),
      deckZ: top,
    },
  ];
  const davits: ShipRecipe["davits"] = [-3.4, 3.4].map((dx) => ({
    boat: 0,
    x: boatX + dx,
    footY: -(B - 0.5),
    headY: boatY,
    z: top,
  }));

  const rails: RailRun[] = SIDES.map((s) => ({
    points: SHELL_P.filter((p) => p < 1).map((p): V3 => {
      const [x, y] = shell.point(p, top);
      return [x - (p > 0.72 ? 0.4 : 0), s * Math.max(0, y - 0.3), top];
    }),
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

  // Her anchors housed high in her blue bow (her photographs).
  const anchors = (["port", "starboard"] as const).map((side) => {
    const s = side === "port" ? 1 : -1;
    const x = stem - 7;
    const z = spec.sheerZ(x) - 0.8;
    return {
      p: [x, s * hull.halfBreadth(x, z), z] as V3,
      side,
      stockless: { size: 3.2 },
    };
  });

  // Her name on her blue bow under the mooring openings, and astern.
  const surface = { halfBreadth: shell.halfBreadth, topZ: BLUE_TOP_Z };
  const names: NameBoard[] = [
    ...(["port", "starboard"] as const).map((side): NameBoard => ({
      where: "bow",
      x: 80.5,
      z: 19.4,
      side,
      width: 15,
      height: 1.9,
      rows: 3,
      uv: [0, 0.52, 1, 1],
      surface,
    })),
    {
      where: "stern",
      x: stern,
      z: 19,
      side: "aft",
      width: 12,
      height: 1.5,
      plane: transom - 0.05,
      y: 7,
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
    lights: [],
    vents: [],
    benches: [],
    bollards: [],
    capstans: [],
    cranes: [],
    hatches: [],
    rails,
    wires: [],
    funnelGuys: funnels.map(() => []),
    propellers,
    rudder,
    bossings: [],
    anchors,
    names,
    paint,
    blocks: [],
    boxes,
    panels,
    prisms,
    slides,
    radomes: [
      { p: [52, 4, top + 5.4], r: 0.9 },
      { p: [66, -5, top + 7], r: 0.6 },
    ],
    ledgeDecks: ["5", "4"],
    sheerLineZ: () => 1000,
    staffs: [],
    // Her blue follows a fun paint's hull and her ivory its funnel.
    trimFollowsFunnel: true,
  };
}
