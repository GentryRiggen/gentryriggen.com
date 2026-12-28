import { seeded } from "./rng";
import {
  angularDistance,
  dirToUv,
  moveOnSphere,
  surfaceBasis,
  uvToDir,
  type Vec3,
} from "./sphere";

/* ------------------------------------------------------------------ */
/* The duck's shape                                                    */
/*                                                                     */
/* One signed distance field (negative inside) for the 3D model and    */
/* for the hole it leaves, so the crater is the duck's own outline.    */
/* +x is where it looks, +y its top, z its sides; it fits a circle of  */
/* radius 1 seen from the side.                                        */
/* ------------------------------------------------------------------ */

/** Smooth minimum: two shapes run into each other like moulded rubber. */
function blend(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function ellipsoid(
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number
): number {
  const k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  if (k1 < 1e-6) return -Math.min(rx, ry, rz);
  const k0 = Math.hypot(x / rx, y / ry, z / rz);
  return (k0 * (k0 - 1)) / k1;
}

/** The upturned tail: a cone from the back of the body to a blunt tip. */
function tail(x: number, y: number, z: number): number {
  const ax = -0.42;
  const ay = -0.2;
  const dx = -0.52;
  const dy = 0.4;
  const t = Math.min(
    1,
    Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))
  );
  const r = 0.34 * (1 - t) + 0.05 * t;
  return Math.hypot(x - ax - dx * t, y - ay - dy * t, z * 0.75) - r;
}

/** One folded wing, a raised pad on each side with its tip up and back. */
function wing(x: number, y: number, z: number): number {
  const c = 0.94;
  const s = 0.34;
  const px = x + 0.2;
  const py = y + 0.2;
  return ellipsoid(
    px * c - py * s,
    px * s + py * c,
    Math.abs(z) - 0.47,
    0.42,
    0.21,
    0.12
  );
}

/** Where the head's middle is, and its size. */
export const DUCK_HEAD = { x: 0.33, y: 0.42, r: 0.41 } as const;
export const DUCK_BODY = { x: -0.06, y: -0.3 } as const;
/** The eye, seen from the side. */
export const DUCK_EYE = { x: 0.47, y: 0.54, r: 0.075 } as const;
/** Half as wide as this: how far its middle is off the ground on its side. */
export const DUCK_HALF_WIDTH = 0.56;

/** The yellow part: body, tail, wings, neck and head. */
export function duckBody(x: number, y: number, z: number): number {
  let d = ellipsoid(x - DUCK_BODY.x, y - DUCK_BODY.y, z, 0.76, 0.44, 0.54);
  d = blend(d, tail(x, y, z), 0.16);
  d = blend(d, wing(x, y, z), 0.06);
  const head = Math.hypot(x - DUCK_HEAD.x, y - DUCK_HEAD.y, z) - DUCK_HEAD.r;
  return blend(d, head, 0.17);
}

/** The orange bill: a broad upper half with a lifted tip, a smaller lower. */
export function duckBill(x: number, y: number, z: number): number {
  const lift = Math.max(0, x - 0.74) * 0.35;
  const upper = ellipsoid(x - 0.74, y - 0.38 - lift, z, 0.32, 0.085, 0.25);
  const lower = ellipsoid(x - 0.7, y - 0.27, z, 0.23, 0.065, 0.19);
  return blend(upper, lower, 0.05);
}

/** The outline seen from the side (what the ground feels). */
export function duckOutline(x: number, y: number): number {
  // The bill presses in as one thick wedge: two thin prongs would not read.
  const bill = Math.min(
    duckBill(x, y, 0),
    ellipsoid(x - 0.74, y - 0.35, 0, 0.3, 0.13, 1)
  );
  return blend(duckBody(x, y, 0), bill - 0.015, 0.03);
}

/* ------------------------------------------------------------------ */
/* The hole                                                            */
/* ------------------------------------------------------------------ */

export const DUCK_STAMP_SIZE = 256;
/** The stamp pictures reach this many radii each way (room for ejecta). */
export const DUCK_STAMP_REACH = 1.5;
/** How dark (multiply) the floor of the hole is: about a crater's centre. */
export const DUCK_FLOOR_GREY = 138;

export interface DuckStampPixels {
  /** Scorched floor, pale broken rim and thrown dirt (RGBA). */
  damage: Uint8ClampedArray;
  /** Multiplies the height map: white leaves the ground alone. */
  dig: Uint8ClampedArray;
  /** The raised rim, as alpha. */
  rim: Uint8ClampedArray;
  /** Black where the city lights go out, as alpha. */
  dark: Uint8ClampedArray;
  /** A thin line of embers along the edge. */
  glow: Uint8ClampedArray;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function hash(x: number, y: number): number {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

/** Smooth noise 0..1. */
function grain(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(0, 1, x - ix);
  const fy = smooth(0, 1, y - iy);
  const a = hash(ix, iy) * (1 - fx) + hash(ix + 1, iy) * fx;
  const b = hash(ix, iy + 1) * (1 - fx) + hash(ix + 1, iy + 1) * fx;
  return a * (1 - fy) + b * fy;
}

/** The hole's pictures, one RGBA byte array per layer. */
export function duckStampPixels(size = DUCK_STAMP_SIZE): DuckStampPixels {
  const n = size * size * 4;
  const out: DuckStampPixels = {
    damage: new Uint8ClampedArray(n),
    dig: new Uint8ClampedArray(n),
    rim: new Uint8ClampedArray(n),
    dark: new Uint8ClampedArray(n),
    glow: new Uint8ClampedArray(n),
  };
  const put = (
    a: Uint8ClampedArray,
    i: number,
    r: number,
    g: number,
    b: number,
    alpha: number
  ) => {
    a[i] = r;
    a[i + 1] = g;
    a[i + 2] = b;
    a[i + 3] = alpha * 255;
  };
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const i = (row * size + col) * 4;
      const x = ((col + 0.5) / size - 0.5) * 2 * DUCK_STAMP_REACH;
      const y = (0.5 - (row + 0.5) / size) * 2 * DUCK_STAMP_REACH;
      const g = grain(x * 9 + 40, y * 9 + 40);
      const fine = grain(x * 26 + 9, y * 26 + 9);
      // The edge is broken rock, but only just: the outline has to read.
      const d = duckOutline(x, y) + (g - 0.5) * 0.03;
      const eye =
        1 -
        smooth(
          DUCK_EYE.r * 0.75,
          DUCK_EYE.r * 1.15,
          Math.hypot(x - DUCK_EYE.x, y - DUCK_EYE.y)
        );
      // The wing pressed in as a soft fold along its lower edge.
      const wingLine =
        d < -0.08
          ? (1 - smooth(0.01, 0.07, Math.abs(wing(x, y, 0.47)))) *
            smooth(-0.1, -0.24, y - (x + 0.2) * 0.36)
          : 0;

      const inside = 1 - smooth(-0.03, 0.015, d);
      const deep = smooth(0.02, 0.2, -d);
      const lip = Math.exp(-(((d - 0.025) / 0.035) ** 2));
      const thrown =
        clamp01(1 - d / 0.42) ** 2 * (0.25 + 0.75 * smooth(0.35, 0.7, g));
      const raised = Math.max(eye, wingLine * 0.4) * inside;
      const k = 0.8 + 0.4 * fine;
      // Steep dark walls, then a floor of broken rock.
      const rock = 0.55 + 0.5 * g + 0.45 * fine;
      const floor = [
        (40 + 44 * deep) * rock,
        (25 + 30 * deep) * rock,
        (17 + 21 * deep) * rock,
      ];
      const pale = [186 * k, 146 * k, 104 * k];
      const show = Math.max(lip * 0.95, raised * 0.9);
      const dirt = [78 * k, 55 * k, 39 * k];
      const base = inside > 0.5 ? floor : dirt;
      put(
        out.damage,
        i,
        base[0] + (pale[0] - base[0]) * show,
        base[1] + (pale[1] - base[1]) * show,
        base[2] + (pale[2] - base[2]) * show,
        d > 0.42 ? 0 : Math.max(inside * 0.97, lip * 0.9, thrown * 0.7)
      );

      const wall = smooth(-0.005, 0.1, -d) * (1 - eye * 0.85 - wingLine * 0.2);
      const dig = 255 - (255 - DUCK_FLOOR_GREY) * clamp01(wall);
      put(out.dig, i, dig, dig, dig, 1);
      put(
        out.rim,
        i,
        150,
        150,
        150,
        Math.exp(-(((d - 0.05) / 0.05) ** 2)) * 0.95
      );
      put(out.dark, i, 0, 0, 0, Math.max(inside, lip, thrown * 0.6));
      const ember = Math.exp(-(((d + 0.02) / 0.03) ** 2)) * (0.1 + 0.55 * fine);
      put(out.glow, i, 255 * ember, 96 * ember, 18 * ember, 1);
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* The bounces                                                         */
/* ------------------------------------------------------------------ */

export interface DuckLanding {
  u: number;
  v: number;
  /** Radians the beak points above level. */
  tilt: number;
  /** It lies looking west instead of east. */
  isFlipped: boolean;
}

/** The nearest two landings may be, so each duck hole stays its own shape. */
export const DUCK_MIN_GAP = 0.62;

/**
 * Where the duck lands: the tap, then two or three more spots, picked to stay
 * on the side facing `view` (a unit vector to the camera), off the poles and
 * off each other. It looks the way it is about to bounce.
 */
export function duckPath(
  u: number,
  v: number,
  view: Vec3,
  seed: number
): DuckLanding[] {
  const rnd = seeded(seed);
  const spots: Vec3[] = [uvToDir(u, v)];
  const count = rnd() < 0.5 ? 3 : 4;
  while (spots.length < count) {
    const from = spots[spots.length - 1];
    const { east, north } = surfaceBasis(from);
    let best: Vec3 | null = null;
    let bestCost = Infinity;
    for (let i = 0; i < 40 && bestCost > 0; i++) {
      const a = rnd() * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const heading = {
        x: east.x * c + north.x * s,
        y: east.y * c + north.y * s,
        z: east.z * c + north.z * s,
      };
      const { p } = moveOnSphere(from, heading, 0.65 + rnd() * 0.4);
      const facing = p.x * view.x + p.y * view.y + p.z * view.z;
      let cost = Math.max(0, 0.6 - facing) + Math.max(0, Math.abs(p.y) - 0.6);
      for (const q of spots) {
        cost += Math.max(0, DUCK_MIN_GAP - angularDistance(p, q));
      }
      if (cost < bestCost) {
        bestCost = cost;
        best = p;
      }
    }
    if (!best) break;
    spots.push(best);
  }
  return spots.map((p, i) => {
    const next = spots[i + 1];
    const { east } = surfaceBasis(p);
    const isFlipped = next
      ? next.x * east.x + next.y * east.y + next.z * east.z < 0
      : rnd() < 0.5;
    const at = i === 0 ? { u, v } : dirToUv(p);
    return { ...at, tilt: (rnd() - 0.5) * 0.6, isFlipped };
  });
}
