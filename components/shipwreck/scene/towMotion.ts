import { FELICITY_TOW } from "@/lib/shipwreck/ships/felicity";
import { TRIUMPH_TIMES } from "@/lib/shipwreck/ships/triumph";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { BodyPose } from "@/lib/shipwreck/sim/track";
import { shipToThreeInto, type V3 } from "./cameraMath";

/**
 * The tugs and the tow (spec R9; README "The Carnival Triumph's days"),
 * pure of three.js: where each tug is and where each tow line runs at a
 * shown second, from her pose. A look in shown time, as her path is (R5):
 * two tugs come in from ahead late on Day 2 (`tugsArrive`) and stand by
 * her; at `towStarts` the lead tug takes a long line to her bow and the
 * second a shorter one to her stern (to steer, as the real tow did); at
 * `lineSnaps` the lead line parts (each half whips and falls into the
 * sea, the lead tug runs on and sheers off), and a new tug comes in and
 * takes her bow (`newTug`); from `approach` four tugs bring her in to the
 * pier: the bow and stern tugs on short lines, one on each side; the one
 * on her starboard side (the pier's side) drops back before she comes
 * alongside, the port one pushes her in. `Tugs.tsx` draws them.
 *
 * Earth frame as the sim's (x, y to port, z up); out in three.js axes
 * (x, z, −y), as every scene piece.
 */

/** Her ends and heights for the lines (ship frame, m). */
export interface TowHull {
  /** Her stem's and stern's x, and her half-beam. */
  bowX: number;
  sternX: number;
  half: number;
  /** The fairleads' heights: her bow's and her stern's (over the keel). */
  bowZ: number;
  sternZ: number;
}

/** A tug's place this frame (three.js x, z; heading as three's yaw). */
export interface TugPose {
  shown: boolean;
  x: number;
  z: number;
  /** Rotation about three's y (her earth yaw: + to port). */
  yaw: number;
  /** m/s over the water (her wake's strength). */
  speed: number;
  /** Pushing her side (bow on to her), for the foam at its bow. */
  pushing: boolean;
}

/** Points along one line (three.js), `LINE_POINTS` of them. */
export const LINE_POINTS = 25;
/** Lines at most: the lead's (or its two halves), the stern's, the new bow tug's. */
export const MAX_LINES = 4;
/** Tugs at most: the lead, the stern tug, the new bow tug, two at the side. */
export const TUG_COUNT = 5;

export const TUG_LEAD = 0;
export const TUG_STERN = 1;
export const TUG_NEW = 2;
export const TUG_PORT = 3;
export const TUG_STARBOARD = 4;

export interface TowState {
  tugs: TugPose[];
  /** Each line's points (x, y, z × LINE_POINTS) and whether it is drawn. */
  lines: Float32Array[];
  lineShown: boolean[];
  /** How taut each line is (0 slack to 1 towing), for the tests. */
  lineTension: number[];
}

export function createTowState(): TowState {
  return {
    tugs: Array.from({ length: TUG_COUNT }, () => ({
      shown: false,
      x: 0,
      z: 0,
      yaw: 0,
      speed: 0,
      pushing: false,
    })),
    lines: Array.from(
      { length: MAX_LINES },
      () => new Float32Array(LINE_POINTS * 3)
    ),
    lineShown: Array.from({ length: MAX_LINES }, () => false),
    lineTension: Array.from({ length: MAX_LINES }, () => 0),
  };
}

/**
 * A tow's moments (shown s). One that never comes in a story is `NEVER`
 * (a plain number: the ramps divide by differences of these).
 */
export interface TowTimes {
  arriveFrom: number;
  arriveBy: number;
  linesOn: number;
  taut: number;
  snap: number;
  newFrom: number;
  newTug: number;
  halvesGone: number;
  leadGone: number;
  approach: number;
  sidesBy: number;
  starboardOff: number;
  starboardAway: number;
  docked: number;
  /** The first two tugs lie off her starboard side to spray her until
   *  then (the Felicity Ace's salvors), before they take the tow. */
  coolTo?: number;
  /** No line to her stern: the second tug only goes along with her. */
  noSternLine?: true;
  /** The lead tug lets its line go, then stands clear. */
  letGo?: number;
}

/** Past the end of any run (shown s). */
const NEVER = 1e9;

/** The Carnival Triumph's tow (from `TRIUMPH_TIMES`, the rest ours). */
export const TOW_TIMES: TowTimes = {
  /** The first two tugs come into sight, and are with her. */
  arriveFrom: TRIUMPH_TIMES.tugsArrive - 50,
  arriveBy: TRIUMPH_TIMES.tugsArrive + 70,
  /** Lines across (slack), then taut as she gets way on. */
  linesOn: TRIUMPH_TIMES.towStarts - 40,
  taut: TRIUMPH_TIMES.towStarts + 60,
  snap: TRIUMPH_TIMES.lineSnaps,
  /** The new tug comes in from ahead, takes the line at `newTug`. */
  newFrom: TRIUMPH_TIMES.lineSnaps + 5,
  newTug: TRIUMPH_TIMES.newTug,
  /** The halves are hauled in by then. */
  halvesGone: TRIUMPH_TIMES.newTug + 20,
  /** The lead tug is out of sight. */
  leadGone: TRIUMPH_TIMES.approach + 60,
  approach: TRIUMPH_TIMES.approach,
  /** The side tugs come in from the harbour. */
  sidesBy: TRIUMPH_TIMES.approach + 140,
  /** The starboard tug drops back off the pier's side. */
  starboardOff: TRIUMPH_TIMES.docked - 220,
  starboardAway: TRIUMPH_TIMES.docked - 90,
  docked: TRIUMPH_TIMES.docked,
};

/**
 * The Felicity Ace's tow (`FELICITY_TOW`, her R9): two tugs come on Day 7
 * and spray her from her starboard side, the lead one (the Bear) takes a
 * long line to her bow on Day 10, the other goes along astern of her, and
 * the line is let go as she goes over. No snapped line, no harbour.
 */
export const FELICITY_TOW_TIMES: TowTimes = {
  arriveFrom: FELICITY_TOW.arriveFrom,
  arriveBy: FELICITY_TOW.arriveBy,
  linesOn: FELICITY_TOW.linesOn,
  taut: FELICITY_TOW.taut,
  snap: NEVER,
  newFrom: NEVER,
  newTug: NEVER,
  halvesGone: NEVER,
  leadGone: NEVER,
  approach: NEVER,
  sidesBy: NEVER,
  starboardOff: NEVER,
  starboardAway: NEVER,
  docked: NEVER,
  coolTo: FELICITY_TOW.coolingTo,
  noSternLine: true,
  letGo: FELICITY_TOW.letGo,
};

/** Her What if "Calm seas on the tow": the line is never let go. */
const FELICITY_CALM_TOW_TIMES: TowTimes = {
  ...FELICITY_TOW_TIMES,
  letGo: undefined,
};

/** The tow of a story: the car fire's (the Felicity Ace's, or a ship in
 *  her place), else the Carnival Triumph's. */
export function towTimesFor(
  spec: Pick<ShipSpec, "cause">,
  calmTow = false
): TowTimes {
  if (spec.cause !== "carfire") return TOW_TIMES;
  return calmTow ? FELICITY_CALM_TOW_TIMES : FELICITY_TOW_TIMES;
}

/** The lead line's length while towing, and the new tug's (m, ours). */
export const LEAD_LINE_M = 240;
export const STERN_LINE_M = 110;
/** Into the harbour the lines are shortened to these (m). */
const HARBOUR_BOW_M = 85;
const HARBOUR_STERN_M = 60;
/** How far off her side a tug lies to spray her (m, ours). */
const COOL_OFF_M = 45;
/** A line let go is hauled in over this long (shown s, ours). */
const LET_GO_S = 40;
/** Where a tug comes in from: this far out (m). */
const FAR_M = 1300;

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}
function ease(v: number): number {
  const u = clamp01(v);
  return u * u * (3 - 2 * u);
}
function ramp(t: number, a: number, b: number): number {
  return ease((t - a) / (b - a));
}

/** A level offset from her (along her heading, to port) to earth. */
function levelToEarth(
  her: BodyPose,
  along: number,
  port: number,
  out: [number, number]
): [number, number] {
  const c = Math.cos(her.yaw);
  const s = Math.sin(her.yaw);
  out[0] = her.x + c * along - s * port;
  out[1] = her.y + s * along + c * port;
  return out;
}

const tmp2: [number, number] = [0, 0];

/**
 * One tug's station at shown t, level from her (along, port, extra yaw:
 * 0 her heading, ±π/2 bow on to her side), and whether it is shown.
 * `null` when not shown.
 */
function stationOf(
  id: number,
  t: number,
  hull: TowHull,
  T: TowTimes,
  out: { along: number; port: number; yaw: number; far: number }
): boolean {
  const halfLen = (hull.bowX - hull.sternX) / 2;
  const mid = (hull.bowX + hull.sternX) / 2;
  if (id === TUG_LEAD) {
    if (t < T.arriveFrom || t > T.leadGone) return false;
    // Standing by ahead of her bow, then out on the long line.
    const line = 140 + (LEAD_LINE_M - 140) * ramp(t, T.linesOn, T.taut);
    out.along = hull.bowX + line + 12;
    out.port = 0;
    out.yaw = 0;
    // In from far ahead; after the snap it runs on and sheers off to port.
    out.far = (1 - ramp(t, T.arriveFrom, T.arriveBy)) * FAR_M;
    if (t > T.snap) {
      const k = ramp(t, T.snap, T.snap + 50);
      out.along += 70 * k + 120 * ramp(t, T.newTug, T.leadGone);
      out.port += 110 * k + 500 * ramp(t, T.newTug, T.leadGone);
      out.yaw = 0.7 * k;
    }
    if (T.letGo !== undefined && t > T.letGo) {
      // Let go: it runs on ahead, clear of her.
      const k = ramp(t, T.letGo, T.letGo + 60);
      out.along += 90 * k;
      out.port += 60 * k;
    }
    alongside(t, mid + halfLen * 0.4, hull, T, out);
    return true;
  }
  if (id === TUG_STERN) {
    if (t < T.arriveFrom) return false;
    const towing = ramp(t, T.linesOn, T.taut);
    const harbour = ramp(t, T.approach, T.approach + 180);
    const line =
      90 +
      (STERN_LINE_M - 90) * towing +
      (HARBOUR_STERN_M - STERN_LINE_M) * harbour;
    out.along = hull.sternX - line - 12;
    out.port = 0;
    out.yaw = 0;
    // In from ahead and round her, a little later than the lead.
    out.far = (1 - ramp(t, T.arriveFrom + 20, T.arriveBy + 30)) * FAR_M;
    alongside(t, mid - halfLen * 0.4, hull, T, out);
    return true;
  }
  if (id === TUG_NEW) {
    if (t < T.newFrom) return false;
    const harbour = ramp(t, T.approach, T.approach + 180);
    const line = 150 + (HARBOUR_BOW_M - 150) * harbour;
    out.along = hull.bowX + line + 12;
    out.port = -40 * (1 - ramp(t, T.newFrom, T.newTug));
    out.yaw = 0;
    out.far = (1 - ramp(t, T.newFrom, T.newTug - 5)) * FAR_M * 0.8;
    return true;
  }
  if (id === TUG_PORT) {
    if (t < T.approach) return false;
    // On her port side forward of midships, bow on to her, pushing.
    out.along = mid + halfLen * 0.35;
    out.port = hull.half + 7.5;
    out.yaw = -Math.PI / 2;
    out.far = (1 - ramp(t, T.approach, T.sidesBy)) * FAR_M * 0.7;
    return true;
  }
  if (id === TUG_STARBOARD) {
    if (t < T.approach) return false;
    // On her starboard quarter, then dropping back clear of the pier.
    const off = ramp(t, T.starboardOff, T.starboardAway);
    out.along = mid - halfLen * 0.4 - (halfLen * 0.75 + 60) * off;
    out.port = -(hull.half + 7.5) - 30 * off;
    out.yaw = (Math.PI / 2) * (1 - off);
    out.far = (1 - ramp(t, T.approach + 20, T.sidesBy + 20)) * FAR_M * 0.7;
    return true;
  }
  return false;
}

/** Spraying her (`coolTo`): the station lies off her starboard side at
 *  `along`, and eases from there to the tow's by the time it is taut. */
function alongside(
  t: number,
  along: number,
  hull: TowHull,
  T: TowTimes,
  out: { along: number; port: number }
): void {
  if (T.coolTo === undefined) return;
  const k = 1 - ramp(t, T.coolTo, T.taut);
  if (k <= 0) return;
  out.along += (along - out.along) * k;
  out.port += (-(hull.half + COOL_OFF_M) - out.port) * k;
}

const st = { along: 0, port: 0, yaw: 0, far: 0 };
const p0: [number, number] = [0, 0];
const p1: [number, number] = [0, 0];

/** A tug's earth place at t (into `out`); false when not shown. */
function tugEarth(
  id: number,
  t: number,
  her: BodyPose,
  hull: TowHull,
  T: TowTimes,
  out: [number, number]
): boolean {
  if (!stationOf(id, t, hull, T, st)) return false;
  levelToEarth(her, st.along, st.port, out);
  if (st.far > 0) {
    // From far out along the tow's way (ahead of her on her course),
    // fanned out a little to each side so they do not come in as one.
    const fan = id === TUG_STERN ? -0.35 : id === TUG_NEW ? 0.3 : 0.12;
    const a = her.yaw + fan;
    out[0] += Math.cos(a) * st.far;
    out[1] += Math.sin(a) * st.far;
  }
  return true;
}

/**
 * Where every tug is and where every line runs at shown t, with her at
 * `her` (her pose this frame) and `hull` her ends; into `out`. `T`: the
 * story's tow (`towTimesFor`; default the Carnival Triumph's).
 */
export function towStateInto(
  t: number,
  her: BodyPose,
  hull: TowHull,
  out: TowState,
  T: TowTimes = TOW_TIMES
): TowState {
  for (let id = 0; id < TUG_COUNT; id += 1) {
    const tug = out.tugs[id];
    tug.shown = tugEarth(id, t, her, hull, T, tmp2);
    if (!tug.shown) continue;
    tug.x = tmp2[0];
    tug.z = -tmp2[1];
    // Heading: along the way it moves when under way, else its station's.
    const a = tugEarth(id, t - 1, her, hull, T, p0);
    const b = tugEarth(id, t + 1, her, hull, T, p1);
    const vx = a && b ? (p1[0] - p0[0]) / 2 : 0;
    const vy = a && b ? (p1[1] - p0[1]) / 2 : 0;
    const v = Math.hypot(vx, vy);
    stationOf(id, t, hull, T, st);
    const stationYaw = her.yaw + st.yaw;
    // Faster than her own way: it is going somewhere (its heading is its
    // track's); else it keeps station (its own heading).
    const k = clamp01((v - 2.5) / 3);
    const travelYaw = Math.atan2(vy, vx);
    tug.yaw = k > 0 ? blendAngle(stationYaw, travelYaw, k) : stationYaw;
    tug.speed = v;
    tug.pushing =
      id === TUG_PORT || (id === TUG_STARBOARD && t < T.starboardOff);
  }
  // Lines (module scratch: nothing allocated per frame).
  for (let i = 0; i < MAX_LINES; i += 1) out.lineShown[i] = false;
  const bow = BOW;
  const stern = STERN;
  SHIP_P[0] = hull.bowX - 4;
  SHIP_P[2] = hull.bowZ;
  shipToThreeInto(her, SHIP_P, bow);
  SHIP_P[0] = hull.sternX + 3;
  SHIP_P[2] = hull.sternZ;
  shipToThreeInto(her, SHIP_P, stern);
  const towing = ramp(t, T.linesOn, T.taut);
  const lead = out.tugs[TUG_LEAD];
  if (lead.shown && t >= T.linesOn) {
    const hook = tugHook(lead, -1);
    if (T.letGo !== undefined && t >= T.letGo) {
      // Let go at her bow: it falls into the sea and the tug hauls it in.
      const haul = 1 - ramp(t, T.letGo, T.letGo + LET_GO_S);
      halfLine(out.lines[0], hook, bow, t - T.letGo, haul, -1);
      out.lineShown[0] = haul > 0.02;
      out.lineTension[0] = 0;
    } else if (t < T.snap) {
      catenary(out.lines[0], hook, bow, sagFor(towing, hook, bow), 0, 0);
      out.lineShown[0] = true;
      out.lineTension[0] = towing;
    } else if (t < T.halvesGone) {
      // Parted: each half whips, then hangs into the sea and is hauled in.
      const since = t - T.snap;
      const haul = 1 - ramp(t, T.newTug - 20, T.halvesGone);
      halfLine(out.lines[0], bow, hook, since, haul, 1);
      halfLine(out.lines[3], hook, bow, since, haul, -1);
      out.lineShown[0] = haul > 0.02;
      out.lineShown[3] = haul > 0.02;
      out.lineTension[0] = 0;
      out.lineTension[3] = 0;
    }
  }
  const sternTug = out.tugs[TUG_STERN];
  if (sternTug.shown && t >= T.linesOn && !T.noSternLine) {
    const hook = tugHook(sternTug, 1);
    // A steering line: never as taut as the lead's.
    const k = 0.55 * towing;
    catenary(out.lines[1], hook, stern, sagFor(k, hook, stern), 0, 0);
    out.lineShown[1] = true;
    out.lineTension[1] = k;
  }
  const fresh = out.tugs[TUG_NEW];
  if (fresh.shown && t >= T.newTug) {
    const hook = tugHook(fresh, -1);
    const k = ramp(t, T.newTug, T.newTug + 25);
    catenary(out.lines[2], hook, bow, sagFor(k, hook, bow), 0, 0);
    out.lineShown[2] = true;
    out.lineTension[2] = k;
  }
  return out;
}

/** Shortest-way blend of two angles. */
function blendAngle(a: number, b: number, k: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}

const BOW: V3 = [0, 0, 0];
const STERN: V3 = [0, 0, 0];
const SHIP_P: [number, number, number] = [0, 0, 0];
const HOOK: V3 = [0, 0, 0];
const END: V3 = [0, 0, 0];
/** A parted line's loose end, floating (m over the still water). */
const FLOAT_Y = 0.15;

/** A tug's towing hook (aft, `end` −1) or bow (`end` 1), three axes
 *  (into a shared scratch: used before the next call). */
function tugHook(tug: TugPose, end: 1 | -1): V3 {
  const r = end * 11;
  HOOK[0] = tug.x + Math.cos(tug.yaw) * r;
  HOOK[1] = 2.4;
  HOOK[2] = tug.z - Math.sin(tug.yaw) * r;
  return HOOK;
}

/** How far a line sags at its middle (m): deep when slack, little taut. */
export function sagFor(tension: number, a: V3, b: V3): number {
  const span = Math.hypot(b[0] - a[0], b[2] - a[2]);
  return span * (0.012 + 0.14 * (1 - clamp01(tension)));
}

/**
 * A hanging line from `a` to `b` (a parabola for the catenary, close for
 * these sags), never more than half a metre into the sea; with a whip
 * (a travelling wave sideways, `whip` m, `phase` rad).
 */
export function catenary(
  out: Float32Array,
  a: V3,
  b: V3,
  sag: number,
  whip: number,
  phase: number
): void {
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  const len = Math.hypot(dx, dz) || 1;
  const sx = -dz / len;
  const sz = dx / len;
  for (let i = 0; i < LINE_POINTS; i += 1) {
    const u = i / (LINE_POINTS - 1);
    const w = whip * Math.sin(u * Math.PI * 3 - phase) * Math.sin(u * Math.PI);
    out[i * 3] = a[0] + dx * u + sx * w;
    out[i * 3 + 1] = Math.max(
      -0.5,
      a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u)
    );
    out[i * 3 + 2] = a[2] + dz * u + sz * w;
  }
}

/**
 * One half of a parted line, hanging from `from` toward `toward`: it
 * whips back over a few seconds, its loose end falls into the sea, and it
 * is hauled in (`haul` 1 to 0: shorter).
 */
function halfLine(
  out: Float32Array,
  from: V3,
  toward: V3,
  since: number,
  haul: number,
  side: 1 | -1
): void {
  const back = clamp01(since / 3);
  // Its loose end: 45% of the way, recoiling to 30%, falling to the sea.
  const reach = (0.45 - 0.15 * back) * Math.max(0.05, haul);
  const end = END;
  end[0] = from[0] + (toward[0] - from[0]) * reach;
  const level = from[1] + (toward[1] - from[1]) * reach;
  // (It floats: just over the water, so the sea does not hide it.)
  end[1] = level + (FLOAT_Y - level) * back;
  end[2] = from[2] + (toward[2] - from[2]) * reach;
  const whip = side * 6 * Math.exp(-since * 0.9) * (since < 6 ? 1 : 0);
  catenary(out, from, end, 1 + 2 * back, whip, since * 9);
}
