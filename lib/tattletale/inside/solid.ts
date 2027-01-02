import type { KindId } from "../types";
import bodies from "./bodies.json";
import type { Box, Pose, Room } from "./types";

/** What is in the way of what: boxes, turned boxes, and lines through them. */

type Slice = readonly number[];
const BODIES = bodies as unknown as Record<string, readonly Slice[]>;
/** For a thing from some other house. */
const PLAIN: readonly Slice[] = [[0, 0.4, -0.15, 0.15, -0.15, 0.15]];

export const bodyOf = (kind: KindId): readonly Slice[] => BODIES[kind] ?? PLAIN;

export const tallOf = (kind: KindId): number => {
  const b = bodyOf(kind);
  return b[b.length - 1][1];
};

/** As far as any of it goes, from its middle, in x and in z (not turned). */
export function reachOf(kind: KindId): { hx: number; hz: number } {
  let [hx, hz] = [0, 0];
  for (const [, , x0, x1, z0, z1] of bodyOf(kind)) {
    hx = Math.max(hx, -x0, x1);
    hz = Math.max(hz, -z0, z1);
  }
  return { hx, hz };
}

/** A box stood up, and turned. */
export interface Turned {
  x: number;
  z: number;
  hx: number;
  hz: number;
  cos: number;
  sin: number;
  y0: number;
  y1: number;
}

/** The boxes that it takes up, standing there. */
export function partsOf(kind: KindId, at: Pose): Turned[] {
  const cos = Math.cos(at.turn);
  const sin = Math.sin(at.turn);
  return bodyOf(kind).map(([y0, y1, x0, x1, z0, z1]) => {
    const mx = (x0 + x1) / 2;
    const mz = (z0 + z1) / 2;
    return {
      x: at.x + mx * cos + mz * sin,
      z: at.z - mx * sin + mz * cos,
      hx: (x1 - x0) / 2,
      hz: (z1 - z0) / 2,
      cos,
      sin,
      y0: at.y + y0,
      y1: at.y + y1,
    };
  });
}

export const asTurned = (b: Omit<Box, "id">): Turned => ({
  x: (b.x0 + b.x1) / 2,
  z: (b.z0 + b.z1) / 2,
  hx: (b.x1 - b.x0) / 2,
  hz: (b.z1 - b.z0) / 2,
  cos: 1,
  sin: 0,
  y0: b.y0,
  y1: b.y1,
});

/** Touching is not being in the way. */
const SKIN = 0.0005;
/** Standing on something is not being in it. */
const SOLE = 0.004;

export const isLevel = (a: Turned, b: Turned): boolean =>
  a.y0 + SOLE < b.y1 && b.y0 + SOLE < a.y1;

/**
 * The shortest way out of b for a, or null if it isn't in it. Both may be
 * turned: a gap along any of their four sides will do.
 */
export function wayOut(a: Turned, b: Turned): { x: number; z: number } | null {
  if (!isLevel(a, b)) return null;
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  const reach = a.hx + a.hz + b.hx + b.hz;
  if (dx * dx + dz * dz > reach * reach) return null;
  let best = Infinity;
  let out: { x: number; z: number } | null = null;
  for (const [ax, az] of [
    [a.cos, -a.sin],
    [a.sin, a.cos],
    [b.cos, -b.sin],
    [b.sin, b.cos],
  ]) {
    const half = (t: Turned) =>
      t.hx * Math.abs(ax * t.cos - az * t.sin) +
      t.hz * Math.abs(ax * t.sin + az * t.cos);
    const d = dx * ax + dz * az;
    const deep = half(a) + half(b) - Math.abs(d);
    if (deep <= SKIN) return null;
    if (deep < best) {
      best = deep;
      const s = d < 0 ? -1 : 1;
      out = { x: ax * s * deep, z: az * s * deep };
    }
  }
  return out;
}

export interface Ray {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
}

export interface Hit {
  t: number;
  /** Which way the side that was hit faces. */
  nx: number;
  ny: number;
  nz: number;
}

/** Where a line goes into a box; null if it starts in it, or misses. */
export function into(r: Ray, b: Omit<Box, "id">): Hit | null {
  let near = -Infinity;
  let far = Infinity;
  let axis = 0;
  const from = [r.x, r.y, r.z];
  const way = [r.dx, r.dy, r.dz];
  const lo = [b.x0, b.y0, b.z0];
  const hi = [b.x1, b.y1, b.z1];
  for (let i = 0; i < 3; i += 1) {
    if (Math.abs(way[i]) < 1e-9) {
      if (from[i] < lo[i] || from[i] > hi[i]) return null;
      continue;
    }
    const a = (lo[i] - from[i]) / way[i];
    const c = (hi[i] - from[i]) / way[i];
    const t0 = Math.min(a, c);
    if (t0 > near) {
      near = t0;
      axis = i;
    }
    far = Math.min(far, Math.max(a, c));
  }
  if (near > far || near <= 0) return null;
  const s = way[axis] > 0 ? -1 : 1;
  return {
    t: near,
    nx: axis === 0 ? s : 0,
    ny: axis === 1 ? s : 0,
    nz: axis === 2 ? s : 0,
  };
}

/** The same for a turned one. */
function throughTurned(r: Ray, b: Turned): number | null {
  const ox = r.x - b.x;
  const oz = r.z - b.z;
  const hit = into(
    {
      x: ox * b.cos - oz * b.sin,
      y: r.y,
      z: ox * b.sin + oz * b.cos,
      dx: r.dx * b.cos - r.dz * b.sin,
      dy: r.dy,
      dz: r.dx * b.sin + r.dz * b.cos,
    },
    { x0: -b.hx, x1: b.hx, y0: b.y0, y1: b.y1, z0: -b.hz, z1: b.hz }
  );
  return hit ? hit.t : null;
}

/** Is there nothing between those two points? */
export function isClear(
  room: Room,
  from: { x: number; y: number; z: number },
  to: { x: number; y: number; z: number },
  others: readonly Turned[] = []
): boolean {
  const r = {
    x: from.x,
    y: from.y,
    z: from.z,
    dx: to.x - from.x,
    dy: to.y - from.y,
    dz: to.z - from.z,
  };
  for (const s of room.solids) {
    const h = into(r, s);
    if (h && h.t < 0.998) return false;
  }
  for (const o of others) {
    const t = throughTurned(r, o);
    if (t !== null && t < 0.998) return false;
  }
  return true;
}
