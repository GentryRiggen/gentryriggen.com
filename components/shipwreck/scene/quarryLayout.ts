import type { QualityTier } from "@/lib/shipwreck/playback";

/**
 * The $1 Yacht's flooded quarry, as data (README "The $1 Yacht's quarry"):
 * the lake's shoreline, the rock ledge with the crane and the shed, the low
 * cliffs, the trees and the numbered buoys. By eye from her pictures: no
 * plan of the lake is drawn, so every size and place here is ours.
 *
 * Scene axes (x ahead of her as she is put in, z to starboard, y up, the
 * water at 0), in metres at her own size. A bigger ship in her story gets
 * the whole quarry that many times bigger (`lakeScaleFor`), about the spot
 * where she lies.
 */

export type P2 = readonly [x: number, z: number];

export const QUARRY_DEPTH_M = 10.7;

/** The shoreline, anticlockwise from the ledge's after end (she lies at
 *  the origin; the ledge is on her port side, z < 0). */
const OUTLINE: readonly P2[] = [
  [-64, -13],
  [-45, -18.5],
  [-25, -20.5],
  [-5, -20],
  [14, -21.5],
  [30, -25],
  [43, -40],
  [64, -64],
  [108, -84],
  [165, -90],
  [216, -77],
  [259, -46],
  [286, -4],
  [288, 46],
  [267, 98],
  [220, 136],
  [150, 158],
  [70, 165],
  [-10, 157],
  [-75, 134],
  [-120, 95],
  [-135, 50],
  [-118, 14],
  [-90, -4],
];

/** The middle of the lake: far land is laid out from it. */
export const LAKE_MIDDLE: P2 = [76, 40];

/** The ledge runs between these (x), where the shore is on her port side. */
const LEDGE_X = [-58, 36] as const;
export const LEDGE_HEIGHT_M = 2.3;
/** How far inland the woods begin behind the ledge, and behind the cliffs. */
const LEDGE_WOODS_M = 44;
const CLIFF_WOODS_M = 5;

export function hash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function smooth(a: number, b: number, x: number): number {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

/** A point on the shoreline. */
export interface ShorePoint {
  x: number;
  z: number;
  /** Unit, away from the water. */
  nx: number;
  nz: number;
  /** The rock's height over the water at its edge (m). */
  top: number;
  /** 1 on the ledge, 0 on the cliffs. */
  ledge: number;
  /** Where the trees begin, inland (m). */
  woods: number;
  /** Distance along the shore (m). */
  s: number;
}

function catmull(p0: P2, p1: P2, p2: P2, p3: P2, u: number): P2 {
  const f = (a: 0 | 1) =>
    0.5 *
    (2 * p1[a] +
      (p2[a] - p0[a]) * u +
      (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * u * u +
      (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * u * u * u);
  return [f(0), f(1)];
}

/** How much of the ledge a place on the shore is (0..1). */
function ledgeAt(x: number, z: number): number {
  if (z > 0) return 0;
  return (
    smooth(LEDGE_X[0] - 14, LEDGE_X[0] + 8, x) *
    (1 - smooth(LEDGE_X[1] - 3, LEDGE_X[1] + 13, x))
  );
}

/** How far the woods stand back from the rock (0..1 of the ledge's way):
 *  closing in gently past its ends. */
function clearingAt(x: number, z: number): number {
  if (z > 0) return 0;
  return smooth(-92, -50, x) * (1 - smooth(34, 78, x));
}

/** The cliffs' height along the shore (m): low, with taller faces. */
function cliffTop(s: number): number {
  return (
    6 +
    2.2 * Math.sin(s * 0.021 + 1) +
    1.3 * Math.sin(s * 0.067) +
    hash(Math.floor(s / 9), 3) * 1.4
  );
}

/**
 * The shoreline closed, in order: a point about every 1.6 m on the ledge
 * (its blocks) and 4.5 m on the cliffs, stepping in and out as broken
 * granite does.
 */
function buildShore(): ShorePoint[] {
  const n = OUTLINE.length;
  const raw: P2[] = [];
  for (let i = 0; i < n; i += 1) {
    const p0 = OUTLINE[(i + n - 1) % n];
    const p1 = OUTLINE[i];
    const p2 = OUTLINE[(i + 1) % n];
    const p3 = OUTLINE[(i + 2) % n];
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const mid = ledgeAt((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2);
    const steps = Math.max(2, Math.round(len / (mid > 0.1 ? 1.6 : 4.5)));
    for (let k = 0; k < steps; k += 1)
      raw.push(catmull(p0, p1, p2, p3, k / steps));
  }
  const out: ShorePoint[] = [];
  let s = 0;
  const m = raw.length;
  for (let i = 0; i < m; i += 1) {
    const a = raw[(i + m - 1) % m];
    const b = raw[(i + 1) % m];
    const [x, z] = raw[i];
    const tx = b[0] - a[0];
    const tz = b[1] - a[1];
    const l = Math.hypot(tx, tz) || 1;
    // The lake lies to the left of the way round: away from it is right.
    const nx = tz / l;
    const nz = -tx / l;
    const ledge = ledgeAt(x, z);
    const clear = clearingAt(x, z);
    // Blocks: whole runs of two or three points stand proud or back.
    const block = Math.floor(s / (ledge > 0.5 ? 3.4 : 11));
    const step =
      (hash(block, 1) - 0.5) * (ledge > 0.5 ? 1.3 : 2.6) +
      (hash(i, 2) - 0.5) * 0.35;
    const low = LEDGE_HEIGHT_M + (hash(block, 4) - 0.5) * 0.9;
    out.push({
      x: x + nx * step,
      z: z + nz * step,
      nx,
      nz,
      top: low * ledge + cliffTop(s) * (1 - ledge),
      ledge,
      woods:
        (LEDGE_WOODS_M + 5 * Math.sin(s * 0.11)) * clear +
        CLIFF_WOODS_M * (1 - clear),
      s,
    });
    s += Math.hypot(b[0] - x, b[1] - z);
  }
  return out;
}

export const QUARRY_SHORE: readonly ShorePoint[] = buildShore();

/** The nearest shore point and the distance inland (− out on the water). */
export function shoreNear(
  x: number,
  z: number
): { point: ShorePoint; inland: number } {
  let best = Infinity;
  let point = QUARRY_SHORE[0];
  let inside = false;
  const n = QUARRY_SHORE.length;
  for (let i = 0, j = n - 1; i < n; j = i, i += 1) {
    const a = QUARRY_SHORE[j];
    const b = QUARRY_SHORE[i];
    const ex = b.x - a.x;
    const ez = b.z - a.z;
    const u = Math.min(
      1,
      Math.max(0, ((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez || 1))
    );
    const d = Math.hypot(x - a.x - ex * u, z - a.z - ez * u);
    if (d < best) {
      best = d;
      point = u < 0.5 ? a : b;
    }
    if (
      a.z > z !== b.z > z &&
      x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x
    )
      inside = !inside;
  }
  return { point, inland: inside ? -best : best };
}

/** The land's rise inland of the rock's edge (m). */
export function landRise(inland: number): number {
  return 0.02 * Math.min(inland, 60) + 5 * smooth(100, 900, inland);
}

/** The trees' tops over the ground, where the woods stand. */
const CANOPY_M = 15;

/**
 * The quarry's ground under a scene point, for the camera to keep over:
 * the lake's floor, the rock's top and the treetops, `scale` times as big.
 */
export function quarryGround(scale: number): (x: number, z: number) => number {
  return (x, z) => {
    const { point, inland } = shoreNear(x / scale, z / scale);
    // (A little out over the water too, so no camera brushes the rock.)
    if (inland < -1.2) return -QUARRY_DEPTH_M * scale;
    const land = point.top + landRise(Math.max(0, inland));
    const trees =
      (CANOPY_M + 2) * smooth(point.woods - 5, point.woods + 1, inland);
    return (land + trees) * scale;
  };
}

// --- What stands on the ledge.

/** The crane: its turntable's middle, its jib's reach and tip height with
 *  the jib over her, and its turn away once she is down (radians). */
export const CRANE = {
  x: 3,
  z: -33,
  /** The carrier's length lies along the ledge, a little askew. */
  yaw: 0.22,
  tipX: -0.7,
  tipZ: 0,
  tipY: 27,
  pivotY: 4.1,
  awayRad: 1.25,
} as const;
export const CRANE_AWAY_S = [12, 34] as const;

/** 0 with the jib over her, 1 swung away over the ledge. */
export function craneAwayAt(t: number): number {
  return smooth(CRANE_AWAY_S[0], CRANE_AWAY_S[1], t);
}

export const SHED = {
  x: 27,
  z: -40,
  yaw: 0.35,
  l: 9,
  w: 6,
  eaves: 2.7,
  ridge: 4.1,
} as const;

export interface LedgePerson {
  x: number;
  z: number;
  yaw: number;
  wave: number;
}
/** A few people on the ledge, come to look (and to wave). */
export const LEDGE_PEOPLE: readonly LedgePerson[] = [
  { x: 10.5, z: -23.6, yaw: 1.9, wave: 1 },
  { x: 12.3, z: -24.4, yaw: 2.1, wave: 0 },
  { x: 16, z: -25.4, yaw: 2.2, wave: 1 },
  { x: -10, z: -23.2, yaw: 1.4, wave: 0 },
  { x: -11.6, z: -23.9, yaw: 1.2, wave: 1 },
  { x: 9, z: -31.5, yaw: 1.7, wave: 0 },
];

/** Loose granite blocks on the ledge: [x, z, size]. */
export const LEDGE_ROCKS: readonly (readonly [number, number, number])[] = [
  [13.6, -29.4, 1.2],
  [15.2, -30.3, 0.9],
  [-16, -24.5, 1.5],
  [-18.5, -25.6, 1],
  [20.5, -26.6, 1.7],
  [-31, -26, 1.8],
  [-34.5, -24.2, 1.2],
  [5.6, -25.5, 0.7],
];

// --- Buoys.

export interface Buoy {
  digit: number;
  x: number;
  z: number;
  r: number;
}
/** The dive club's white numbered buoys; 9 floats by her stern. */
export const BUOYS: readonly Buoy[] = [
  { digit: 9, x: -9.5, z: -11.2, r: 0.6 },
  { digit: 4, x: 46, z: -22, r: 0.5 },
  { digit: 7, x: 78, z: -38, r: 0.5 },
  { digit: 2, x: 70, z: -18, r: 0.5 },
  { digit: 6, x: 112, z: -44, r: 0.5 },
  { digit: 3, x: 33, z: 46, r: 0.5 },
  { digit: 5, x: -48, z: 40, r: 0.5 },
  { digit: 8, x: 96, z: 70, r: 0.5 },
  { digit: 1, x: -62, z: 14, r: 0.5 },
];

// --- Trees.

export interface Tree {
  x: number;
  z: number;
  /** Its foot (m over the water). */
  y: number;
  h: number;
  r: number;
  kind: "leafy" | "pine" | "bush";
  /** 0..1: its shade of green. */
  tone: number;
}

/** Clumps on the ledge itself, as by hand: between the crane and the
 *  water's edge, and at either end. */
const LEDGE_TREES: readonly (readonly [
  number,
  number,
  number,
  Tree["kind"],
])[] = [
  [-21, -27, 8.5, "leafy"],
  [-25, -25.5, 7, "leafy"],
  [-23.5, -30, 9.5, "leafy"],
  [-28.5, -28.5, 6, "pine"],
  [-17.5, -24, 2.6, "bush"],
  [-41, -25, 9, "leafy"],
  [-46, -23, 7.5, "leafy"],
  [-38, -31, 11, "leafy"],
  [-50, -27, 11, "pine"],
  [23.5, -28.5, 7.2, "leafy"],
  [30.5, -30, 8.6, "leafy"],
  [27.5, -27.5, 3, "bush"],
  [34, -33, 10, "leafy"],
  [18.5, -23.6, 1.8, "bush"],
  [-13, -40, 9, "leafy"],
  [16, -43, 10, "leafy"],
];

export const TREE_COUNTS: Record<QualityTier, number> = {
  high: 300,
  medium: 210,
  low: 130,
};

function treeAt(
  x: number,
  z: number,
  h: number,
  kind: Tree["kind"],
  i: number
): Tree {
  const { point, inland } = shoreNear(x, z);
  return {
    x,
    z,
    y: point.top + landRise(Math.max(0, inland)) - 0.2,
    h,
    r: kind === "bush" ? h * 0.75 : h * (kind === "pine" ? 0.2 : 0.36),
    kind,
    tone: hash(i, 9),
  };
}

/** The trees: the ledge's clumps, then the front of the woods all round,
 *  spread evenly whatever the tier takes of them. */
export function quarryTrees(count: number): Tree[] {
  const out = LEDGE_TREES.map(([x, z, h, kind], i) => treeAt(x, z, h, kind, i));
  const total = QUARRY_SHORE[QUARRY_SHORE.length - 1].s;
  let k = 0;
  for (let i = 0; i < count; i += 1) {
    const at = ((i + 0.6 * hash(i, 5)) / count) * total;
    while (k < QUARRY_SHORE.length - 1 && QUARRY_SHORE[k + 1].s < at) k += 1;
    const p = QUARRY_SHORE[k];
    const d = p.woods + 0.5 + hash(i, 6) * 6;
    const pine = hash(i, 7) > 0.66;
    const h = pine ? 15 + 6 * hash(i, 8) : 9.5 + 6 * hash(i, 8);
    const x = p.x + p.nx * d;
    const z = p.z + p.nz * d;
    out.push({
      x,
      z,
      y: p.top + landRise(d) - 0.3,
      h,
      r: pine ? 2 + hash(i, 11) : 3 + 2.2 * hash(i, 11),
      kind: pine ? "pine" : "leafy",
      tone: hash(i, 10),
    });
  }
  return out;
}
