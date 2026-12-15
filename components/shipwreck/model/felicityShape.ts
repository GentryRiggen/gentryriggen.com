import {
  FELICITY_TOP_Z,
  STEM_X,
  STERN_X,
} from "@/lib/shipwreck/ships/felicity";
import type { HullSurface } from "./hullSurface";
import type { V3 } from "./titanicRecipe";

/**
 * The Felicity Ace's upper works as one lofted shell, from the top of her
 * hull (deck 5) to her top deck: her sharp bow flares out into the big
 * round nose of her photographs, her stern fills out to a flat transom,
 * and her nose's top slopes back to the deck. Pure: the model paints it,
 * and the scene lays the scorch over the same surface.
 *
 * A point on her side is `p` (0 at the transom, 1 at the stem) and a
 * height `z` over the keel. Ship frame: x forward, y to port.
 */

/** The top of her blue paint (by eye from her photographs). */
export const BLUE_TOP_Z = 21.5;
/** The dark mooring openings' top, round her bow over the blue. */
export const MOORING_TOP_Z = 24.6;
/** Where her nose's top starts to slope back. */
export const KNUCKLE_Z = 30.2;

/** Her parallel side ends here; forward of it her nose rounds in. */
const NOSE_X = 64;
/** How far her nose's top slopes back (m). */
const SLOPE_M = 7;
/** The part of `p` her straight side takes. */
const STRAIGHT_P = 0.72;
/** Her nose's roundness in plan (2: an ellipse; more: squarer). */
const NOSE_EXP = 2.3;

/** `p` of each row of plates, closer together round her nose. */
export const SHELL_P: readonly number[] = [
  ...Array.from({ length: 22 }, (_, i) => (i / 22) * STRAIGHT_P),
  ...Array.from(
    { length: 19 },
    (_, i) => STRAIGHT_P + (i / 18) * (1 - STRAIGHT_P)
  ),
];

const smooth = (u: number) => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};

export interface FelicityShell {
  /** A point on her port side (y ≥ 0; starboard is its mirror). */
  point(p: number, z: number): V3;
  /** Her half-breadth at x and z over her hull (0 past her stem). */
  halfBreadth(x: number, z: number): number;
  /** The unit normal out of her port side. */
  normal(p: number, z: number): V3;
}

export function felicityShell(hull: HullSurface, beam: number): FelicityShell {
  const B = beam / 2;
  const x0 = Math.max(hull.xMin, STERN_X);
  const footTip = hull.xMax;

  /** Her outline at the blue's top and above: straight, then the nose. */
  const upper = (p: number): [number, number, number, number] => {
    if (p <= STRAIGHT_P)
      return [x0 + (p / STRAIGHT_P) * (NOSE_X - x0), B, 0, 1];
    const a = (((p - STRAIGHT_P) / (1 - STRAIGHT_P)) * Math.PI) / 2;
    const s = Math.sin(a) ** (2 / NOSE_EXP);
    const c = Math.max(0, Math.cos(a)) ** (2 / NOSE_EXP);
    const A = STEM_X - NOSE_X;
    // Out of the superellipse, for the slope of her nose's top.
    const nx = s ** (NOSE_EXP - 1) / A;
    const ny = c ** (NOSE_EXP - 1) / B;
    const n = Math.hypot(nx, ny) || 1;
    return [NOSE_X + A * s, B * c, nx / n, ny / n];
  };

  const point = (p: number, z: number): V3 => {
    const [ux, uy, nx, ny] = upper(p);
    // Her hull's own edge under it, the stem end pulled to her stem.
    const fx =
      p <= STRAIGHT_P
        ? ux
        : NOSE_X +
          ((ux - NOSE_X) / (STEM_X - NOSE_X)) * (footTip - 0.02 - NOSE_X);
    const foot = hull.zTop(fx);
    const fy = p >= 1 ? 0 : hull.topHalfBreadth(Math.max(fx, x0 + 4));
    const w = smooth((z - foot) / (BLUE_TOP_Z - foot));
    let x = fx + (ux - fx) * w;
    let y = fy + (uy - fy) * w;
    if (z > KNUCKLE_Z && p > STRAIGHT_P) {
      const back =
        ((z - KNUCKLE_Z) / (FELICITY_TOP_Z - KNUCKLE_Z)) *
        SLOPE_M *
        smooth(nx * 1.6);
      x -= nx * back;
      y = Math.max(0, y - ny * back);
    }
    return [x, y, z];
  };

  const halfBreadth = (x: number, z: number): number => {
    let lo = 0;
    let hi = 1;
    if (x >= point(1, z)[0]) return 0;
    for (let i = 0; i < 28; i += 1) {
      const mid = (lo + hi) / 2;
      if (point(mid, z)[0] < x) lo = mid;
      else hi = mid;
    }
    return point((lo + hi) / 2, z)[1];
  };

  const normal = (p: number, z: number): V3 => {
    const e = 0.004;
    const a = point(Math.max(0, p - e), z);
    const b = point(Math.min(1, p + e), z);
    const lo = point(p, z - 0.2);
    const hi = point(p, z + 0.2);
    const t = [b[0] - a[0], b[1] - a[1], 0];
    const u = [hi[0] - lo[0], hi[1] - lo[1], 0.4];
    // up × forward: out to port.
    const n: V3 = [
      u[1] * t[2] - u[2] * t[1],
      u[2] * t[0] - u[0] * t[2],
      u[0] * t[1] - u[1] * t[0],
    ];
    const len = Math.hypot(...n) || 1;
    return [n[0] / len, n[1] / len, n[2] / len];
  };

  return { point, halfBreadth, normal };
}
