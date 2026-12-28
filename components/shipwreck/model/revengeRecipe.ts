import {
  REVENGE_COLOURS as RC,
  REVENGE_GUNS,
  REVENGE_PORT_M,
} from "@/lib/shipwreck/ships/revenge";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { createHullSurface } from "./hullSurface";
import type {
  Block,
  BoatRecipe,
  BoxPart,
  Hatch,
  LightSpot,
  MastRecipe,
  Panel,
  Placement,
  Prism,
  RigBox,
  RigPart,
  RigSpar,
  Sail,
  ShipLayout,
  ShipPaint,
  ShipRecipe,
  V3,
  Wire,
} from "./titanicRecipe";

/**
 * Blackbeard's ship, the Queen Anne's Revenge (README, "The Queen Anne's
 * Revenge"): a French-built three-master of about 1710, the size
 * archaeologists estimate. Nobody drew her, so every detail is ours, from
 * French merchantmen and small frigates of her time: oiled oak with black
 * wales, ten gunports a side with their red-lined lids up and the guns run
 * out, five more a side on deck, a beakhead and bowsprit, a
 * square stern with two rows of lit cabin windows, a little gilding, three
 * lanterns; full sail over a fresh breeze from her port quarter.
 *
 * Her flag is a plain skull on black: the Boston News-Letter of June 1718
 * says only black flags with "Deaths Heads". It is a rig part (`flag`), so
 * the scene can put a waving one in its place.
 *
 * Her foremast is a part of its own (`fore`), its sails with it: it comes
 * down when she strikes. So are her broken planks (`wound`), hidden until
 * then.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel at midships.
 */

const TO_RAD = Math.PI / 180;

export const REVENGE_LOOK = {
  oak: RC.oak,
  bottom: RC.bottom,
  wale: RC.black,
  /** Her upper works' planks, and the gun deck's painted strake. */
  upper: 0x54351f,
  strake: 0x7a2f1f,
  trim: RC.ochre,
  gold: RC.gold,
  mast: 0x7b5430,
  canvas: 0xe9ddc2,
  iron: 0x23211f,
  gun: 0x2b2a2a,
  carriage: 0x6e2a1c,
  dark: 0x0d0a08,
  rope: 0x3a3128,
  bone: 0xf1ece0,
  flag: 0x0b0b0d,
  splinter: 0xc79a62,
} as const;
const L = REVENGE_LOOK;

/** Her masts (ours; heights over the keel). */
export const REVENGE_RIG = {
  fore: { x: 9.4, top: 16.0, cap: 17.0, topHead: 24.2, truck: 29.5 },
  main: { x: -0.8, top: 17.6, cap: 18.7, topHead: 27.2, truck: 33.0 },
  mizzen: { x: -9.0, top: 15.8, cap: 16.6, truck: 24.0 },
  bowsprit: { heelX: 12.6, heelZ: 8.7, steeveDeg: 27, length: 12.5 },
  topR: { fore: 1.15, main: 1.3, mizzen: 0.9 },
  /** Her yards swung for a wind over her starboard quarter. */
  braceDeg: -15,
} as const;

/** Her flag: where its staff's head is, its fly and hoist (m). */
export const REVENGE_FLAG = {
  at: [-0.35, 0, 32.8] as V3,
  fly: 4.4,
  hoist: 2.9,
  /** The way the wind carries it (ship frame, horizontal unit). */
  dir: [0.819, 0.574, 0] as V3,
} as const;

/** The skull, 1 tall, its middle at (0, 0): outline, eyes, nose, teeth. */
export const SKULL: [number, number][] = [
  [-0.15, -0.5],
  [0.15, -0.5],
  [0.2, -0.46],
  [0.21, -0.25],
  [0.33, -0.19],
  [0.4, -0.08],
  ...Array.from({ length: 13 }, (_, i): [number, number] => {
    const t = (i / 12) * Math.PI;
    return [0.43 * Math.cos(t), 0.1 + 0.41 * Math.sin(t)];
  }),
  [-0.4, -0.08],
  [-0.33, -0.19],
  [-0.21, -0.25],
  [-0.2, -0.46],
];
export const SKULL_HOLES: [number, number][][] = [
  ngon(0.125, 14, -0.175, 0.03),
  ngon(0.125, 14, 0.175, 0.03),
  [
    [-0.055, -0.18],
    [0.055, -0.18],
    [0, -0.06],
  ],
  [
    [-0.075, -0.5],
    [-0.045, -0.5],
    [-0.045, -0.3],
    [-0.075, -0.3],
  ],
  [
    [0.045, -0.5],
    [0.075, -0.5],
    [0.075, -0.3],
    [0.045, -0.3],
  ],
];

function ngon(r: number, n: number, x = 0, y = 0): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const t = ((i + 0.5) / n) * Math.PI * 2;
    return [x + r * Math.cos(t), y + r * Math.sin(t)];
  });
}

export function revengeRecipe(spec: ShipSpec): ShipRecipe {
  const hull = createHullSurface(
    spec,
    { fromX: -7, halfBreadth: 3.25, exponent: 9, zFrom: 4.4, zTo: 5.9 },
    { fromX: 7, exponent: 2.3, zFrom: 5.0, zTo: 7.0, tip: 0.9 }
  );
  const deckByName = new Map(spec.decks.map((d, i) => [d.name, i]));
  const deckIndex = (name: string): number => {
    const i = deckByName.get(name);
    if (i === undefined) throw new Error(`no deck ${name}`);
    return i;
  };
  const deckZ = (name: string, x: number): number =>
    spec.decks[deckIndex(name)].z + (spec.sheerZ(x) - spec.depth);
  const Sh = (x: number) => deckZ("Upper", x);
  const edge = (x: number) => hull.topHalfBreadth(x);
  const hb = (x: number, z: number) => hull.halfBreadth(x, z);
  const stern = hull.xMin;
  const stem = hull.xMax;
  const sides = [1, -1] as const;

  const paint: ShipPaint = {
    funnel: L.trim,
    funnelTop: L.gold,
    sheerLine: null,
    name: "QUEEN ANNE'S REVENGE",
    mast: L.mast,
    port: "",
    hull: { topsides: L.oak, bottom: L.bottom, relief: 0.3, strakes: 0.3 },
    boat: { hull: 0x7d5a36, bottom: 0x4a3524 },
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

  const boxes: BoxPart[] = [];
  const prisms: Prism[] = [];
  const panels: Panel[] = [];
  const slides: NonNullable<ShipRecipe["slides"]> = [];
  const sails: Sail[] = [];
  const cones: RigSpar[] = [];
  const lights: LightSpot[] = [];

  const alongSide = (
    x0: number,
    x1: number,
    zAt: (x: number) => number,
    s: 1 | -1,
    out: number,
    breadth: (x: number, z: number) => number = hb,
    step = 0.6
  ): V3[] => {
    const n = Math.max(2, Math.ceil((x1 - x0) / step));
    return Array.from({ length: n + 1 }, (_, i) => {
      const x = x0 + ((x1 - x0) * i) / n;
      const z = zAt(x);
      return [x, s * (breadth(x, z) + out), z];
    });
  };

  // Her decks and castles (her data's boxes).
  const [fcBox, qdBox, poopBox] = spec.superstructure;
  const QD_TO = qdBox.toX;
  const POOP_TO = poopBox.toX;
  const FC_FROM = fcBox.fromX;
  const FC_TO = 13.2;
  const WAIST_H = 1.2;
  const RAIL_H = 0.95;
  const qdH = qdBox.topZ - spec.depth;
  const poopH = poopBox.topZ - qdBox.topZ;
  const fcH = fcBox.topZ - spec.depth - 0.2;
  const POOP_HW = poopBox.halfBreadthM ?? 2.7;
  const qdTop = (x: number) => Sh(x) + qdH;
  const poopTop = (x: number) => qdTop(x) + poopH;
  const fcTop = (x: number) => Sh(x) + fcH;
  const deckBlock = (
    id: string,
    x0: number,
    x1: number,
    h: number,
    extra: Partial<Block> = {}
  ): Block => ({
    id,
    x0,
    x1,
    deck: "Upper",
    h,
    wall: "white",
    wallColor: L.upper,
    roof: "pine",
    ...extra,
  });
  const blocks: Block[] = [
    deckBlock("upper-deck", stern, stem - 0.02, 0.02, {
      wallColor: L.oak,
      ends: false,
    }),
    deckBlock("waist", QD_TO, FC_FROM, WAIST_H, {
      strip: 0.16,
      roof: "paint",
      roofColor: L.trim,
      ends: false,
    }),
    deckBlock("forecastle", FC_FROM, FC_TO, fcH),
    deckBlock("quarterdeck", stern, QD_TO, qdH),
    deckBlock("poop", stern, POOP_TO, poopH, { dz: qdH, halfWidth: POOP_HW }),
    // Bulwarks round the castles' tops.
    deckBlock("fc-rail", FC_FROM, FC_TO, 0.55, {
      dz: fcH,
      strip: 0.12,
      roof: "paint",
      roofColor: L.trim,
      ends: false,
    }),
    deckBlock("qd-rail", POOP_TO, QD_TO, RAIL_H, {
      dz: qdH,
      strip: 0.12,
      roof: "paint",
      roofColor: L.trim,
      ends: false,
    }),
  ];
  // Her planks run on up her sides over the painted blocks' plain walls.
  const planks = (
    id: string,
    x0: number,
    x1: number,
    dz: number,
    h: number,
    half: (x: number) => number = edge
  ) =>
    blocks.push({
      id,
      x0,
      x1,
      deck: "Upper",
      dz,
      h,
      wall: "plating",
      roof: "none",
      halfWidthAt: (x) => half(x) + 0.015,
    });
  planks("waist-planks", QD_TO, FC_FROM, 0, WAIST_H);
  planks("fc-planks", FC_FROM, FC_TO, 0, fcH + 0.55);
  planks("qd-planks", POOP_TO, QD_TO, 0, qdH + RAIL_H);
  planks("cabin-planks", stern, POOP_TO, 0, qdH);
  planks("poop-planks", stern, POOP_TO, qdH, poopH, () => POOP_HW);

  const sheerRise = (x: number) => spec.sheerZ(x) - spec.sheerZ(0);
  for (const s of sides) {
    // Mouldings along the castles and the waist.
    const mould = (
      x0: number,
      x1: number,
      zAt: (x: number) => number,
      r: number,
      color: number,
      lod?: 1 | 2
    ) =>
      slides.push({
        points: alongSide(x0, x1, zAt, s, 0.04, (x) => edge(x)),
        r,
        color,
        ...(lod ? { lod } : {}),
      });
    mould(stern + 0.2, QD_TO, (x) => qdTop(x) - 0.03, 0.07, L.gold);
    mould(stern + 0.2, FC_TO, (x) => Sh(x) + 0.02, 0.08, L.wale);
    mould(FC_FROM, FC_TO, (x) => fcTop(x) - 0.03, 0.07, L.gold);
    mould(stern + 0.2, QD_TO, (x) => Sh(x) + 0.55, 0.045, L.trim, 1);
    // Her wales.
    for (const [z, r, color] of [
      [4.35, 0.12, L.wale],
      [4.85, 0.1, L.wale],
      [6.35, 0.09, L.wale],
    ] as const) {
      const zAt = (x: number) => z + sheerRise(x);
      let x0 = stern + 0.2;
      while (hb(x0, zAt(x0)) < 0.7 && x0 < 0) x0 += 0.2;
      let x1 = stem - 0.15;
      while (hb(x1, zAt(x1)) < 0.35 && x1 > 0) x1 -= 0.2;
      slides.push({
        points: alongSide(x0, x1, zAt, s, r * 0.4),
        r,
        color,
      });
    }
    // The poop's rail on turned posts, and the quarterdeck's windows.
    slides.push({
      points: alongSide(
        stern + 0.1,
        POOP_TO,
        (x) => poopTop(x) + 0.8,
        s,
        -0.05,
        () => POOP_HW
      ),
      r: 0.06,
      color: L.gold,
    });
    for (let x = stern + 0.3; x < POOP_TO; x += 0.45)
      boxes.push({
        c: [x, s * (POOP_HW - 0.05), poopTop(x) + 0.4],
        size: [0.07, 0.07, 0.8],
        color: L.trim,
        lod: 1,
      });
  }

  // Her gunports: the dark opening, the lid swung up, the iron muzzle.
  const LID_UP = 68 * TO_RAD;
  const LID = 0.7;
  const LID_T = 0.08;
  const half = REVENGE_PORT_M / 2;
  const guns: RigPart[] = [];
  for (const s of sides) {
    REVENGE_GUNS.forEach((g, i) => {
      const { x, z } = g;
      const upperGun = g.deck === "upper";
      const wall = (px: number, pz: number) =>
        upperGun ? edge(px) : hb(px, pz);
      const at = (dx: number, dz: number, out: number): V3 => [
        x + dx,
        s * (wall(x + dx, z + dz) + out),
        z + dz,
      ];
      panels.push({
        pts: [
          at(-half, -half, 0.045),
          at(half, -half, 0.045),
          at(half, half, 0.045),
          at(-half, half, 0.045),
        ],
        n: [0, s, 0],
        color: L.dark,
      });
      if (!upperGun) {
        const hinge = at(0, half + 0.02, 0.05);
        const c: V3 = [
          hinge[0],
          hinge[1] + (s * Math.cos(LID_UP) * LID) / 2,
          hinge[2] + (Math.sin(LID_UP) * LID) / 2,
        ];
        const yaw = (s * Math.PI) / 2;
        boxes.push(
          { c, size: [LID, LID, LID_T], color: L.oak, yaw, pitch: LID_UP },
          {
            c: [
              c[0],
              c[1] + s * Math.sin(LID_UP) * 0.05,
              c[2] - Math.cos(LID_UP) * 0.05,
            ],
            size: [LID - 0.08, LID - 0.08, 0.03],
            color: L.strake,
            yaw,
            pitch: LID_UP,
            lod: 1,
          }
        );
      }
      // The gun itself, a part of its own: it kicks back when it fires.
      const y0 = s * (g.y - 1.75);
      const y1 = s * g.y;
      const sp = (
        a: number,
        b: number,
        r0: number,
        r1: number,
        lod?: 1
      ): RigSpar => ({
        a: [x, y0 + (y1 - y0) * a, z],
        b: [x, y0 + (y1 - y0) * b, z],
        r0,
        r1,
        paint: L.gun,
        ...(lod ? { lod } : {}),
      });
      guns.push({
        id: `gun-${s > 0 ? "port" : "starboard"}-${i}`,
        pivot: [x, y1, z],
        spars: [
          sp(0, 1, 0.19, 0.12),
          sp(0.92, 1, 0.13, 0.17, 1),
          {
            a: [x, y1 + s * 0.006, z],
            b: [x, y1 + s * 0.012, z],
            r0: 0.08,
            r1: 0.08,
            paint: 0x050505,
            lod: 1,
          },
        ],
        ...(upperGun
          ? {
              boxes: [
                {
                  c: [x, y0 + s * 0.5, z - 0.32],
                  size: [0.62, 1.2, 0.3],
                  paint: L.carriage,
                } as RigBox,
              ],
            }
          : {}),
      });
    });
  }

  // Her stern: the transom's planks, two rows of lit cabin windows between
  // gilded bands and pilasters, a carved crest, and the lanterns.
  const SX = stern - 0.05;
  const aft: V3 = [-1, 0, 0];
  const zDeck = Sh(stern);
  const zQd = qdTop(stern);
  const zPoop = poopTop(stern);
  const W = edge(stern + 0.5);
  const sternPrism = (
    pts: [number, number][],
    color: number,
    dx: number,
    depth: number,
    lod?: 1 | 2
  ) =>
    prisms.push({
      o: [SX - dx, 0, 0],
      u: [0, -1, 0],
      v: [0, 0, 1],
      pts,
      depth,
      color,
      ...(lod ? { lod } : {}),
    });
  sternPrism(
    [
      [-W, zDeck - 1.5],
      [W, zDeck - 1.5],
      [W + 0.12, zQd],
      [POOP_HW + 0.1, zPoop + 0.7],
      [POOP_HW * 0.6, zPoop + 1.35],
      [0, zPoop + 1.6],
      [-POOP_HW * 0.6, zPoop + 1.35],
      [-POOP_HW - 0.1, zPoop + 0.7],
      [-W - 0.12, zQd],
    ],
    L.upper,
    0,
    0.14
  );
  for (const [z, w, h] of [
    [zDeck - 1.5, W, 0.16],
    [zDeck - 0.12, W, 0.13],
    [zQd, W + 0.12, 0.16],
    [zPoop + 0.2, POOP_HW + 0.3, 0.13],
  ] as const)
    boxes.push({
      c: [SX - 0.12, 0, z],
      size: [0.14, 2 * w + 0.12, h],
      color: L.gold,
    });
  const windowRow = (n: number, w: number, z0: number, h: number) => {
    const step = (2 * w) / n;
    for (let i = 0; i < n; i += 1) {
      const y = -w + step * (i + 0.5);
      const ww = step * 0.7;
      lights.push({
        kind: "window",
        p: [SX - 0.12, y, z0 + h / 2],
        n: aft,
        w: ww,
        h,
        deck: 0,
        seed: (i * 0.37 + z0) % 1,
        emergency: true,
      });
      // Its glazing bars.
      boxes.push(
        {
          c: [SX - 0.15, y, z0 + h / 2],
          size: [0.04, 0.05, h],
          color: L.trim,
          lod: 1,
        },
        {
          c: [SX - 0.15, y, z0 + h * 0.52],
          size: [0.04, ww, 0.05],
          color: L.trim,
          lod: 1,
        }
      );
    }
    for (let i = 0; i <= n; i += 1)
      boxes.push({
        c: [SX - 0.14, -w + step * i, z0 + h / 2],
        size: [0.12, 0.13, h + 0.2],
        color: L.gold,
      });
  };
  windowRow(6, W - 0.25, zDeck + 0.65, 1.15);
  windowRow(4, POOP_HW - 0.35, zQd + 0.5, 1.0);
  // The crest: a carved shell (ours), scrolls either side.
  sternPrism(ngon(0.42, 9, 0, zPoop + 0.85), L.gold, 0.1, 0.12);
  for (const s of sides)
    sternPrism(ngon(0.24, 8, s * 1.15, zPoop + 0.72), L.gold, 0.1, 0.1, 1);
  // Quarter galleries: a glazed bay each side.
  for (const s of sides) {
    const gx0 = stern + 0.25;
    const gx1 = stern + 2.75;
    const gz0 = zDeck + 0.25;
    const gz1 = zQd - 0.1;
    const gy = s * (edge(stern + 1.6) + 0.22);
    const gm = (gx0 + gx1) / 2;
    boxes.push({
      c: [gm, gy, (gz0 + gz1) / 2],
      size: [gx1 - gx0, 0.6, gz1 - gz0],
      color: L.upper,
    });
    for (const z of [gz0, gz1])
      boxes.push({
        c: [gm, gy + s * 0.04, z],
        size: [gx1 - gx0 + 0.12, 0.72, 0.13],
        color: L.gold,
      });
    for (const x of [gx0 + 0.65, gm + 0.0, gx1 - 0.65])
      lights.push({
        kind: "window",
        p: [x, gy + s * 0.33, (gz0 + gz1) / 2 + 0.05],
        n: [0, s, 0],
        w: 0.5,
        h: 1.0,
        deck: 0,
        seed: (x * 0.61 + 40) % 1,
        emergency: true,
      });
    cones.push(
      {
        a: [gm, gy, gz1 + 0.03],
        b: [gm, gy, gz1 + 0.7],
        r0: 0.75,
        r1: 0.12,
        paint: L.trim,
      },
      {
        a: [gm, gy - s * 0.05, gz0],
        b: [gm, gy - s * 0.12, gz0 - 0.85],
        r0: 0.42,
        r1: 0.04,
        paint: L.gold,
        lod: 1,
      }
    );
  }
  for (const [y, k] of [
    [0, 1],
    [1.75, 0.8],
    [-1.75, 0.8],
  ] as const) {
    const z = zPoop + (y === 0 ? 1.65 : 1.15);
    const x = stern + 0.1;
    boxes.push(
      {
        c: [x, y, z],
        size: [0.3 * k, 0.3 * k, 0.18],
        color: L.gold,
      },
      {
        c: [x, y, z + 0.4 * k],
        size: [0.36 * k, 0.36 * k, 0.6 * k],
        color: 0xffd98a,
      }
    );
    for (const [nx, ny] of [
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const)
      lights.push({
        kind: "window",
        p: [x + nx * 0.2 * k, y + ny * 0.2 * k, z + 0.4 * k],
        n: [nx, ny, 0],
        w: 0.3 * k,
        h: 0.52 * k,
        deck: 0,
        seed: 0.5,
        emergency: true,
      });
    cones.push({
      a: [x, y, z + 0.7 * k],
      b: [x, y, z + 1.1 * k],
      r0: 0.28 * k,
      r1: 0.03,
      paint: L.gold,
    });
  }
  // The transom's plank seams.
  for (let z = zDeck - 1.2; z < zPoop + 0.5; z += 0.36) {
    const w = z < zQd ? W : POOP_HW;
    boxes.push({
      c: [SX - 0.075, 0, z],
      size: [0.02, 2 * w - 0.08, 0.035],
      color: 0x24150c,
      lod: 1,
    });
  }
  // Her figurehead (ours): a gilded queen leaning out over the sea, her
  // gown sweeping back into the knee, a crown on her head.
  const FH = (
    a: V3,
    b: V3,
    r0: number,
    r1: number,
    color: number = L.gold,
    lod?: 1 | 2
  ) => cones.push({ a, b, r0, r1, paint: color, ...(lod ? { lod } : {}) });
  FH([16.3, 0, 7.3], [16.95, 0, 8.05], 0.14, 0.34);
  FH([16.95, 0, 8.05], [17.3, 0, 8.45], 0.34, 0.19);
  FH([17.3, 0, 8.45], [17.62, 0, 8.8], 0.19, 0.25);
  FH([17.62, 0, 8.8], [17.72, 0, 8.93], 0.25, 0.09);
  FH([17.72, 0, 8.93], [17.79, 0, 9.05], 0.08, 0.13);
  FH([17.79, 0, 9.05], [17.88, 0, 9.22], 0.13, 0.1);
  FH([17.84, 0, 9.19], [17.89, 0, 9.31], 0.12, 0.15, L.trim);
  for (const s of sides) {
    FH([17.6, s * 0.22, 8.78], [17.3, s * 0.36, 8.4], 0.08, 0.06, L.gold, 1);
    FH([17.3, s * 0.36, 8.4], [17.5, s * 0.16, 8.28], 0.06, 0.05, L.gold, 1);
  }

  // The quarterdeck's front: a door between windows, stairs either side.
  const front = QD_TO + 0.03;
  panels.push({
    pts: [
      [front, -0.42, Sh(QD_TO)],
      [front, 0.42, Sh(QD_TO)],
      [front, 0.42, Sh(QD_TO) + 1.85],
      [front, -0.42, Sh(QD_TO) + 1.85],
    ],
    n: [1, 0, 0],
    color: L.dark,
  });
  for (const s of sides) {
    lights.push({
      kind: "window",
      p: [front + 0.02, s * 1.25, Sh(QD_TO) + 1.3],
      n: [1, 0, 0],
      w: 0.6,
      h: 0.6,
      deck: 0,
      seed: 0.3,
      emergency: true,
    });
    for (let i = 0; i < 6; i += 1)
      boxes.push({
        c: [QD_TO + 1.6 - i * 0.27, s * 2.35, Sh(QD_TO) + 0.25 + i * 0.38],
        size: [0.3, 0.8, 0.07],
        color: L.trim,
        lod: 1,
      });
  }

  // Her bow: the knee of her head, the beakhead's rails, a carved scroll,
  // the catheads and their anchors.
  const KNEE: [number, number][] = [
    [13.4, 3.9],
    [14.6, 4.6],
    [15.7, 5.6],
    [16.6, 6.7],
    [17.2, 7.7],
    [17.1, 8.25],
    [16.3, 8.2],
    [15.0, 7.9],
    [14.2, 7.7],
    [13.9, 6.2],
  ];
  prisms.push({
    o: [0, 0, 0],
    u: [1, 0, 0],
    v: [0, 0, 1],
    pts: KNEE,
    depth: 0.32,
    color: L.upper,
  });
  prisms.push({
    o: [16.95, 0, 8.0],
    u: [1, 0, 0],
    v: [0, 0, 1],
    pts: ngon(0.34, 12),
    depth: 0.4,
    color: L.gold,
  });
  prisms.push({
    o: [13.4, 0, 7.75],
    u: [Math.cos(0.1), 0, Math.sin(0.1)],
    v: [0, 1, 0],
    pts: [
      [0, -1.3],
      [2.2, -0.65],
      [3.4, -0.2],
      [3.4, 0.2],
      [2.2, 0.65],
      [0, 1.3],
    ],
    depth: 0.14,
    color: L.trim,
  });
  const fcHalf = edge(FC_TO);
  for (const s of sides) {
    for (const [dz, r] of [
      [1.25, 0.07],
      [0.55, 0.06],
    ] as const) {
      const pts: V3[] = [];
      for (let i = 0; i <= 6; i += 1) {
        const t = i / 6;
        pts.push([
          FC_TO + 0.05 + 3.9 * t,
          s * ((fcHalf - 0.1) * (1 - t) ** 1.2 + 0.2),
          7.75 + dz * (1 - t) ** 0.8 + 0.35 * t + Math.sin(Math.PI * t) * 0.12,
        ]);
      }
      slides.push({ points: pts, r, color: L.gold });
    }
    const cx = FC_TO - 1.0;
    const cz = fcTop(cx) - 0.1;
    const e = edge(cx);
    boxes.push({
      c: [cx, s * (e + 0.4), cz],
      size: [0.28, 1.3, 0.28],
      color: L.wale,
    });
    const ay = s * (e + 0.75);
    boxes.push(
      { c: [cx, ay, cz - 1.5], size: [0.15, 0.15, 2.4], color: L.iron },
      { c: [cx, ay, cz - 0.45], size: [1.7, 0.2, 0.2], color: L.wale },
      {
        c: [cx - 0.42, ay, cz - 2.55],
        size: [1.0, 0.16, 0.16],
        color: L.iron,
        pitch: -0.6,
      },
      {
        c: [cx + 0.42, ay, cz - 2.55],
        size: [1.0, 0.16, 0.16],
        color: L.iron,
        pitch: 0.6,
      }
    );
  }

  // -------------------------------------------------------------------------
  // Her rig.
  const R = REVENGE_RIG;
  const brace = R.braceDeg * TO_RAD;
  // A yard from its starboard arm to its port arm: braced with the port arm
  // forward, square to the breeze from over her port quarter.
  const yardDir: V3 = [Math.sin(brace), Math.cos(brace), 0];
  const leeward: V3 = [Math.cos(brace), -Math.sin(brace), 0];
  const spar = (
    a: V3,
    b: V3,
    r0: number,
    r1 = r0,
    p: RigSpar["paint"] = "mast",
    extra: Partial<RigSpar> = {}
  ): RigSpar => ({ a, b, r0, r1, paint: p, ...extra });
  const wire = (a: V3, b: V3): Wire => ({ a, b, kind: "rig" });
  const arm = (x: number, z: number, d: number): V3 => [
    x + yardDir[0] * d,
    yardDir[1] * d,
    z,
  ];
  function yard(x: number, z: number, length: number): RigSpar[] {
    const h = length / 2;
    const r = Math.max(0.09, length * 0.0115);
    return [
      spar([x, 0, z], arm(x, z, h), r, r * 0.45),
      spar([x, 0, z], arm(x, z, -h), r, r * 0.45),
    ];
  }
  function squareSail(
    x: number,
    zHead: number,
    headLen: number,
    xFoot: number,
    zFoot: number,
    footLen: number,
    belly: number
  ): Sail {
    return {
      head: [arm(x, zHead, -headLen / 2), arm(x, zHead, headLen / 2)],
      foot: [arm(xFoot, zFoot, -footLen / 2), arm(xFoot, zFoot, footLen / 2)],
      belly,
      toward: leeward,
      color: L.canvas,
    };
  }
  const rope = (a: V3, b: V3, r = 0.035): RigSpar => ({
    a,
    b,
    r0: r,
    r1: r,
    paint: L.rope,
    thin: true,
    lod: 1,
  });
  function shrouds(
    xTop: number,
    zTop: number,
    feet: (s: 1 | -1) => V3[],
    topHalf: number,
    step = 0.42
  ): { heavy: [V3, V3][]; rat: Wire[] } {
    const heavy: [V3, V3][] = [];
    const rat: Wire[] = [];
    for (const s of sides) {
      const lines = feet(s).map((f): [V3, V3] => [
        [xTop, s * topHalf, zTop],
        f,
      ]);
      heavy.push(...lines);
      const zLow = Math.max(...lines.map(([, b]) => b[2])) + 0.4;
      const at = ([a, b]: [V3, V3], z: number): V3 => {
        const t = (z - b[2]) / (a[2] - b[2]);
        return [b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t, z];
      };
      for (let z = zLow; z < zTop - 0.6; z += step)
        for (let i = 0; i < lines.length - 1; i += 1)
          rat.push(wire(at(lines[i], z), at(lines[i + 1], z)));
    }
    return { heavy, rat };
  }
  const chains =
    (x: number, n: number, z: (x: number) => number) =>
    (s: 1 | -1): V3[] =>
      Array.from({ length: n }, (_, i) => {
        const fx = x + 0.4 - i * 0.62;
        return [fx, s * (edge(fx) + 0.45), z(fx)];
      });
  const top = (x: number, z: number, r: number): RigSpar[] => [
    spar([x + 0.1, 0, z - 0.08], [x + 0.1, 0, z + 0.08], r, r, "mast"),
    spar([x + 0.1, 0, z + 0.08], [x + 0.1, 0, z + 0.36], r, r, L.trim, {
      lod: 1,
    }),
  ];
  const cap = (x: number, z: number): RigBox => ({
    c: [x + 0.2, 0, z],
    size: [0.85, 0.5, 0.24],
    paint: L.iron,
  });
  const topFeet =
    (x: number, z: number, r: number) =>
    (s: 1 | -1): V3[] =>
      [-0.5, 0, 0.5].map((dx): V3 => [x + dx, s * (r - 0.12), z + 0.08]);

  const F = R.fore;
  const M = R.main;
  const Z = R.mizzen;
  const foreDeck = fcTop(F.x);
  const mainDeck = Sh(M.x);
  const mizDeck = qdTop(Z.x);
  const fT = F.x + 0.35;
  const mT = M.x + 0.38;
  const zT = Z.x + 0.28;
  const steeve = R.bowsprit.steeveDeg * TO_RAD;
  const bs = (len: number): V3 => [
    R.bowsprit.heelX + len * Math.cos(steeve),
    0,
    R.bowsprit.heelZ + len * Math.sin(steeve),
  ];
  const bsEnd = bs(R.bowsprit.length);

  const foreShrouds = shrouds(
    F.x,
    F.top - 0.25,
    chains(F.x, 4, (x) => fcTop(x) - 0.3),
    0.24
  );
  const foreTopShrouds = shrouds(
    fT,
    F.topHead - 0.2,
    topFeet(F.x, F.top, R.topR.fore),
    0.13
  );
  const mainShrouds = shrouds(
    M.x,
    M.top - 0.25,
    chains(M.x, 5, (x) => Sh(x) + WAIST_H - 0.15),
    0.26
  );
  const mainTopShrouds = shrouds(
    mT,
    M.topHead - 0.2,
    topFeet(M.x, M.top, R.topR.main),
    0.14
  );
  const mizShrouds = shrouds(
    Z.x,
    Z.top - 0.2,
    chains(Z.x, 3, (x) => qdTop(x) + 0.1),
    0.2
  );
  const heavy = (h: [V3, V3][], r?: number) => h.map(([a, b]) => rope(a, b, r));
  const lines = (h: [V3, V3][]) => h.map(([a, b]) => wire(a, b));

  const jib: Sail = {
    head: [
      [fT + 0.3, 0, F.topHead - 2.2],
      [fT + 0.35, 0, F.topHead - 2.4],
    ],
    foot: [bs(11.6), [bs(3)[0] - 0.5, -0.9, bs(3)[2] + 1.3]],
    belly: 0.7,
    toward: [0, -1, 0],
    color: L.canvas,
  };

  const rig: RigPart[] = [
    {
      id: "fore",
      pivot: [F.x, 0, foreDeck + 0.6],
      spars: [
        spar([F.x, 0, foreDeck - 0.1], [F.x, 0, F.cap + 0.1], 0.27, 0.21),
        spar([fT, 0, F.top - 1], [fT, 0, F.topHead + 0.4], 0.17, 0.11),
        spar(
          [fT + 0.16, 0, F.topHead - 0.8],
          [fT + 0.16, 0, F.truck],
          0.1,
          0.05
        ),
        ...top(F.x, F.top, R.topR.fore),
        ...yard(F.x + 0.4, 15.0, 11.4),
        ...yard(fT + 0.28, 22.9, 8.4),
        ...yard(fT + 0.34, 28.2, 5.2),
        ...heavy(foreTopShrouds.heavy, 0.025),
      ],
      boxes: [cap(F.x, F.cap)],
      // Her shrouds and stays: gone (let go) when it falls.
      wires: [
        ...lines(foreShrouds.heavy),
        ...foreShrouds.rat,
        ...foreTopShrouds.rat,
        wire([F.x + 0.2, 0, F.top - 0.1], bs(6.5)),
        wire([fT + 0.12, 0, F.topHead - 0.2], bs(11.8)),
        wire([fT + 0.18, 0, F.truck - 0.6], bsEnd),
        ...sides.map((s) =>
          wire(
            [fT, s * 0.12, F.topHead - 0.2],
            [F.x - 3.2, s * (edge(F.x - 3.2) + 0.3), Sh(F.x - 3.2) + 0.9]
          )
        ),
      ],
      sails: [
        squareSail(F.x + 0.55, 14.85, 10.8, F.x + 0.9, 10.0, 11.2, 1.25),
        squareSail(fT + 0.45, 22.75, 7.9, F.x + 0.55, 15.35, 10.7, 1.45),
        squareSail(fT + 0.45, 28.05, 4.8, fT + 0.45, 23.2, 7.9, 0.9),
        jib,
      ],
    },
    {
      id: "main",
      pivot: [M.x, 0, mainDeck],
      fixed: true,
      spars: [
        spar([M.x, 0, mainDeck - 0.1], [M.x, 0, M.cap + 0.1], 0.32, 0.24),
        spar([mT, 0, M.top - 1], [mT, 0, M.topHead + 0.4], 0.19, 0.12),
        spar(
          [mT + 0.18, 0, M.topHead - 0.8],
          [mT + 0.18, 0, M.truck],
          0.11,
          0.05
        ),
        ...top(M.x, M.top, R.topR.main),
        ...yard(M.x + 0.44, 16.5, 13.4),
        ...yard(mT + 0.3, 25.7, 9.8),
        ...yard(mT + 0.36, 31.4, 6.0),
        ...heavy(mainShrouds.heavy),
        ...heavy(mainTopShrouds.heavy, 0.025),
        rope(
          [M.x + 0.25, 0, M.top - 0.15],
          [F.x - 0.5, 0, foreDeck + 0.3],
          0.06
        ),
      ],
      boxes: [cap(M.x, M.cap)],
      wires: [
        ...mainShrouds.rat,
        ...mainTopShrouds.rat,
        ...sides.map((s) =>
          wire(
            [mT, s * 0.14, M.topHead - 0.2],
            [M.x - 4.2, s * (edge(M.x - 4.2) + 0.3), Sh(M.x - 4.2) + 0.9]
          )
        ),
      ],
    },
    {
      id: "mizzen",
      pivot: [Z.x, 0, mizDeck],
      fixed: true,
      spars: [
        spar([Z.x, 0, mizDeck - 0.1], [Z.x, 0, Z.cap + 0.1], 0.21, 0.16),
        spar([zT, 0, Z.top - 0.8], [zT, 0, Z.truck], 0.12, 0.05),
        ...top(Z.x, Z.top, R.topR.mizzen),
        ...yard(zT + 0.24, 21.9, 5.8),
        ...yard(Z.x + 0.32, 15.2, 7.6),
        // Her spanker's gaff and boom.
        spar([Z.x - 0.25, 0, 14.6], [Z.x - 5.9, 0, 17.4], 0.1, 0.06),
        spar([Z.x - 0.25, 0, 11.9], [Z.x - 7.4, 0, 12.7], 0.12, 0.07),
        ...heavy(mizShrouds.heavy),
        rope([Z.x + 0.2, 0, Z.top - 0.15], [M.x - 0.4, 0, mainDeck + 4], 0.045),
      ],
      boxes: [cap(Z.x, Z.cap)],
      wires: [
        ...mizShrouds.rat,
        wire([zT + 0.1, 0, Z.truck - 0.6], [mT, 0, M.top + 0.3]),
        wire([Z.x - 5.9, 0, 17.4], [zT, 0, Z.truck - 2]),
      ],
    },
    {
      id: "bowsprit",
      pivot: bs(0),
      fixed: true,
      spars: [
        spar(bs(0), bsEnd, 0.27, 0.11),
        ...yard(bs(8.2)[0], bs(8.2)[2] - 0.55, 6.6),
      ],
      wires: [wire(bs(8), [16.6, 0, 6.8]), wire(bs(3.4), [15.7, 0, 5.8])],
    },
    { id: "carvings", pivot: [stern, 0, zDeck], fixed: true, spars: cones },
    ...guns,
  ];

  // The main and mizzen sails (they stay with her).
  sails.push(
    squareSail(M.x + 0.6, 16.35, 12.7, M.x + 1.0, 9.9, 13.2, 1.5),
    squareSail(mT + 0.48, 25.55, 9.2, M.x + 0.6, 16.9, 12.6, 1.75),
    squareSail(mT + 0.48, 31.25, 5.6, mT + 0.48, 26.0, 9.2, 1.05),
    squareSail(zT + 0.4, 21.75, 5.4, Z.x + 0.5, 15.6, 7.2, 1.0),
    {
      head: [
        [Z.x - 0.4, 0, 14.5],
        [Z.x - 5.8, 0, 17.2],
      ],
      foot: [
        [Z.x - 0.4, 0, 12.1],
        [Z.x - 7.2, 0, 12.85],
      ],
      belly: 0.7,
      toward: [0, -1, 0],
      color: L.canvas,
    }
  );

  // Her black flag at her main truck, its skull on both sides.
  const D = REVENGE_FLAG.dir;
  const [fx, fy, fz] = REVENGE_FLAG.at;
  const fly = REVENGE_FLAG.fly;
  const hoist = REVENGE_FLAG.hoist;
  const side: V3 = [-D[1], D[0], 0];
  const flagSail: Sail = {
    head: [
      [fx, fy, fz],
      [fx + D[0] * fly, fy + D[1] * fly, fz],
    ],
    foot: [
      [fx, fy, fz - hoist],
      [fx + D[0] * fly, fy + D[1] * fly, fz - hoist],
    ],
    belly: 0.16,
    toward: side,
    color: L.flag,
    flag: true,
  };
  const skullAt: V3 = [
    fx + D[0] * fly * 0.5,
    fy + D[1] * fly * 0.5,
    fz - hoist * 0.5,
  ];
  const big = hoist * 0.62;
  const decal = (
    pts: [number, number][],
    depth: number,
    color: number
  ): Prism => ({
    o: skullAt,
    u: D,
    v: [0, 0, 1],
    pts: pts.map(([a, b]) => [a * big, b * big]),
    depth,
    color,
  });
  rig.push({
    id: "flag",
    pivot: REVENGE_FLAG.at,
    spars: [],
    sails: [flagSail],
    prisms: [
      decal(SKULL, 0.4, L.bone),
      ...SKULL_HOLES.map((h) => decal(h, 0.44, L.flag)),
    ],
  });

  // Her broken planks at her port bow: a dark, jagged hole across the
  // wales with its plank ends sprung outward, and split planks aft of it.
  const wound: RigPart = {
    id: "wound",
    pivot: [9.5, 3, 4.2],
    hidden: true,
    spars: [],
    boxes: [],
    prisms: [],
  };
  const hole = (x0: number, x1: number, z0: number, z1: number, k: number) => {
    const n = 4;
    const rows = Math.max(2, Math.round((z1 - z0) / 0.32));
    for (let j = 0; j < rows; j += 1) {
      const z = z0 + ((z1 - z0) * (j + 0.5)) / rows;
      const jag = (q: number) => {
        const v = Math.sin(q * 91.7 + j * 47.3 + k * 13.1) * 43758.5;
        return v - Math.floor(v);
      };
      const mid = 1 - Math.abs((j + 0.5) / rows - 0.5) * 1.1;
      const a = (x0 + x1) / 2 - ((x1 - x0) / 2) * mid - jag(1) * 0.35;
      const b = (x0 + x1) / 2 + ((x1 - x0) / 2) * mid + jag(2) * 0.35;
      const h = (z1 - z0) / rows / 2;
      for (let i = 0; i < n; i += 1) {
        const xa = a + ((b - a) * i) / n;
        const xb = a + ((b - a) * (i + 1)) / n;
        const xm = (xa + xb) / 2;
        const slope = (hb(xb, z) - hb(xa, z)) / (xb - xa);
        const len = Math.hypot(1, slope);
        const up = (hb(xm, z + 0.2) - hb(xm, z - 0.2)) / 0.4;
        const ul = Math.hypot(1, up);
        wound.prisms!.push({
          o: [xm, hb(xm, z) + 0.05, z],
          u: [-1 / len, -slope / len, 0],
          v: [0, up / ul, 1 / ul],
          pts: [
            [(-(xb - xa) / 2) * len, -h * 1.02],
            [((xb - xa) / 2) * len, -h * 1.02],
            [((xb - xa) / 2) * len, h * 1.02],
            [(-(xb - xa) / 2) * len, h * 1.02],
          ],
          depth: 0.1,
          color: L.dark,
        });
      }
      // The plank ends, sprung out either side of the hole.
      for (const [x, dir, q] of [
        [a, 1, 3],
        [b, -1, 4],
      ] as const) {
        const l = 0.55 + jag(q) * 0.75;
        const out = 0.25 + jag(q + 2) * 0.5;
        const y = hb(x, z) + 0.06;
        wound.spars.push({
          a: [x - dir * 0.15, y, z],
          b: [x + dir * l, y + out, z + (jag(q + 4) - 0.5) * 0.35],
          r0: h * 0.72,
          r1: 0.02,
          paint: j % 2 ? L.oak : L.splinter,
        });
      }
    }
  };
  hole(7.4, 11.2, 3.5, 5.6, 1);
  hole(2.6, 5.0, 3.55, 4.7, 5);
  rig.push(wound);

  // Channels, gratings, the capstan, the wheel, barrels on deck.
  for (const s of sides)
    for (const [x, n, z] of [
      [F.x - 0.55, 2.9, fcTop(F.x) - 0.36],
      [M.x - 0.85, 3.5, Sh(M.x) + WAIST_H - 0.22],
      [Z.x - 0.25, 2.2, qdTop(Z.x) + 0.05],
    ] as const)
      boxes.push({
        c: [x, s * (edge(x) + 0.26), z],
        size: [n, 0.5, 0.11],
        color: L.wale,
      });
  const hatches: Hatch[] = [
    { x0: 3.4, x1: 5.4, hw: 0.95, z: Sh(4.4), h: 0.3, color: 0x2a2018 },
    { x0: -4.0, x1: -2.4, hw: 0.8, z: Sh(-3.2), h: 0.3, color: 0x2a2018 },
  ];
  const capstans: Placement[] = [{ p: [6.9, 0, Sh(6.9)], yaw: 0, scale: 0.8 }];
  for (const [x, y] of [
    [1.6, 1.9],
    [2.2, 2.2],
    [1.7, -2.1],
  ] as const)
    cones.push(
      {
        a: [x, y, Sh(x)],
        b: [x, y, Sh(x) + 0.8],
        r0: 0.3,
        r1: 0.3,
        paint: 0x8a5f36,
        lod: 1,
      },
      {
        a: [x, y, Sh(x) + 0.32],
        b: [x, y, Sh(x) + 0.42],
        r0: 0.32,
        r1: 0.32,
        paint: L.iron,
        lod: 2,
      }
    );
  const wx = -8.0;
  const wz = qdTop(wx);
  prisms.push({
    o: [wx, 0, wz + 0.95],
    u: [0, 1, 0],
    v: [0, 0, 1],
    pts: ngon(0.62, 10),
    depth: 0.08,
    color: L.trim,
    lod: 1,
  });
  boxes.push({
    c: [wx - 0.25, 0, wz + 0.45],
    size: [0.3, 0.4, 0.9],
    color: L.upper,
    lod: 1,
  });

  const mast = (
    id: MastRecipe["id"],
    x: number,
    baseZ: number,
    topZ: number,
    r0: number
  ): MastRecipe => ({
    id,
    x,
    baseZ,
    topZ,
    r0,
    r1: r0 * 0.35,
    rake: 0,
    rigged: true,
  });
  const masts: MastRecipe[] = [
    mast("fore", F.x, foreDeck, F.truck, 0.27),
    mast("main", M.x, mainDeck, M.truck, 0.32),
    mast("mizzen", Z.x, mizDeck, Z.truck, 0.21),
  ];

  // Her two boats, stowed at her rail and hoisted out on her yards' tackles
  // (no davits in 1718): one a side abreast the mainmast.
  const boats: BoatRecipe[] = sides.map((s, index) => {
    const x = -3.4;
    const e = edge(x);
    return {
      index,
      label: s > 0 ? "Her longboat" : "Her pinnace",
      kind: "lifeboat",
      side: s > 0 ? "port" : "starboard",
      x,
      y: s * (e + 0.95),
      z: Sh(x) + 1.0,
      length: 5.6,
      beam: 1.7,
      depth: 0.75,
      hasDavits: true,
      edgeY: s * (e - 0.05),
      deckZ: Sh(x),
    };
  });

  const postX = (z: number) => -spec.lbp / 2 - 0.13 * Math.max(0, z);
  const rudderTop = 6.4;
  const rudder: ShipRecipe["rudder"] = {
    outline: [
      [postX(0.1) - 0.04, 0.1],
      [postX(0.1) - 1.05, 0.1],
      [postX(rudderTop) - 0.5, rudderTop],
      [postX(rudderTop) - 0.04, rudderTop],
    ],
    thickness: 0.26,
    centre: [postX(3) - 0.4, 0, 3],
    posts: [],
  };

  return {
    spec,
    hull,
    layout,
    deckIndex,
    deckZ,
    ledgeDecks: ["Gun", "Hold"],
    houses: [],
    domes: [],
    funnels: [],
    masts,
    boats,
    davits: [],
    lights,
    vents: [],
    benches: [],
    bollards: [],
    capstans,
    cranes: [],
    hatches,
    rails: [],
    wires: [],
    funnelGuys: [],
    propellers: [],
    rudder,
    bossings: [],
    anchors: [],
    names: [],
    paint,
    blocks,
    boxes,
    slides,
    staffs: [],
    rig,
    sails,
    prisms,
    panels,
    planked: true,
    trimFollowsFunnel: true,
  };
}
