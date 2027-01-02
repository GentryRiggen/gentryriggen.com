import {
  asTurned,
  into,
  isLevel,
  partsOf,
  reachOf,
  tallOf,
  wayOut,
  type Hit,
  type Ray,
  type Turned,
} from "./solid";
import type { Box, KindId, Pose, Room, Surface } from "./types";

/**
 * Fitting yourself in. You slide along whatever is under your finger: up
 * against it, never in it, and always standing on something.
 */

const TAU = Math.PI * 2;
/** An angle as -half a turn to half a turn. */
export const wrap = (a: number): number =>
  a - TAU * Math.floor((a + Math.PI) / TAU);

/** Are those two in one room of it? Most places are one room. */
export const sameRoom = (
  room: Room,
  a: { x: number },
  b: { x: number }
): boolean => !room.isSplit || a.x > 0 === b.x > 0;

export const surfaceOf = (room: Room, id: string): Surface =>
  room.shelves.find((s) => s.id === id) ?? room.shelves[0];

/** How much of its foot has to have something under it. */
const FOOT = 0.72;
/** Goes round this often to find its way out of everything. */
const TRIES = 14;
const NEAR = 0.003;

const clamp = (v: number, a: number, b: number) =>
  a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v));

/** What it stands on, at the foot: half as wide each way, as it is turned. */
function footOf(
  room: Room,
  kind: KindId,
  turn: number
): { x: number; z: number } {
  const [low] = partsOf(room, kind, { x: 0, y: 0, z: 0, turn, on: "" });
  // Some have a foot no bigger than a pin.
  const { hx, hz } = reachOf(room, kind);
  const a = Math.max(low.hx, hx * 0.4);
  const b = Math.max(low.hz, hz * 0.4);
  return {
    x: (a * Math.abs(low.cos) + b * Math.abs(low.sin)) * FOOT,
    z: (a * Math.abs(low.sin) + b * Math.abs(low.cos)) * FOOT,
  };
}

/** The walls all round, as boxes to come up against. */
function shellOf({ bounds: b }: Room): Box[] {
  const wide = {
    x0: b.x0 - 1,
    x1: b.x1 + 1,
    y0: b.y0 - 1,
    y1: b.y1 + 1,
    z0: b.z0 - 1,
    z1: b.z1 + 1,
  };
  return [
    { ...wide, id: "west", x1: b.x0 },
    { ...wide, id: "east", x0: b.x1 },
    { ...wide, id: "far", z1: b.z0 },
    { ...wide, id: "near", z0: b.z1 },
    { ...wide, id: "ceiling", y0: b.y1 },
  ];
}

const shells = new WeakMap<Room, Turned[]>();
/** Everything in the room that doesn't move. */
function fixedOf(room: Room): Turned[] {
  let f = shells.get(room);
  if (!f) {
    f = [...room.solids, ...shellOf(room)].map(asTurned);
    shells.set(room, f);
  }
  return f;
}

/** Everything in its way that it could be in, from up there to up there. */
function blocksOf(
  room: Room,
  others: readonly Turned[],
  y0: number,
  y1: number
): Turned[] {
  const band = { y0, y1 } as Turned;
  return [...fixedOf(room), ...others].filter((b) => isLevel(band, b));
}

export const isFree = (
  room: Room,
  others: readonly Turned[],
  kind: KindId,
  at: Pose
): boolean => {
  const parts = partsOf(room, kind, at);
  const blocks = blocksOf(room, others, at.y, at.y + tallOf(room, kind));
  return parts.every((p) =>
    blocks.every((b) => {
      const w = wayOut(p, b);
      return !w || Math.hypot(w.x, w.z) < NEAR;
    })
  );
};

/**
 * As near to there as it will go: on its surface, and out of whatever it
 * would be in. Null if there is no room for it anywhere near.
 */
export function settle(
  room: Room,
  others: readonly Turned[],
  kind: KindId,
  want: Pose
): Pose | null {
  const s = surfaceOf(room, want.on);
  const foot = footOf(room, kind, want.turn);
  const at: Pose = { ...want, y: s.y, on: s.id, turn: wrap(want.turn) };
  const keep = () => {
    at.x = clamp(at.x, s.x0 + foot.x, s.x1 - foot.x);
    at.z = clamp(at.z, s.z0 + foot.z, s.z1 - foot.z);
  };
  const blocks = blocksOf(room, others, at.y, at.y + tallOf(room, kind));
  keep();
  for (let i = 0; i < TRIES; i += 1) {
    let deepest: { x: number; z: number } | null = null;
    let deep = NEAR / 3;
    for (const p of partsOf(room, kind, at))
      for (const b of blocks) {
        const w = wayOut(p, b);
        if (!w) continue;
        const d = Math.hypot(w.x, w.z);
        if (d > deep) {
          deep = d;
          deepest = w;
        }
      }
    if (!deepest) return at;
    at.x += deepest.x * 1.001;
    at.z += deepest.z * 1.001;
    keep();
  }
  return isFree(room, others, kind, at) ? at : null;
}

/** Halfway houses: as far from a to b as there is room for. */
export function slide(
  room: Room,
  others: readonly Turned[],
  kind: KindId,
  from: Pose,
  want: Pose
): Pose {
  const all = settle(room, others, kind, want);
  if (all) return all;
  const only = settle(room, others, kind, { ...want, turn: from.turn });
  if (only) return only;
  if (from.on !== want.on) return from;
  let best = from;
  let [a, b] = [0, 1];
  for (let i = 0; i < 6; i += 1) {
    const k = (a + b) / 2;
    const part = settle(room, others, kind, {
      ...want,
      x: from.x + (want.x - from.x) * k,
      z: from.z + (want.z - from.z) * k,
      turn: from.turn,
    });
    if (part) {
      best = part;
      a = k;
    } else b = k;
  }
  return best;
}

/** Is there height for it there? */
const fits = (room: Room, kind: KindId, s: Surface, x: number, z: number) => {
  const top = s.y + tallOf(room, kind);
  return room.solids.every(
    (b) =>
      b.y0 < s.y + 0.02 ||
      b.y0 >= top ||
      x < b.x0 ||
      x > b.x1 ||
      z < b.z0 ||
      z > b.z1
  );
};

/** Just under the edge of a shelf is as good as on it. */
const LIP = 0.07;
/** And a little off the end of one is still on it. */
const STICK = 0.1;

/** No thicker than that is a board. */
const THIN = 0.08;

const isOver = (s: Surface, x: number, z: number, by = 0) =>
  x > s.x0 - by && x < s.x1 + by && z > s.z0 - by && z < s.z1 + by;

/** The highest surface at or under there that it fits on. */
function under(
  room: Room,
  kind: KindId,
  x: number,
  y: number,
  z: number
): Surface {
  let best = room.shelves[0];
  for (const s of room.shelves)
    if (
      s.y > best.y &&
      s.y <= y + LIP &&
      isOver(s, x, z) &&
      fits(room, kind, s, x, z)
    )
      best = s;
  return best;
}

/** The inside of the outer walls, for a line from wherever you look. */
function wallHit(r: Ray, { bounds: b }: Room): Hit | null {
  let best: Hit | null = null;
  const sides: [number, number, Pick<Hit, "nx" | "ny" | "nz">][] = [
    [(b.y0 - r.y) / r.dy, r.dy, { nx: 0, ny: 1, nz: 0 }],
    [(b.x0 - r.x) / r.dx, r.dx, { nx: 1, ny: 0, nz: 0 }],
    [(b.z0 - r.z) / r.dz, r.dz, { nx: 0, ny: 0, nz: 1 }],
  ];
  const back: [number, number, Pick<Hit, "nx" | "ny" | "nz">][] = [
    [(b.x1 - r.x) / r.dx, -r.dx, { nx: -1, ny: 0, nz: 0 }],
    [(b.z1 - r.z) / r.dz, -r.dz, { nx: 0, ny: 0, nz: -1 }],
  ];
  for (const [t, toward, n] of [...sides, ...back]) {
    if (toward >= 0 || t <= 0 || !Number.isFinite(t)) continue;
    const x = r.x + r.dx * t;
    const y = r.y + r.dy * t;
    const z = r.z + r.dz * t;
    const isIn =
      x > b.x0 - 1e-6 &&
      x < b.x1 + 1e-6 &&
      z > b.z0 - 1e-6 &&
      z < b.z1 + 1e-6 &&
      y > b.y0 - 1e-6 &&
      y < b.y1 + 1e-6;
    if (isIn && (!best || t < best.t)) best = { t, ...n };
  }
  return best;
}

/**
 * Where a line from your eye says it should stand. Up against the front of
 * something is at its foot; near the top edge is on top. `gone` are the walls
 * that were taken away to see in.
 */
export function aim(
  room: Room,
  kind: KindId,
  from: Pose,
  r: Ray,
  gone: ReadonlySet<string> = new Set()
): Pose | null {
  let hit = wallHit(r, room);
  let of: Box | null = null;
  for (const b of room.solids) {
    if (gone.has(b.id)) continue;
    const h = into(r, b);
    // From underneath is no side to put anything on: look past it.
    if (!h || h.ny < 0 || (hit && h.t >= hit.t)) continue;
    hit = h;
    of = b;
  }
  const now = surfaceOf(room, from.on);
  // Hold on to the shelf a little, so that its edge is easy to find.
  if (now.y > 0 && r.dy < 0) {
    const t = (now.y - r.y) / r.dy;
    const x = r.x + r.dx * t;
    const z = r.z + r.dz * t;
    const isOn = hit && of && hit.ny > 0 && hit.t < t - 0.01;
    if (t > 0 && !isOn && isOver(now, x, z, STICK))
      return { ...from, x, z, on: now.id, y: now.y };
  }
  if (!hit) return null;
  const x = r.x + r.dx * hit.t;
  const y = r.y + r.dy * hit.t;
  const z = r.z + r.dz * hit.t;
  const on = (s: Surface, px: number, pz: number): Pose => ({
    ...from,
    x: px,
    z: pz,
    y: s.y,
    on: s.id,
  });
  // A little way in from the side that was hit: what is on top there?
  if (of) {
    const top = under(room, kind, x - hit.nx * 0.05, y, z - hit.nz * 0.05);
    if (top.y > y - LIP * 0.6) return on(top, x, z);
    // On top of something that nothing stands on, like the back of a sofa: as
    // good as nowhere.
    if (hit.ny > 0) return null;
    // The edge of a board with no room over it: under it, then.
    if (of.y1 - of.y0 < THIN && top.y > 0) return on(top, x, z);
  }
  const { hx, hz } = reachOf(room, kind);
  const off = Math.min(hx, hz);
  const [px, pz] = [x + hit.nx * off, z + hit.nz * off];
  return on(under(room, kind, px, y, pz), px, pz);
}

/** From so near it is pulled in, and that near it is there. */
const PULL = 0.11;
const HELD = 0.045;
const PULL_TURN = 0.2;
const HELD_TURN = 0.06;

/** Nothing, and then catching up: no jump anywhere. */
const ease = (gap: number, held: number, pull: number): number => {
  const g = Math.abs(gap);
  if (g >= pull) return gap;
  if (g <= held) return 0;
  return (Math.sign(gap) * (g - held) * pull) / (pull - held);
};

/** A turn near to square with the room is square with it. */
export const square = (turn: number): number => {
  const quarter = Math.round(turn / (Math.PI / 2)) * (Math.PI / 2);
  return wrap(quarter + ease(wrap(turn - quarter), HELD_TURN, PULL_TURN));
};

/**
 * Close to a wall, or the side of something, it goes up against it; and lets
 * go again as gently. While a finger drags it, never for a nudge.
 */
export function magnet(room: Room, kind: KindId, want: Pose): Pose {
  const at = { ...want };
  const parts = partsOf(room, kind, at);
  const blocks = blocksOf(room, [], at.y, at.y + tallOf(room, kind));
  let gx = PULL;
  let gz = PULL;
  let [mx, mz] = [0, 0];
  for (const p of parts) {
    const ex = p.hx * Math.abs(p.cos) + p.hz * Math.abs(p.sin);
    const ez = p.hx * Math.abs(p.sin) + p.hz * Math.abs(p.cos);
    for (const b of blocks) {
      if (!isLevel(p, b)) continue;
      const dx = p.x - b.x;
      const dz = p.z - b.z;
      const ax = Math.abs(dx) - ex - b.hx;
      const az = Math.abs(dz) - ez - b.hz;
      if (az < 0 && Math.abs(ax) < Math.abs(gx)) {
        gx = ax;
        mx = Math.sign(dx);
      }
      if (ax < 0 && Math.abs(az) < Math.abs(gz)) {
        gz = az;
        mz = Math.sign(dz);
      }
    }
  }
  if (gx > 0 && gx < PULL) at.x += (ease(gx, HELD, PULL) - gx) * mx;
  if (gz > 0 && gz < PULL) at.z += (ease(gz, HELD, PULL) - gz) * mz;
  return at;
}

/**
 * Which way it would face if somebody put it there: out from the shelf, or
 * with its back to the wall it is against. Null out in the open.
 */
export function faceFor(room: Room, kind: KindId, at: Pose): number | null {
  const s = surfaceOf(room, at.on);
  if (s.face !== undefined) return s.face;
  const { hx, hz } = reachOf(room, kind);
  const far = Math.max(hx, hz) + 0.3;
  let best = far;
  let face: number | null = null;
  const look = (gap: number, turn: number) => {
    if (gap > -0.1 && gap < best) {
      best = gap;
      face = turn;
    }
  };
  for (const b of fixedOf(room)) {
    if (b.y1 < at.y + 0.25 || b.y0 > at.y + 0.3) continue;
    // Too thin to have a side: a leg.
    if (b.hx < 0.05 && b.hz < 0.05) continue;
    const dx = at.x - b.x;
    const dz = at.z - b.z;
    if (Math.abs(dz) < b.hz)
      look(Math.abs(dx) - b.hx, dx > 0 ? Math.PI / 2 : -Math.PI / 2);
    if (Math.abs(dx) < b.hx) look(Math.abs(dz) - b.hz, dz > 0 ? 0 : Math.PI);
  }
  return face;
}

/** The walls between you and the camera, which are taken away. */
export function goneFor(
  room: Room,
  eye: { x: number; z: number },
  you: { x: number; z: number }
): Set<string> {
  const gone = new Set<string>();
  for (const b of room.solids) {
    if (!b.isWall) continue;
    const isAlongZ = b.x1 - b.x0 < b.z1 - b.z0 || b.y0 > 1;
    const mid = isAlongZ ? (b.x0 + b.x1) / 2 : (b.z0 + b.z1) / 2;
    const a = (isAlongZ ? eye.x : eye.z) - mid;
    const c = (isAlongZ ? you.x : you.z) - mid;
    if (a * c < 0) gone.add(b.id);
  }
  return gone;
}
