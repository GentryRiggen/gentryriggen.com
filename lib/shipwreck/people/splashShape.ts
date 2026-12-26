import { hullHalfBreadth, type HullModel } from "../sim/geometry";

/**
 * A ship's solid parts and the places people can come off her, for the
 * people in the water (`splash.ts`). Ship frame, metres. The scene builds
 * it from the drawn ship's recipe
 * (`components/shipwreck/scene/splash/shipShape.ts`).
 */

export interface SolidBox {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

/** A place at a rail: the deck's edge, and the way out over it. */
export interface SplashSpot {
  x: number;
  y: number;
  z: number;
  /** Unit, along the deck, outboard. */
  nx: number;
  ny: number;
  /** Which rail, and where along it (neighbours differ by one). */
  run: number;
  k: number;
  /** Clear deck inboard of it (m). */
  room: number;
}

export interface SplashShape {
  hull: HullModel;
  boxes: SolidBox[];
  spots: SplashSpot[];
  /** Her furthest solid part off the centre line, her top and her ends. */
  reach: number;
  top: number;
  x0: number;
  x1: number;
}

/** Whether a ship-frame point is within `margin` of anything solid of hers. */
export function isInShip(
  s: SplashShape,
  x: number,
  y: number,
  z: number,
  margin: number,
  /** Only this part of her, after a break. */
  from = -Infinity,
  to = Infinity
): boolean {
  if (
    x < Math.max(s.x0, from) - margin ||
    x > Math.min(s.x1, to) + margin ||
    Math.abs(y) > s.reach + margin ||
    z > s.top + margin ||
    z < -margin
  )
    return false;
  const { hull } = s;
  if (x > hull.xMin - margin && x < hull.xMax + margin) {
    const hx = Math.max(hull.xMin + 0.01, Math.min(hull.xMax - 0.01, x));
    // A little up and down too, so her bottom and her deck count.
    for (const dz of margin > 0.3 ? [0, margin, -margin] : [0]) {
      const w = hullHalfBreadth(hull, hx, z + dz);
      if (w > 0 && Math.abs(y) < w + (dz === 0 ? margin : 0)) return true;
    }
  }
  for (const b of s.boxes)
    if (
      x > b.x0 - margin &&
      x < b.x1 + margin &&
      y > b.y0 - margin &&
      y < b.y1 + margin &&
      z > b.z0 - margin &&
      z < b.z1 + margin
    )
      return true;
  return false;
}
