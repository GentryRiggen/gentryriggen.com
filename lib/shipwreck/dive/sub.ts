import type { ShipSpec } from "../ships/types";
import { floorAt } from "../sim/seabed";
import { earthToShip, shipToEarth, type V3 } from "../walk/slope";
import { footprintHalfBreadth, type HullPiece } from "../walk/swim";
import { WALK_TURN_PER_PX } from "../walk/types";
import type { WreckLie } from "./lie";

/**
 * The dive's sub (rulings R11, R12): eased motion, soft collisions with
 * each part of her, the floor and the sea. Pure: the runner calls
 * `stepSub` each frame and keeps the state. Earth frame: x along her
 * heading at the first event, y to port, z up, z = 0 the sea; yaw about z
 * from earth x (+ turns to port), pitch + looks up.
 */

/** Full speed ahead (m/s): 2 knots, Alvin's top speed (R11). */
export const SUB_SPEED_MS = 1.0;
/** Sideways (m/s). */
export const SUB_STRAFE_MS = 0.6;
/** Up and down (m/s). */
export const SUB_RISE_MS = 0.5;
/** About how long it takes to come up to speed or drift to a stop (s). */
export const SUB_EASE_S = 0.8;
/** The sub's sphere (m). */
export const SUB_RADIUS_M = 1.5;
/** Kept this far over the floor (m). */
export const SUB_FLOOR_CLEAR_M = 1.5;
/** Kept this far under the sea (m). */
export const SUB_SEA_CLEAR_M = 2;
/** The look's tilt limit (rad): ±70°. */
export const SUB_PITCH_LIMIT = (70 * Math.PI) / 180;
/**
 * A bump thuds at most this often (s), and only after this long without
 * a hit: sliding along her (which keeps knocking at her plates and her
 * bilge's corners) thuds once, not every second.
 */
export const BUMP_EVERY_S = 1;
/**
 * A hit without a thud pushes the next thud's wait on only when it lands
 * this soon after the last thud (s): the knocks of one bump stay one
 * thud, but grinding along her thuds again now and then.
 */
export const BUMP_QUIET_S = 0.35;

/** The longest step taken at once (s): a slow frame never tunnels. */
const MAX_DT = 0.25;
/** Push-out passes per step (pieces and boxes can push into each other). */
const PASSES = 3;
/**
 * The speed into her (or the floor) that thuds (m/s): a hit, not the
 * little push each frame while the stick keeps pressing into her.
 */
const BUMP_MIN_MS = 0.25;
/** Slack on the sea and floor limits when choosing a way out (m). */
const EPS = 1e-6;

export interface SubState {
  /** Earth position (m). */
  x: number;
  y: number;
  z: number;
  /** The look (rad): yaw about z, pitch + up (limited to ±70°). */
  yaw: number;
  pitch: number;
  /** Earth velocity (m/s). */
  vx: number;
  vy: number;
  vz: number;
  /**
   * When it last hit her or the floor at a pace (the runner's clock, s):
   * a thud, or a hit within BUMP_QUIET_S of the last thud. The next thud
   * waits BUMP_EVERY_S after it.
   */
  lastBumpS: number;
  /** When it last thudded (the runner's clock, s). */
  lastThudS: number;
}

/**
 * The controls: stick −1..1 (forward, strafe right), rise −1..1 (the up
 * and down buttons), look in px since the runner last read it.
 */
export interface SubInput {
  forward: number;
  strafe: number;
  rise: number;
  lookDx: number;
  lookDy: number;
}

/** A box standing on the floor (earth, turned about z): a sunken bus. */
export interface SubSolid {
  /** Its middle. */
  x: number;
  y: number;
  /** Its foot and its top. */
  z0: number;
  z1: number;
  halfLong: number;
  halfWide: number;
  /** The way it points. */
  cos: number;
  sin: number;
}

/** What the sub keeps out of: her parts and the floor (earth z). */
export interface SubWorld {
  pieces: readonly HullPiece[];
  floorAt(x: number, y: number): number;
  /** The place's own big things (sights.ts). Missing: none. */
  solids?: readonly SubSolid[];
}

/** A sub at rest at `p`, looking along yaw and pitch. */
export function subAt(p: readonly number[], yaw: number, pitch: number) {
  const s: SubState = {
    x: p[0],
    y: p[1],
    z: p[2],
    yaw,
    pitch: clamp(pitch, -SUB_PITCH_LIMIT, SUB_PITCH_LIMIT),
    vx: 0,
    vy: 0,
    vz: 0,
    lastBumpS: -Infinity,
    lastThudS: -Infinity,
  };
  return s;
}

/** Each part of her lie (its x range after a break, her superstructure). */
export function subWorld(lie: WreckLie, spec: ShipSpec): SubWorld {
  return {
    pieces: lie.parts.map((p) => ({
      pose: p.pose,
      spec,
      fromX: p.fromX,
      toX: p.toX,
      superstructure: spec.superstructure,
    })),
    floorAt: (x, y) => floorAt(spec, x, y),
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** One station's half-breadth at height z (straight lines between offsets). */
function stationHalfBreadth(
  o: readonly (readonly [number, number])[],
  z: number
): number {
  if (z <= o[0][0]) return o[0][1];
  for (let i = 1; i < o.length; i += 1)
    if (z <= o[i][0]) {
      const dz = o[i][0] - o[i - 1][0];
      const u = dz > 0 ? (z - o[i - 1][0]) / dz : 1;
      return o[i - 1][1] + (o[i][1] - o[i - 1][1]) * u;
    }
  return o[o.length - 1][1];
}

/**
 * Her section's half-breadth at ship (x, z): each station's offsets at z,
 * then straight lines between stations (x held to her ends).
 */
export function sectionHalfBreadth(spec: ShipSpec, x: number, z: number) {
  const st = spec.stations;
  const n = st.length - 1;
  if (x <= st[0].x) return stationHalfBreadth(st[0].offsets, z);
  if (x >= st[n].x) return stationHalfBreadth(st[n].offsets, z);
  let lo = 0;
  let hi = n;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (st[mid].x <= x) lo = mid;
    else hi = mid;
  }
  const u = (x - st[lo].x) / (st[hi].x - st[lo].x);
  const a = stationHalfBreadth(st[lo].offsets, z);
  return a + (stationHalfBreadth(st[hi].offsets, z) - a) * u;
}

/**
 * A box in a piece's ship frame: x0..x1, z0..z1, |y| < w. Scratch, filled
 * per check so a step never allocates for it. `hull` marks her hull's box,
 * whose true shape (her section) is in `prof`.
 */
const box = { x0: 0, x1: 0, z0: 0, z1: 0, w: 0, hull: false };

/** The most levels a hull section is drawn with (several stations' offsets). */
const PROF_MAX = 192;
/**
 * Her section near the sub (ship frame), filled with her hull's box: the
 * half-breadth `w[j]` at height `h[j]` (keel 0 to deck edge, the widest of
 * her sections within the sphere's reach in x, straight lines between, as
 * `sectionHalfBreadth`). The sub keeps off this shape, not the box's
 * corners: a box as wide as her section at the sub's own height has a
 * corner that moves out as the sub rises along a rounded bilge, so a sub
 * sliding there kept being knocked (the Concordia's heeled bilge at the
 * sea thudded every couple of seconds). The nearest point found is
 * `cx, cy, cz` (ship frame).
 */
const prof = {
  n: 0,
  h: new Float64Array(PROF_MAX),
  w: new Float64Array(PROF_MAX),
  cx: 0,
  cy: 0,
  cz: 0,
  spec: null as ShipSpec | null,
  lo: 0,
  hi: 0,
};

/** Her widest section within the sphere's reach of ship x, at height h. */
function envelopeAt(x: number, h: number): number {
  const spec = prof.spec as ShipSpec;
  const R = SUB_RADIUS_M;
  return Math.max(
    sectionHalfBreadth(spec, clamp(x - R, prof.lo, prof.hi), h),
    sectionHalfBreadth(spec, clamp(x, prof.lo, prof.hi), h),
    sectionHalfBreadth(spec, clamp(x + R, prof.lo, prof.hi), h)
  );
}

/** How far ahead and astern her taper is read (m). */
const TAPER_DX = 0.25;

/** Adds level z to prof.h, kept sorted (duplicates dropped). */
function addLevel(z: number) {
  let n = prof.n;
  if (n >= PROF_MAX) return;
  let i = n;
  while (i > 0 && prof.h[i - 1] > z) i -= 1;
  if ((i > 0 && z - prof.h[i - 1] < 1e-6) || (i < n && prof.h[i] - z < 1e-6))
    return;
  for (let j = n; j > i; j -= 1) prof.h[j] = prof.h[j - 1];
  prof.h[i] = z;
  n += 1;
  prof.n = n;
}

/** The index of the last station at or aft of x (0 when x is aft of all). */
function stationAt(spec: ShipSpec, x: number): number {
  const st = spec.stations;
  let lo = 0;
  let hi = st.length - 1;
  if (x <= st[0].x) return 0;
  if (x >= st[hi].x) return hi;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (st[mid].x <= x) lo = mid;
    else hi = mid;
  }
  return lo;
}

/**
 * Her hull at ship (x, z) as a box: her x range, keel to deck edge, and
 * the widest section within the sphere's reach of (x, z), so a curved
 * bilge or a tapering bow never lets the sphere's rim in. Also fills
 * `prof` with her section there (every offset level of the stations in
 * reach), which is what the sub actually keeps off.
 */
function hullBox(h: HullPiece, lo: number, hi: number, x: number, z: number) {
  const spec = h.spec;
  const R = SUB_RADIUS_M;
  const xa = clamp(x - R, lo, hi);
  const xm = clamp(x, lo, hi);
  const xb = clamp(x + R, lo, hi);
  const top = Math.max(spec.sheerZ(xa), spec.sheerZ(xm), spec.sheerZ(xb));
  const za = clamp(z - R, 0, top);
  const zm = clamp(z, 0, top);
  const zb = clamp(z + R, 0, top);
  const w = Math.max(
    sectionHalfBreadth(spec, xa, za),
    sectionHalfBreadth(spec, xa, zm),
    sectionHalfBreadth(spec, xa, zb),
    sectionHalfBreadth(spec, xm, za),
    sectionHalfBreadth(spec, xm, zm),
    sectionHalfBreadth(spec, xm, zb),
    sectionHalfBreadth(spec, xb, za),
    sectionHalfBreadth(spec, xb, zm),
    sectionHalfBreadth(spec, xb, zb)
  );
  box.x0 = lo;
  box.x1 = hi;
  box.z0 = 0;
  box.z1 = top;
  box.w = w;
  box.hull = true;
  prof.spec = spec;
  prof.lo = lo;
  prof.hi = hi;
  // Her section: the levels of every station from xa's to xb's (each is
  // straight between its own levels), then the widest breadth at each.
  prof.n = 0;
  addLevel(0);
  addLevel(top);
  const st = spec.stations;
  const i1 = Math.min(st.length - 1, stationAt(spec, xb) + 1);
  for (let i = stationAt(spec, xa); i <= i1; i += 1) {
    const offs = st[i].offsets;
    for (let k = 0; k < offs.length; k += 1) {
      const z0 = offs[k][0];
      if (z0 > 0 && z0 < top) addLevel(z0);
    }
  }
  // No height (her deck edge at her keel): a flat box, not a section.
  if (prof.n < 2) box.hull = false;
  for (let j = 0; j < prof.n; j += 1) {
    const hz = prof.h[j];
    prof.w[j] = Math.max(
      sectionHalfBreadth(spec, xa, hz),
      sectionHalfBreadth(spec, xm, hz),
      sectionHalfBreadth(spec, xb, hz)
    );
  }
}

/** How far ship point s is from the box (m; negative inside). */
function boxDistance(s: V3): number {
  const qx = Math.max(box.x0 - s[0], s[0] - box.x1);
  const qy = Math.abs(s[1]) - box.w;
  const qz = Math.max(box.z0 - s[2], s[2] - box.z1);
  const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0));
  return out + Math.min(Math.max(qx, qy, qz), 0);
}

/** Nearest-point scratch for the section's segments (u = |y|, h = z). */
let segBest = Infinity;
let segU = 0;
let segH = 0;

/** Checks the segment (u0, h0)–(u1, h1) for the point nearest (u, z). */
function nearSeg(
  u: number,
  z: number,
  u0: number,
  h0: number,
  u1: number,
  h1: number
) {
  const du = u1 - u0;
  const dh = h1 - h0;
  const len2 = du * du + dh * dh;
  let t = len2 > 0 ? ((u - u0) * du + (z - h0) * dh) / len2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const pu = u0 + du * t;
  const ph = h0 + dh * t;
  const d2 = (u - pu) * (u - pu) + (z - ph) * (z - ph);
  if (d2 < segBest) {
    segBest = d2;
    segU = pu;
    segH = ph;
  }
}

/**
 * How far ship point s is from her hull's true section over the box's x
 * range (m; negative inside), and the nearest point on it into
 * `prof.cx, cy, cz`. The section is the keel line (0 to its breadth at
 * z 0), her side up the levels, and her deck edge across at the top.
 */
function hullDistance(s: V3): number {
  const n = prof.n;
  // A section needs a keel and a deck edge: hullBox keeps one with fewer
  // levels (no height at all) as a plain box, so this never reads past them.
  if (n < 2) return boxDistance(s);
  const u = Math.abs(s[1]);
  const z = s[2];
  const top = prof.h[n - 1];
  let inside = false;
  if (z >= 0 && z <= top) {
    let j = 1;
    while (j < n - 1 && prof.h[j] < z) j += 1;
    const dz = prof.h[j] - prof.h[j - 1];
    const k = dz > 0 ? (z - prof.h[j - 1]) / dz : 1;
    inside = u <= prof.w[j - 1] + (prof.w[j] - prof.w[j - 1]) * k;
  }
  segBest = Infinity;
  nearSeg(u, z, 0, 0, prof.w[0], 0);
  nearSeg(u, z, 0, top, prof.w[n - 1], top);
  for (let j = 1; j < n; j += 1)
    nearSeg(u, z, prof.w[j - 1], prof.h[j - 1], prof.w[j], prof.h[j]);
  const d2 = inside ? -Math.sqrt(segBest) : Math.sqrt(segBest);
  const sy = s[1] >= 0 ? 1 : -1;
  const qx = Math.max(box.x0 - s[0], s[0] - box.x1);
  const endX = s[0] > box.x1 ? box.x1 : box.x0;
  if (qx > 0) {
    // Past an end: the end face (or its rim).
    prof.cx = endX;
    if (d2 > 0) {
      prof.cy = sy * segU;
      prof.cz = segH;
      return Math.hypot(qx, d2);
    }
    prof.cy = s[1];
    prof.cz = z;
    return qx;
  }
  if (d2 > 0 || d2 >= qx) {
    prof.cx = s[0];
    prof.cy = sy * segU;
    prof.cz = segH;
    return d2;
  }
  // Inside, nearer an end (a broken part's open end) than her skin.
  prof.cx = s[0] - box.x0 < box.x1 - s[0] ? box.x0 : box.x1;
  prof.cy = s[1];
  prof.cz = z;
  return qx;
}

/** How far ship point s is from the solid in `box` (m; negative inside). */
function solidDistance(s: V3): number {
  return box.hull ? hullDistance(s) : boxDistance(s);
}

const CAND = 7;
const cand: V3[] = Array.from({ length: CAND }, () => [0, 0, 0] as V3);
const candEarth: V3[] = Array.from({ length: CAND }, () => [0, 0, 0] as V3);
const candCost: number[] = new Array(CAND).fill(0);
let candN = 0;

function addCand(x: number, y: number, z: number, cost: number) {
  cand[candN][0] = x;
  cand[candN][1] = y;
  cand[candN][2] = z;
  candCost[candN] = cost;
  candN += 1;
}

/** Whether an earth point sits within the sea and floor limits. */
function roomAt(e: V3, world: SubWorld): boolean {
  if (e[2] > -SUB_SEA_CLEAR_M + EPS) return false;
  return e[2] >= world.floorAt(e[0], e[1]) + SUB_FLOOR_CLEAR_M - EPS;
}

/**
 * The surface's outward normal for the push pushOut chose (ship frame),
 * when it is not simply the push's direction: `pushNormal` says so.
 */
const normalShip: V3 = [0, 0, 0];
let pushNormal = false;
const normalTip: V3 = [0, 0, 0];
const normalEarth: V3 = [0, 0, 0];

/** Scratch for pushOut: where the sub is (earth), a slid way out, its ship point. */
const pushFrom: V3 = [0, 0, 0];
const slid: V3 = [0, 0, 0];
const roomPt: V3 = [0, 0, 0];

/**
 * A way out (earth `e`, from earth `e0`) that would leave the sea or go
 * under the floor, slid along that limit instead: the up or down part is
 * cut to what the limit leaves and the level part grows so the sub still
 * gets as far off her face (the move's length along the way out is the
 * same). So a sub pressed against a heeled hull at the sea slides along
 * her, rather than taking a farther way out that overshoots and lets it
 * knock into her again. False when the way out is (nearly) straight up or
 * down, when sliding would move it more than `SLIDE_MAX` times the push
 * sideways (a steep push cut short by the sea grows a long level part:
 * that matters for a sub placed inside her, whose push has no limit), or
 * the slid point has no room either. Into `out`.
 */
export function slideIntoRoom(
  e0: V3,
  e: V3,
  world: SubWorld,
  out: V3
): boolean {
  const dx = e[0] - e0[0];
  const dy = e[1] - e0[1];
  const dz = e[2] - e0[2];
  const top = -SUB_SEA_CLEAR_M;
  let dz2 = dz;
  if (e[2] > top) dz2 = Math.min(dz, top - e0[2]);
  else {
    const bottom = world.floorAt(e[0], e[1]) + SUB_FLOOR_CLEAR_M;
    if (e[2] < bottom) dz2 = Math.max(dz, bottom - e0[2]);
  }
  const level = dx * dx + dy * dy;
  if (level < 1e-9) return false;
  const k = (dx * dx + dy * dy + dz * dz - dz * dz2) / level;
  if (!(k > 0) || !Number.isFinite(k)) return false;
  // A way out that is nearly straight up or down grows a long level part
  // when the limit cuts it: never more than SLIDE_MAX times the push.
  const push = Math.sqrt(level + dz * dz);
  if (Math.sqrt(level) * k > SLIDE_MAX * push) return false;
  out[0] = e0[0] + dx * k;
  out[1] = e0[1] + dy * k;
  out[2] = e0[2] + dz2;
  return roomAt(out, world);
}

/** A slid way out moves sideways at most this many times the push. */
export const SLIDE_MAX = 3;

/** pushOut's answers. */
const CLEAR = 0;
const PUSHED = 1;
/** No way out near where the sub was: the move is blocked. */
const NO_WAY = 2;

/**
 * The shortest way out of the box (in the ship frame) for a sphere at s
 * that is less than its radius from it: straight off the nearest face or
 * edge, else sideways, up or down out of it or past an end. Only a way out
 * within `limit` (earth m) of `from` (where the sub was before the step)
 * counts, so a deep step never pops it out of her far side or past a far
 * end. A way out that would leave the sea or go under the floor is slid
 * along that limit (`slideIntoRoom`). The shortest that keeps the sub
 * between the floor and the sea wins, else the shortest. Writes the new
 * point into `out`.
 */
function pushOut(
  s: V3,
  pose: HullPiece["pose"],
  world: SubWorld,
  from: V3,
  limit: number,
  out: V3
): number {
  const R = SUB_RADIUS_M;
  const d = solidDistance(s);
  if (d >= R) return CLEAR;
  const sy = s[1] >= 0 ? 1 : -1;
  candN = 0;
  pushNormal = false;
  if (box.hull) {
    // Her section's nearest point: straight off it (outside), or out
    // through it (inside), to a radius clear.
    const gx = s[0] - prof.cx;
    const gy = s[1] - prof.cy;
    const gz = s[2] - prof.cz;
    const g = Math.hypot(gx, gy, gz);
    if (g > 1e-9) {
      const k = d > 0 ? (R - d) / g : -(R + g) / g;
      addCand(s[0] + gx * k, s[1] + gy * k, s[2] + gz * k, R - d);
      if (d > 0 && gx === 0) {
        // Off her side within her length: her side leans in x where
        // she tapers, so the velocity taken away is across that lean
        // (sliding aft along a narrowing side follows it in, rather
        // than leaving a gap and knocking into her again).
        const taper =
          (envelopeAt(s[0] + TAPER_DX, prof.cz) -
            envelopeAt(s[0] - TAPER_DX, prof.cz)) /
          (2 * TAPER_DX);
        const gu = Math.abs(gy) / g;
        const nx = -taper * gu;
        const nl = Math.hypot(nx, gy / g, gz / g);
        normalShip[0] = nx / nl;
        normalShip[1] = gy / g / nl;
        normalShip[2] = gz / g / nl;
        pushNormal = true;
      }
    }
  } else if (d > 0) {
    // Outside but within reach: straight off the nearest face or edge.
    const qx = Math.max(box.x0 - s[0], s[0] - box.x1);
    const qy = Math.abs(s[1]) - box.w;
    const qz = Math.max(box.z0 - s[2], s[2] - box.z1);
    const gx = qx > 0 ? (s[0] > box.x1 ? qx : -qx) : 0;
    const gy = qy > 0 ? sy * qy : 0;
    const gz = qz > 0 ? (s[2] > box.z1 ? qz : -qz) : 0;
    const k = (R - d) / d;
    addCand(s[0] + gx * k, s[1] + gy * k, s[2] + gz * k, R - d);
  }
  addCand(s[0], sy * (box.w + R), s[2], box.w + R - Math.abs(s[1]));
  addCand(s[0], -sy * (box.w + R), s[2], box.w + R + Math.abs(s[1]));
  addCand(s[0], s[1], box.z1 + R, box.z1 + R - s[2]);
  addCand(s[0], s[1], box.z0 - R, s[2] - box.z0 + R);
  addCand(box.x1 + R, s[1], s[2], box.x1 + R - s[0]);
  addCand(box.x0 - R, s[1], s[2], s[0] - box.x0 + R);
  const e0 = shipToEarth(pose, s, pushFrom);
  let best = -1;
  let roomCost = Infinity;
  for (let i = 0; i < candN; i += 1) {
    const e = shipToEarth(pose, cand[i], candEarth[i]);
    if (Math.hypot(e[0] - from[0], e[1] - from[1], e[2] - from[2]) > limit)
      continue;
    if (best < 0 || candCost[i] < candCost[best]) best = i;
    // A slid way out is never shorter than the way out it came from.
    if (candCost[i] >= roomCost) continue;
    if (roomAt(e, world)) {
      roomCost = candCost[i];
      roomPt[0] = cand[i][0];
      roomPt[1] = cand[i][1];
      roomPt[2] = cand[i][2];
      continue;
    }
    if (!slideIntoRoom(e0, e, world, slid)) continue;
    if (
      Math.hypot(slid[0] - from[0], slid[1] - from[1], slid[2] - from[2]) >
      limit
    )
      continue;
    const cost = Math.hypot(slid[0] - e0[0], slid[1] - e0[1], slid[2] - e0[2]);
    if (cost >= roomCost) continue;
    roomCost = cost;
    earthToShip(pose, slid, roomPt);
  }
  if (best < 0) return NO_WAY;
  const pick = roomCost < Infinity ? roomPt : cand[best];
  // Her side's lean holds only for the push straight off it.
  if (
    pushNormal &&
    (pick[0] !== cand[0][0] || pick[1] !== cand[0][1] || pick[2] !== cand[0][2])
  )
    pushNormal = false;
  out[0] = pick[0];
  out[1] = pick[1];
  out[2] = pick[2];
  return PUSHED;
}

const shipTmp: V3 = [0, 0, 0];
const range: [number, number] = [0, 0];

/** A piece's x range (her ends, clipped to a broken part's), into `range`. */
function pieceRange(h: HullPiece) {
  const st = h.spec.stations;
  range[0] = Math.max(st[0].x, h.fromX ?? -Infinity);
  range[1] = Math.min(st[st.length - 1].x, h.toX ?? Infinity);
}

/**
 * How far any of her reaches (ship frame, m): her widest half-breadth and
 * her highest deck edge (`hullW`, `hullTop`), and the same with her
 * superstructure (`w`, `top`). Her hull's is worked out once per spec,
 * her boxes' once per list; `reach` is scratch, filled per check.
 */
const reach = { hullW: 0, hullTop: 0, w: 0, top: 0 };
type Boxes = NonNullable<HullPiece["superstructure"]>;
const hullReaches = new WeakMap<ShipSpec, { w: number; top: number }>();
const boxReaches = new WeakMap<Boxes, { w: number; top: number }>();
/** Her deck edge is sampled this often (m) for its highest point. */
const SHEER_STEP_M = 0.5;
/** Slack on the sampled deck edge's highest point (m). */
const SHEER_SLACK_M = 0.5;

function hullReach(spec: ShipSpec): { w: number; top: number } {
  const known = hullReaches.get(spec);
  if (known) return known;
  const st = spec.stations;
  let w = 0;
  for (let i = 0; i < st.length; i += 1) {
    const offs = st[i].offsets;
    for (let k = 0; k < offs.length; k += 1) w = Math.max(w, offs[k][1]);
  }
  let top = 0;
  const x0 = st[0].x;
  const x1 = st[st.length - 1].x;
  const steps = Math.max(1, Math.ceil((x1 - x0) / SHEER_STEP_M));
  for (let i = 0; i <= steps; i += 1)
    top = Math.max(top, spec.sheerZ(x0 + ((x1 - x0) * i) / steps));
  for (let i = 0; i < st.length; i += 1)
    top = Math.max(top, spec.sheerZ(st[i].x));
  const r = { w, top: top + SHEER_SLACK_M };
  hullReaches.set(spec, r);
  return r;
}

function boxesReach(boxes: Boxes): { w: number; top: number } {
  const known = boxReaches.get(boxes);
  if (known) return known;
  // A box without its own breadth is as wide as her hull at most.
  let w = 0;
  let top = 0;
  for (let i = 0; i < boxes.length; i += 1) {
    w = Math.max(w, boxes[i].halfBreadthM ?? 0);
    top = Math.max(top, boxes[i].topZ);
  }
  const r = { w, top };
  boxReaches.set(boxes, r);
  return r;
}

/** Fills `reach` for one piece of her. */
function reachOf(h: HullPiece): typeof reach {
  const hr = hullReach(h.spec);
  reach.hullW = hr.w;
  reach.hullTop = hr.top;
  reach.w = hr.w;
  reach.top = hr.top;
  if (h.superstructure) {
    const br = boxesReach(h.superstructure);
    reach.w = Math.max(reach.w, br.w);
    reach.top = Math.max(reach.top, br.top);
  }
  return reach;
}

/**
 * Each solid of one piece whose box is within the sphere's reach of
 * earth point p: calls `visit` with the box filled (stopping when it
 * returns true). Cheap rejects first (her x range and height), so a sub
 * far from her costs a transform.
 */
function eachSolid(
  h: HullPiece,
  p: V3,
  visit: (s: V3, h: HullPiece) => boolean
): boolean {
  const s = earthToShip(h.pose, p, shipTmp);
  const R = SUB_RADIUS_M;
  pieceRange(h);
  const lo = range[0];
  const hi = range[1];
  if (lo > hi || s[0] < lo - R || s[0] > hi + R) return false;
  // Out of reach abeam, above or below all of her: no section work.
  const far = reachOf(h);
  const ay = Math.abs(s[1]);
  if (ay > far.w + R || s[2] < -R || s[2] > far.top + R) return false;
  if (ay <= far.hullW + R && s[2] <= far.hullTop + R) {
    hullBox(h, lo, hi, s[0], s[2]);
    if (visit(s, h)) return true;
  }
  const boxes = h.superstructure;
  if (!boxes) return false;
  for (let i = 0; i < boxes.length; i += 1) {
    const b = boxes[i];
    const x0 = Math.max(lo, b.fromX);
    const x1 = Math.min(hi, b.toX);
    if (x0 > x1 || s[0] < x0 - R || s[0] > x1 + R) continue;
    const xc = clamp(s[0], x0, x1);
    const z0 = b.baseZ ?? h.spec.sheerZ(xc);
    if (z0 >= b.topZ || s[2] < z0 - R || s[2] > b.topZ + R) continue;
    box.x0 = x0;
    box.x1 = x1;
    box.z0 = z0;
    box.z1 = b.topZ;
    box.hull = false;
    box.w =
      b.halfBreadthM ??
      Math.max(
        footprintHalfBreadth(h.spec, clamp(s[0] - R, x0, x1)),
        footprintHalfBreadth(h.spec, xc),
        footprintHalfBreadth(h.spec, clamp(s[0] + R, x0, x1))
      );
    if (visit(s, h)) return true;
  }
  return false;
}

let overlapWorst = 0;
function overlapVisit(s: V3): boolean {
  overlapWorst = Math.max(overlapWorst, SUB_RADIUS_M - solidDistance(s));
  return false;
}

/** How far the sphere at earth p reaches into her (m; 0 when clear). */
export function subOverlapM(p: V3, pieces: readonly HullPiece[]): number {
  overlapWorst = 0;
  for (let i = 0; i < pieces.length; i += 1)
    eachSolid(pieces[i], p, overlapVisit);
  return overlapWorst;
}

/**
 * The move being resolved (scratch, so a step never allocates): where it
 * is, its velocity, the hardest hit so far, and whether it found no way
 * out near where it was.
 */
const mv = {
  p: [0, 0, 0] as V3,
  vx: 0,
  vy: 0,
  vz: 0,
  hit: 0,
  moved: false,
  noWay: false,
  world: null as SubWorld | null,
  from: [0, 0, 0] as V3,
  limit: Infinity,
};
const movedTmp: V3 = [0, 0, 0];
const newEarth: V3 = [0, 0, 0];

/** Keeps the move 2 m under the sea and 1.5 m over the floor. */
function keepInWater(world: SubWorld) {
  const p = mv.p;
  if (p[2] > -SUB_SEA_CLEAR_M) {
    p[2] = -SUB_SEA_CLEAR_M;
    if (mv.vz > 0) mv.vz = 0;
  }
  const floor = world.floorAt(p[0], p[1]) + SUB_FLOOR_CLEAR_M;
  if (p[2] < floor) {
    p[2] = floor;
    if (mv.vz < 0) {
      mv.hit = Math.max(mv.hit, -mv.vz);
      mv.vz = 0;
    }
  }
}

/** Pushes the move out of one solid and takes away the velocity into her. */
function resolveVisit(sp: V3, piece: HullPiece): boolean {
  const world = mv.world as SubWorld;
  const r = pushOut(sp, piece.pose, world, mv.from, mv.limit, movedTmp);
  if (r === CLEAR) return false;
  if (r === NO_WAY) {
    mv.noWay = true;
    return true;
  }
  const p = mv.p;
  shipToEarth(piece.pose, movedTmp, newEarth);
  let nx = newEarth[0] - p[0];
  let ny = newEarth[1] - p[1];
  let nz = newEarth[2] - p[2];
  let len = Math.hypot(nx, ny, nz);
  if (pushNormal && len > 1e-9) {
    // Her surface's own normal (her side leaning where she tapers).
    normalTip[0] = movedTmp[0] + normalShip[0];
    normalTip[1] = movedTmp[1] + normalShip[1];
    normalTip[2] = movedTmp[2] + normalShip[2];
    shipToEarth(piece.pose, normalTip, normalEarth);
    nx = normalEarth[0] - newEarth[0];
    ny = normalEarth[1] - newEarth[1];
    nz = normalEarth[2] - newEarth[2];
    len = Math.hypot(nx, ny, nz);
  }
  p[0] = newEarth[0];
  p[1] = newEarth[1];
  p[2] = newEarth[2];
  mv.moved = true;
  if (len > 1e-9) {
    // Slide: take away the velocity into her.
    const vn = (mv.vx * nx + mv.vy * ny + mv.vz * nz) / len;
    if (vn < 0) {
      mv.hit = Math.max(mv.hit, -vn);
      mv.vx -= (vn * nx) / len;
      mv.vy -= (vn * ny) / len;
      mv.vz -= (vn * nz) / len;
    }
  }
  // The point moved: the remaining boxes are checked next pass.
  return true;
}

/** Keeps the move its radius off a box on the floor, sliding along it. */
function keepOffSolid(b: SubSolid) {
  const p = mv.p;
  const dx = p[0] - b.x;
  const dy = p[1] - b.y;
  // In the box's own axes, from the nearest point of it.
  const along = dx * b.cos + dy * b.sin;
  const across = dy * b.cos - dx * b.sin;
  const ga = along - clamp(along, -b.halfLong, b.halfLong);
  const gc = across - clamp(across, -b.halfWide, b.halfWide);
  const gz = p[2] - clamp(p[2], b.z0, b.z1);
  const d = Math.hypot(ga, gc, gz);
  if (d >= SUB_RADIUS_M) return;
  // In it (only ever placed there): up and out.
  const nx = d > 1e-6 ? (ga * b.cos - gc * b.sin) / d : 0;
  const ny = d > 1e-6 ? (ga * b.sin + gc * b.cos) / d : 0;
  const nz = d > 1e-6 ? gz / d : 1;
  const out = d > 1e-6 ? SUB_RADIUS_M - d : b.z1 + SUB_RADIUS_M - p[2];
  p[0] += nx * out;
  p[1] += ny * out;
  p[2] += nz * out;
  const vn = mv.vx * nx + mv.vy * ny + mv.vz * nz;
  if (vn < 0) {
    mv.hit = Math.max(mv.hit, -vn);
    mv.vx -= vn * nx;
    mv.vy -= vn * ny;
    mv.vz -= vn * nz;
  }
}

/**
 * Tries moving to (x, y, z) with that velocity: kept in the water and
 * pushed out of her. False when blocked: no room under the sea there (the
 * shore), no way out of her near where it was, or still squeezed into her
 * (between her and the floor or the sea) when it started clear. `mv.hit`
 * keeps the hardest hit either way.
 */
function tryMove(
  world: SubWorld,
  fromClear: boolean,
  x: number,
  y: number,
  z: number,
  vx: number,
  vy: number,
  vz: number
): boolean {
  if (world.floorAt(x, y) + SUB_FLOOR_CLEAR_M > -SUB_SEA_CLEAR_M) return false;
  mv.p[0] = x;
  mv.p[1] = y;
  mv.p[2] = z;
  mv.vx = vx;
  mv.vy = vy;
  mv.vz = vz;
  mv.noWay = false;
  if (world.solids)
    for (let i = 0; i < world.solids.length; i += 1)
      keepOffSolid(world.solids[i]);
  keepInWater(world);
  for (let pass = 0; pass < PASSES; pass += 1) {
    mv.moved = false;
    const pieces = world.pieces;
    for (let i = 0; i < pieces.length; i += 1) {
      eachSolid(pieces[i], mv.p, resolveVisit);
      if (mv.noWay) return false;
    }
    keepInWater(world);
    if (!mv.moved) break;
  }
  return !(fromClear && subOverlapM(mv.p, world.pieces) > 0.01);
}

/**
 * One step: the look turns and tilts from the drag as walking's
 * (`WALK_TURN_PER_PX`, dragging right turns right, dragging down tilts
 * down), the velocity eases toward the stick (level, by yaw only; rise is
 * earth up), it moves, then it is pushed out of her (sliding: the push
 * removes the velocity into her), kept 2 m under the sea and 1.5 m over
 * the floor. A push never takes it more than 2 × its radius from where
 * it was (no popping out of her far side). A blocked move (the shore, or
 * no way out of her near by) tries its x part alone, then its y part,
 * then only up or down, so it slides along a wall rather than stopping
 * dead, and else stays where it was. `bumped` when it hit her or the
 * floor at a pace a second after the last such hit (`nowS` is the
 * runner's clock), so at most once a second; a hit without a thud only
 * pushes the wait on when it lands within `BUMP_QUIET_S` of the last
 * thud, so grinding along her still thuds now and then.
 */
export function stepSub(
  s: SubState,
  input: SubInput,
  dt: number,
  world: SubWorld,
  nowS: number
): { state: SubState; bumped: boolean } {
  const h = Number.isFinite(dt) ? clamp(dt, 0, MAX_DT) : 0;
  const yaw = s.yaw - (input.lookDx || 0) * WALK_TURN_PER_PX;
  const pitch = clamp(
    s.pitch - (input.lookDy || 0) * WALK_TURN_PER_PX,
    -SUB_PITCH_LIMIT,
    SUB_PITCH_LIMIT
  );
  let f = clamp(input.forward || 0, -1, 1);
  let r = clamp(input.strafe || 0, -1, 1);
  const mag = Math.hypot(f, r);
  if (mag > 1) {
    f /= mag;
    r /= mag;
  }
  const up = clamp(input.rise || 0, -1, 1);
  const c = Math.cos(yaw);
  const sn = Math.sin(yaw);
  const tx = SUB_SPEED_MS * f * c + SUB_STRAFE_MS * r * sn;
  const ty = SUB_SPEED_MS * f * sn - SUB_STRAFE_MS * r * c;
  const tz = SUB_RISE_MS * up;
  // Exponential ease: 95% of the way in SUB_EASE_S.
  const k = 1 - Math.exp((-3 * h) / SUB_EASE_S);
  const vx = s.vx + (tx - s.vx) * k;
  const vy = s.vy + (ty - s.vy) * k;
  const vz = s.vz + (tz - s.vz) * k;
  const x = s.x + vx * h;
  const y = s.y + vy * h;
  const z = s.z + vz * h;

  const from = mv.from;
  from[0] = s.x;
  from[1] = s.y;
  from[2] = s.z;
  // Started clear: a push may only take it a little way. Started in her
  // (placed there): any way out will do.
  const fromClear = subOverlapM(from, world.pieces) <= 0.01;
  mv.world = world;
  mv.limit = fromClear ? 2 * SUB_RADIUS_M : Infinity;
  mv.hit = 0;
  const ok =
    tryMove(world, fromClear, x, y, z, vx, vy, vz) ||
    tryMove(world, fromClear, x, s.y, z, vx, 0, vz) ||
    tryMove(world, fromClear, s.x, y, z, 0, vy, vz) ||
    tryMove(world, fromClear, s.x, s.y, z, 0, 0, vz);
  if (!ok) {
    mv.p[0] = s.x;
    mv.p[1] = s.y;
    mv.p[2] = s.z;
    mv.vx = 0;
    mv.vy = 0;
    mv.vz = 0;
  }
  mv.world = null;

  const knocked = mv.hit >= BUMP_MIN_MS;
  const bumped = knocked && nowS - s.lastBumpS >= BUMP_EVERY_S;
  const extends_ = knocked && nowS - s.lastThudS <= BUMP_QUIET_S;
  return {
    state: {
      x: mv.p[0],
      y: mv.p[1],
      z: mv.p[2],
      yaw,
      pitch,
      vx: mv.vx,
      vy: mv.vy,
      vz: mv.vz,
      lastBumpS: bumped || extends_ ? nowS : s.lastBumpS,
      lastThudS: bumped ? nowS : s.lastThudS,
    },
    bumped,
  };
}
