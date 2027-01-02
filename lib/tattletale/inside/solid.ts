import { placeOf } from "./places";
import type { Box, KindId, Pose, Room } from "./types";

/** What is in the way of what: boxes, turned boxes, and lines through them. */

type Slice = readonly number[];
/** For a thing from some other place. */
const PLAIN: readonly Slice[] = [[0, 0.4, -0.15, 0.15, -0.15, 0.15]];

export const bodyOf = (room: Room, kind: KindId): readonly Slice[] =>
  placeOf(room.id).kinds[kind]?.bodies ?? PLAIN;

export const tallOf = (room: Room, kind: KindId): number => {
  const b = bodyOf(room, kind);
  return b[b.length - 1][1];
};

/** As far as any of it goes, from its middle, in x and in z (not turned). */
export function reachOf(room: Room, kind: KindId): { hx: number; hz: number } {
  let [hx, hz] = [0, 0];
  for (const [, , x0, x1, z0, z1] of bodyOf(room, kind)) {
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
export function partsOf(room: Room, kind: KindId, at: Pose): Turned[] {
  const cos = Math.cos(at.turn);
  const sin = Math.sin(at.turn);
  return bodyOf(room, kind).map(([y0, y1, x0, x1, z0, z1]) => {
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

/** The boxes of everything but that. */
export const othersOf = (
  room: Room,
  things: readonly { key: number; kind: KindId; pose: Pose }[],
  key: number
): Turned[] =>
  things.flatMap((t) => (t.key === key ? [] : partsOf(room, t.kind, t.pose)));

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

/** How far off the furniture or the wall is, straight ahead of those eyes. */
export function aheadOf(
  room: Room,
  eye: { x: number; y: number; z: number; turn: number; tilt: number },
  most: number
): number {
  const r: Ray = {
    x: eye.x,
    y: eye.y,
    z: eye.z,
    dx: Math.sin(eye.turn) * Math.cos(eye.tilt),
    dy: Math.sin(eye.tilt),
    dz: Math.cos(eye.turn) * Math.cos(eye.tilt),
  };
  const { bounds: b } = room;
  let t = Math.min(
    most,
    r.dy < 0 ? -r.y / r.dy : most,
    Math.abs(r.dx) < 1e-6 ? most : ((r.dx > 0 ? b.x1 : b.x0) - r.x) / r.dx,
    Math.abs(r.dz) < 1e-6 ? most : ((r.dz > 0 ? b.z1 : b.z0) - r.z) / r.dz
  );
  for (const s of room.solids) {
    const h = into(r, s);
    if (h && h.t < t) t = h.t;
  }
  return Math.max(0.4, t);
}

/** What a finger is on: the first thing in its way, or the floor. */
export function hitAt(
  room: Room,
  r: Ray,
  gone: ReadonlySet<string>
): { x: number; z: number } | null {
  let t = r.dy < -0.01 ? -r.y / r.dy : Infinity;
  for (const s of room.solids) {
    if (gone.has(s.id)) continue;
    const h = into(r, s);
    if (h && h.t < t) t = h.t;
  }
  const at = { x: r.x + r.dx * t, z: r.z + r.dz * t };
  const { bounds: b } = room;
  const isIn =
    at.x > b.x0 - RIM &&
    at.x < b.x1 + RIM &&
    at.z > b.z0 - RIM &&
    at.z < b.z1 + RIM;
  return Number.isFinite(t) && isIn ? at : null;
}
/** A finger is wide: so far past the walls is still that room. */
const RIM = 0.4;

/**
 * Does that line, from its start to just short of its end, go into a box? As
 * `into`, but asked many thousand times a second, so it makes nothing.
 */
function isCut(
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  dz: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number
): boolean {
  let near = -Infinity;
  let far = Infinity;
  if (Math.abs(dx) < 1e-9) {
    if (x < x0 || x > x1) return false;
  } else {
    const a = (x0 - x) / dx;
    const b = (x1 - x) / dx;
    near = Math.min(a, b);
    far = Math.max(a, b);
  }
  if (Math.abs(dz) < 1e-9) {
    if (z < z0 || z > z1) return false;
  } else {
    const a = (z0 - z) / dz;
    const b = (z1 - z) / dz;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  if (near > far || near >= 0.998) return false;
  if (Math.abs(dy) < 1e-9) {
    if (y < y0 || y > y1) return false;
  } else {
    const a = (y0 - y) / dy;
    const b = (y1 - y) / dy;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  if (near > far || near >= 0.998) return false;
  return near > 0;
}

/** Is there nothing between those two points? */
export function isClear(
  room: Room,
  from: { x: number; y: number; z: number },
  to: { x: number; y: number; z: number },
  others: readonly Turned[] = []
): boolean {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;
  // Most of a room is nowhere near that line: a quick look first.
  const xa = Math.min(from.x, to.x);
  const xb = Math.max(from.x, to.x);
  const ya = Math.min(from.y, to.y);
  const yb = Math.max(from.y, to.y);
  const za = Math.min(from.z, to.z);
  const zb = Math.max(from.z, to.z);
  for (const s of room.solids)
    if (
      s.x0 <= xb &&
      s.x1 >= xa &&
      s.z0 <= zb &&
      s.z1 >= za &&
      s.y0 <= yb &&
      s.y1 >= ya &&
      isCut(
        from.x,
        from.y,
        from.z,
        dx,
        dy,
        dz,
        s.x0,
        s.x1,
        s.y0,
        s.y1,
        s.z0,
        s.z1
      )
    )
      return false;
  for (const b of others) {
    const half = b.hx + b.hz;
    if (
      b.x - half > xb ||
      b.x + half < xa ||
      b.z - half > zb ||
      b.z + half < za ||
      b.y0 > yb ||
      b.y1 < ya
    )
      continue;
    // In its own directions, as it is turned.
    const ox = from.x - b.x;
    const oz = from.z - b.z;
    if (
      isCut(
        ox * b.cos - oz * b.sin,
        from.y,
        ox * b.sin + oz * b.cos,
        dx * b.cos - dz * b.sin,
        dy,
        dx * b.sin + dz * b.cos,
        -b.hx,
        b.hx,
        b.y0,
        b.y1,
        -b.hz,
        b.hz
      )
    )
      return false;
  }
  return true;
}
