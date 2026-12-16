import { leanFromUpright } from "../lean";
import type { ShipSpec } from "../ships/types";
import { WINTERHAVEN_DECK_Z, WINTERHAVEN_TIMES } from "../ships/winterhaven";
import { sampleTrack, type BodyPose, type SimTrack } from "../sim/track";
import { shipToEarth, type V3 } from "../walk/slope";

/**
 * The $1 Yacht's five people, her crane launch and the motorboat (her R4
 * and R5), as pure functions of the shown time and her track: so a replay,
 * a scrub or slow motion shows the same morning every time.
 *
 * Five tiny faceless people are aboard. As she tips they move to her high
 * end and jump, one by one, long before she goes under; each swims to the
 * little motorboat and stands up in it waving. Everyone is always safe,
 * and nobody jumps from a boat that stays up.
 *
 * Positions are in the sim's earth axes (x, y to port, z up, the water at
 * z = 0), a person's their feet. Who does what is ours, for fun: no real
 * person is drawn.
 */

export const DOLLAR_PEOPLE = 5;

/** Where a person is in their morning. */
export type PersonMode =
  "aboard" | "jumping" | "swimming" | "climbing" | "in-boat";

export interface PersonState {
  mode: PersonMode;
  /** Feet, earth axes (m). */
  x: number;
  y: number;
  z: number;
  /** Facing, radians about z (0 along +x, + toward port). */
  yaw: number;
  /** 0 upright, 1 lying forward (swimming). */
  lean: number;
  /** 0 arms down, 1 straight up (a jump, a wave). */
  arms: number;
  /** 0 standing, 1 knees right up (a cannonball). */
  tuck: number;
  /** 0 still, 1 waving one arm. */
  wave: number;
  /** 0..1: walking (the legs swing). */
  stride: number;
}

/** The motorboat's place: earth axes, on the water. */
export interface MotorboatState {
  x: number;
  y: number;
  yaw: number;
  /** m/s (its wake). */
  speed: number;
}

interface Walk {
  /** Ship-frame spots, each reached by walking from the one before. */
  spots: readonly V3[];
  /** When each leg sets off (s); one fewer than the spots. */
  legs: readonly number[];
}

/** One person's jump and swim, worked out once from the track. */
export interface JumpPlan {
  walk: Walk;
  jumpT: number;
  splashT: number;
  /** They reach the boat's side. */
  reachT: number;
  /** They stand in the boat: safe. */
  safeT: number;
  from: V3;
  splash: V3;
  /** The turn on the way, clear of her side. */
  via: V3;
  reach: V3;
  /** How high the jump goes over its start (m). */
  hop: number;
  tuck: number;
}

export interface DollarPeoplePlan {
  jumps: readonly JumpPlan[];
  /** The first jump, and when the last one is in the boat. */
  firstJumpT: number;
  allSafeT: number;
  /** Where the motorboat waits for them, and where it goes to watch. */
  waits: { x: number; y: number };
  watches: { x: number; y: number };
}

export type PersonMomentKind = "jump" | "splash" | "safe" | "all-safe";

export interface PersonMoment {
  t: number;
  kind: PersonMomentKind;
  /** Which person, 0 to 4 (the last one safe, for "all-safe"). */
  person: number;
  /** Earth axes, where it happens. */
  x: number;
  y: number;
}

// --- The launch (R4).

/** How high over the water she hangs when the story opens (m). */
export const LAUNCH_LIFT_M = 4.6;
/** The slings' spots along her (ship-frame x). */
export const SLING_XS = [-4.9, 3.5] as const;
/** The slings hang slack, then their far ends are let go, then they are
 *  up and away (shown s). */
export const SLINGS = { slackS: 3, dropS: 5, awayS: 13 } as const;

/**
 * How far above her floating place the crane holds her at `t` (m): down
 * gently through the pre-roll, 0 from the first second of the story on.
 */
export function launchLiftAt(t: number): number {
  if (t >= 0) return 0;
  const u = Math.min(1, -t / WINTERHAVEN_TIMES.launchS);
  // Slow off the mark and slower onto the water.
  const s = u * u * (3 - 2 * u);
  return LAUNCH_LIFT_M * (0.35 * u * u + 0.65 * s);
}

// --- The people.

const DECK = WINTERHAVEN_DECK_Z;
/** Their spots as the story opens (her shape: `WINTERHAVEN_SPOTS`). */
export const PEOPLE_START: readonly V3[] = [
  [-9.4, -1.2, DECK + 0.05],
  [-3.4, -0.7, DECK],
  [-4.6, 0.6, DECK],
  [-0.75, -0.85, 4.46],
  [6.2, -0.6, 2.52],
];

/** A walk along her deck (m/s, shown), a jump's speed out, a swim. */
const WALK_MS = 1.1;
const SWIM_MS = 1.7;
const GRAVITY = 9.81;
/** Their feet's depth as they swim (head and shoulders out). */
const SWIM_DEPTH = 1.32;
/** The dunk after a splash: how long and how deep (feet). */
const DUNK_S = 1.1;
const CLIMB_S = 1.6;
/** The last jump comes at least this long before she goes under. */
const LAST_JUMP_BEFORE_S = 34;
/** Her tilt for the first jump and for the rest (degrees). */
const FIRST_JUMP_DEG = 6;
const REST_JUMP_DEG = 11.5;
/** The others follow at these times after the first of them (s). */
const REST_STEPS = [0, 4, 8, 14] as const;
/** Where they wait on the after deck, and how wet their feet may get (m
 *  over the lake). */
const AFTER_DECK: readonly V3[] = [
  [-4.0, -1.72, DECK],
  [-3.2, -1.72, DECK],
  [-1.7, -1.72, DECK],
];
const WET_FEET_Z = -0.05;

/** The motorboat's floor and places in it (along, across, m). */
export const MOTORBOAT = { lengthM: 6.2, beamM: 2.3, floorZ: 0.22 } as const;
const BOAT_PLACES: readonly (readonly [number, number])[] = [
  [1.5, 0.05],
  [0.45, 0.6],
  [0.4, -0.62],
  [-0.75, 0.62],
  [-0.8, -0.6],
];
/** The driver sits by the motor. */
export const DRIVER_PLACE = [-2.1, 0.05] as const;

/** Her tilt for a jump: her trim, or half her lean. */
function tiltDeg(f: { trimDeg: number; listDeg: number }): number {
  return Math.max(Math.abs(f.trimDeg), leanFromUpright(f.listDeg) / 2);
}

function lerp(a: number, b: number, u: number): number {
  return a + (b - a) * u;
}

function clamp01(u: number): number {
  return u < 0 ? 0 : u > 1 ? 1 : u;
}

function smooth(u: number): number {
  const c = clamp01(u);
  return c * c * (3 - 2 * c);
}

function distance2(a: readonly number[], b: readonly number[]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/**
 * Where each goes and jumps from, for her bow in the air (`high` 1) or her
 * stern (−1). Person 3 cannonballs off the flybridge first; 0, 1 and 2
 * gather on the after deck's high side and go over the rail; 4 is last,
 * off the end that is up.
 */
function walksFor(high: 1 | -1, jumps: readonly number[]): Walk[] {
  const gather = jumps[0] - 26;
  if (high > 0)
    return [
      {
        spots: [
          PEOPLE_START[0],
          [-8.0, 0.2, DECK + 0.05],
          [-6.5, 0.5, DECK + 0.05],
          [-4.7, 0.9, DECK],
          [-4.0, -1.72, DECK],
        ],
        legs: [gather - 6, gather - 3, gather, jumps[0] - 3.5],
      },
      {
        spots: [PEOPLE_START[1], [-3.5, 0.5, DECK], [-3.2, -1.72, DECK]],
        legs: [gather + 2, jumps[1] - 3.5],
      },
      {
        spots: [PEOPLE_START[2], [-2.5, 1.35, DECK], [-1.7, -1.72, DECK]],
        legs: [gather + 4, jumps[2] - 4.5],
      },
      { spots: [PEOPLE_START[3]], legs: [] },
      {
        spots: [PEOPLE_START[4], [7.6, 0.05, 2.66]],
        legs: [jumps[0] - 10],
      },
    ];
  return [
    {
      spots: [PEOPLE_START[0], [-8.0, 0.2, DECK + 0.05], [-7.2, -1.75, 2.18]],
      legs: [gather, jumps[0] - 3.5],
    },
    {
      spots: [PEOPLE_START[1], [-4.8, 0.6, DECK], [-5.0, -1.72, DECK]],
      legs: [gather + 2, jumps[1] - 3.5],
    },
    {
      spots: [PEOPLE_START[2], [-3.4, -1.72, DECK]],
      legs: [jumps[2] - 4],
    },
    { spots: [PEOPLE_START[3]], legs: [] },
    {
      // Aft along her side from the bow, up to the platform in the air.
      spots: [
        PEOPLE_START[4],
        [4.6, -1.95, DECK],
        [-1.4, -1.95, DECK],
        [-7.4, 0, DECK + 0.05],
        [-9.5, 0.1, DECK + 0.05],
      ],
      legs: [gather - 8, gather - 4, gather + 3, jumps[0] - 4],
    },
  ];
}

/** The way each jumps: out from her (ship frame), how far, how high. */
const LEAPS: readonly {
  out: (high: 1 | -1) => readonly [number, number];
  hop: number;
  tuck: number;
}[] = [
  { out: () => [-0.5, -2.7], hop: 1.15, tuck: 0.2 },
  { out: () => [0.3, -2.9], hop: 1.15, tuck: 0.05 },
  { out: () => [0.5, -2.7], hop: 1.15, tuck: 0.35 },
  // The cannonball, off the flybridge.
  { out: () => [-0.4, -4.4], hop: 1.5, tuck: 1 },
  // Off the end that is up, out ahead of her (or astern).
  { out: (high) => [high * 3.2, -1.6], hop: 0.7, tuck: 0 },
];

/** Seconds a jump takes from height `h` to the water, `hop` m up first. */
function flightS(h: number, hop: number): number {
  return (
    Math.sqrt((2 * hop) / GRAVITY) +
    Math.sqrt((2 * (hop + Math.max(0, h))) / GRAVITY)
  );
}

/**
 * Who jumps when, where they come down and how they get to the motorboat:
 * from a finished track of her own sinking. Null when nobody needs to (she
 * stays up, or her leaks are plugged), when another ship is having her
 * morning, or before the run is computed.
 */
export function dollarPeoplePlan(
  track: SimTrack | null,
  ship: Pick<ShipSpec, "id" | "cause">
): DollarPeoplePlan | null {
  if (!track || ship.id !== "winterhaven" || ship.cause !== "leaky")
    return null;
  const { frames, sankAtT } = track;
  if (track.outcome === "floated" || sankAtT === null) return null;
  const first = (deg: number) =>
    frames.find((f) => f.t > 0 && tiltDeg(f) >= deg)?.t;
  const last = sankAtT - LAST_JUMP_BEFORE_S;
  const span = REST_STEPS[REST_STEPS.length - 1];
  // Each of them waiting on the after deck is off before the lake is over
  // their own spot (leaks in several places take her down in a hurry).
  const dry = AFTER_DECK.map((p, k) => {
    const wet = frames.find(
      (f) => f.t > 0 && shipToEarth(f.bodies[0], p)[2] < WET_FEET_Z
    );
    return (wet?.t ?? Infinity) - REST_STEPS[k];
  });
  const rest = Math.min(first(REST_JUMP_DEG) ?? Infinity, last - span, ...dry);
  const opener = Math.min(first(FIRST_JUMP_DEG) ?? Infinity, rest - 8);
  if (opener < 10) return null;
  const restJumps = REST_STEPS.map((s) => rest + s);
  const high: 1 | -1 =
    sampleTrack(track, rest + span).trimDeg > 0 &&
    sampleTrack(track, rest).trimDeg > 0
      ? -1
      : 1;
  const walks = walksFor(high, restJumps);
  const times = [
    restJumps[0],
    restJumps[1],
    restJumps[2],
    opener,
    restJumps[3],
  ];
  // The motorboat waits off her starboard bow, its side to her.
  const met = sampleTrack(track, opener).bodies[0];
  const waits = { x: met.x + 7, y: met.y - 8.8 };
  const jumps = walks.map((walk, i): JumpPlan => {
    const jumpT = times[i];
    const leap = LEAPS[i];
    const pose = sampleTrack(track, jumpT).bodies[0];
    const from = shipToEarth(pose, walk.spots[walk.spots.length - 1]);
    const [ox, oy] = leap.out(high);
    const c = Math.cos(pose.yaw);
    const s = Math.sin(pose.yaw);
    const splash: V3 = [
      from[0] + c * ox - s * oy,
      from[1] + s * ox + c * oy,
      0,
    ];
    const splashT = jumpT + flightS(from[2], leap.hop);
    // Out from her side first (5 m off her middle line), then to the boat.
    const rel = Math.min(
      -5,
      -s * (splash[0] - pose.x) + c * (splash[1] - pose.y)
    );
    const along = c * (splash[0] - pose.x) + s * (splash[1] - pose.y);
    const via: V3 = [
      pose.x + c * along - s * rel,
      pose.y + s * along + c * rel,
      0,
    ];
    const place = BOAT_PLACES[i];
    // The boat lies with its bow aft along her: its near side is to port
    // of it (toward her).
    const side = splash[0] < waits.x ? 1 : -1;
    const reach: V3 = [
      waits.x + side * -Math.min(2.2, 0.8 + Math.abs(place[0])),
      waits.y + MOTORBOAT.beamM / 2 + 0.35,
      0,
    ];
    const swim = distance2(splash, via) + distance2(via, reach);
    const reachT = splashT + DUNK_S + swim / SWIM_MS;
    return {
      walk,
      jumpT,
      splashT,
      reachT,
      safeT: reachT + CLIMB_S,
      from,
      splash,
      via,
      reach,
      hop: leap.hop,
      tuck: leap.tuck,
    };
  });
  const gone = sampleTrack(track, sankAtT).bodies[0];
  return {
    jumps,
    firstJumpT: Math.min(...jumps.map((j) => j.jumpT)),
    allSafeT: Math.max(...jumps.map((j) => j.safeT)),
    waits,
    watches: { x: gone.x + 8.5, y: gone.y - 10.5 },
  };
}

/** How many of the five are safe: in the motorboat, or never needing it. */
export function safeCountAt(plan: DollarPeoplePlan | null, t: number): number {
  if (!plan) return DOLLAR_PEOPLE;
  let n = 0;
  for (const j of plan.jumps) if (t >= j.safeT) n += 1;
  return n;
}

/** Each jump, splash and climb into the boat, in time order. */
export function peopleMoments(plan: DollarPeoplePlan | null): PersonMoment[] {
  if (!plan) return [];
  const out: PersonMoment[] = [];
  plan.jumps.forEach((j, person) => {
    out.push({
      t: j.jumpT,
      kind: "jump",
      person,
      x: j.from[0],
      y: j.from[1],
    });
    out.push({
      t: j.splashT,
      kind: "splash",
      person,
      x: j.splash[0],
      y: j.splash[1],
    });
    out.push({
      t: j.safeT,
      kind: "safe",
      person,
      x: plan.waits.x,
      y: plan.waits.y,
    });
    if (j.safeT === plan.allSafeT)
      out.push({
        t: j.safeT,
        kind: "all-safe",
        person,
        x: plan.waits.x,
        y: plan.waits.y,
      });
  });
  return out.sort((a, b) => a.t - b.t);
}

export function createPerson(): PersonState {
  return {
    mode: "aboard",
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    lean: 0,
    arms: 0,
    tuck: 0,
    wave: 0,
    stride: 0,
  };
}

const boatScratch: MotorboatState = { x: 0, y: 0, yaw: 0, speed: 0 };
const spotScratch: V3 = [0, 0, 0];
const earthScratch: V3 = [0, 0, 0];

/** A place in the motorboat (along, across) in earth axes. */
export function boatPlace(
  boat: MotorboatState,
  along: number,
  across: number,
  out: V3 = [0, 0, 0]
): V3 {
  const c = Math.cos(boat.yaw);
  const s = Math.sin(boat.yaw);
  out[0] = boat.x + c * along - s * across;
  out[1] = boat.y + s * along + c * across;
  out[2] = MOTORBOAT.floorZ;
  return out;
}

/** Person `i` aboard her at `t`: their ship-frame spot, and how fast they
 *  walk (0..1) and which way (ship-frame yaw). */
function aboardAt(
  walk: Walk | null,
  i: number,
  t: number,
  out: V3
): { stride: number; yaw: number } {
  const start = walk ? walk.spots[0] : PEOPLE_START[i];
  out[0] = start[0];
  out[1] = start[1];
  out[2] = start[2];
  let yaw = [2.6, -0.9, 0.7, 2.2, 0.2][i];
  if (!walk) return { stride: 0, yaw };
  let stride = 0;
  for (let k = 0; k < walk.legs.length; k += 1) {
    if (t < walk.legs[k]) break;
    const a = walk.spots[k];
    const b = walk.spots[k + 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const u = clamp01(((t - walk.legs[k]) * WALK_MS) / Math.max(len, 1e-3));
    out[0] = lerp(a[0], b[0], u);
    out[1] = lerp(a[1], b[1], u);
    out[2] = lerp(a[2], b[2], u);
    stride = u < 1 ? 1 : 0;
    yaw = Math.atan2(b[1] - a[1], b[0] - a[0]);
  }
  return { stride, yaw };
}

/**
 * Person `i` (0 to 4) at `t`, written into `out`. `pose` is her pose now
 * (with the launch's lift in it, as drawn).
 */
export function personAt(
  plan: DollarPeoplePlan | null,
  pose: BodyPose,
  i: number,
  t: number,
  out: PersonState
): PersonState {
  const j = plan ? plan.jumps[i] : null;
  out.lean = 0;
  out.arms = 0;
  out.tuck = 0;
  out.wave = 0;
  out.stride = 0;
  if (!plan || !j || t < j.jumpT) {
    const w = aboardAt(j ? j.walk : null, i, t, spotScratch);
    const p = shipToEarth(pose, spotScratch, earthScratch);
    out.mode = "aboard";
    out.x = p[0];
    out.y = p[1];
    out.z = p[2];
    out.yaw = pose.yaw + w.yaw;
    out.stride = w.stride;
    // Hooray! as she touches the water; arms up again just before a jump.
    const hooray = smooth((t + 1) / 1.5) * (1 - smooth((t - 9 - i) / 2));
    const ready = j ? smooth((t - j.jumpT + 0.8) / 0.8) : 0;
    out.arms = Math.max(0.9 * hooray * (i % 2 === 0 ? 1 : 0.2), ready * 0.8);
    out.wave = j
      ? hooray * (i % 2 === 0 ? 0 : 1)
      : t < 0 || i === 1 || i === 4
        ? 1
        : hooray;
    return out;
  }
  if (t < j.splashT) {
    const s = t - j.jumpT;
    const up = Math.sqrt(2 * GRAVITY * j.hop);
    const u = s / (j.splashT - j.jumpT);
    out.mode = "jumping";
    out.x = lerp(j.from[0], j.splash[0], u);
    out.y = lerp(j.from[1], j.splash[1], u);
    out.z = Math.max(0, j.from[2] + up * s - 0.5 * GRAVITY * s * s);
    out.yaw = Math.atan2(j.splash[1] - j.from[1], j.splash[0] - j.from[0]);
    out.arms = 1 - j.tuck;
    out.tuck = j.tuck * smooth(u * 4);
    return out;
  }
  if (t < j.reachT) {
    const s = t - j.splashT;
    out.mode = "swimming";
    out.yaw = Math.atan2(j.via[1] - j.splash[1], j.via[0] - j.splash[0]);
    if (s < DUNK_S) {
      // Down a little way and straight back up.
      const u = s / DUNK_S;
      out.x = j.splash[0];
      out.y = j.splash[1];
      out.z = -SWIM_DEPTH * smooth(u * 3) - 0.75 * Math.sin(Math.PI * u);
      out.arms = 0.7 * (1 - u);
      return out;
    }
    const gone = (s - DUNK_S) * SWIM_MS;
    const legA = distance2(j.splash, j.via);
    const legB = distance2(j.via, j.reach);
    const onA = gone < legA;
    const a = onA ? j.splash : j.via;
    const b = onA ? j.via : j.reach;
    const u = clamp01(
      onA ? gone / Math.max(legA, 1e-3) : (gone - legA) / Math.max(legB, 1e-3)
    );
    out.x = lerp(a[0], b[0], u);
    out.y = lerp(a[1], b[1], u);
    if (distance2(a, b) > 0.05) out.yaw = Math.atan2(b[1] - a[1], b[0] - a[0]);
    // Laid forward as they swim, upright at either end.
    const lie = Math.min(
      smooth((s - DUNK_S) / 0.8),
      smooth((j.reachT - t) / 1)
    );
    out.lean = lie;
    out.z = lerp(-SWIM_DEPTH, -0.42, lie);
    out.stride = 1;
    return out;
  }
  const boat = motorboatAt(plan, t, boatScratch);
  const place = BOAT_PLACES[i];
  const p = boatPlace(boat, place[0], place[1], earthScratch);
  if (t < j.safeT) {
    const u = (t - j.reachT) / CLIMB_S;
    out.mode = "climbing";
    out.x = lerp(j.reach[0], p[0], smooth(u));
    out.y = lerp(j.reach[1], p[1], smooth(u));
    out.z =
      lerp(-SWIM_DEPTH, p[2], smooth(u * 1.4)) + 0.35 * Math.sin(u * Math.PI);
    out.yaw = Math.atan2(p[1] - j.reach[1], p[0] - j.reach[0]);
    out.arms = 0.6 * (1 - u);
    out.tuck = 0.5 * Math.sin(u * Math.PI);
    return out;
  }
  out.mode = "in-boat";
  out.x = p[0];
  out.y = p[1];
  out.z = p[2];
  // Turned to watch her, waving.
  out.yaw = Math.atan2(pose.y - p[1], pose.x - p[0]);
  out.wave = 1;
  return out;
}

// --- The motorboat.

/** Its turn round the lake as she settles: (x, y) earth axes, shown s. */
const JOYRIDE: readonly (readonly [number, number])[] = [
  [34, -15],
  [12, -13],
  [-12, -14],
  [-28, -21],
  [-29, -32],
  [-14, -38],
  [8, -36],
  [22, -27],
  [22, -15],
];
const JOYRIDE_FROM_S = 3;
const JOYRIDE_MS = 3.2;
const MOVE_MS = 2.2;

/** A point on a smooth curve through `pts` (Catmull-Rom), u in 0..n−1. */
function curveAt(
  pts: readonly (readonly [number, number])[],
  u: number,
  out: [number, number]
): void {
  const n = pts.length - 1;
  const k = Math.min(n - 1, Math.max(0, Math.floor(u)));
  const f = u - k;
  const p0 = pts[Math.max(0, k - 1)];
  const p1 = pts[k];
  const p2 = pts[k + 1];
  const p3 = pts[Math.min(n, k + 2)];
  for (let a = 0; a < 2; a += 1)
    out[a] =
      0.5 *
      (2 * p1[a] +
        (p2[a] - p0[a]) * f +
        (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * f * f +
        (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * f * f * f);
}

/** A boat's way along a curve: the distance at each of many steps. */
interface Route {
  pts: readonly (readonly [number, number])[];
  /** Distance run at each step (m), `STEPS` a leg. */
  run: Float32Array;
  length: number;
}
const STEPS = 12;

function routeOf(pts: readonly (readonly [number, number])[]): Route {
  const n = (pts.length - 1) * STEPS;
  const run = new Float32Array(n + 1);
  const a: [number, number] = [0, 0];
  const b: [number, number] = [pts[0][0], pts[0][1]];
  for (let i = 1; i <= n; i += 1) {
    curveAt(pts, i / STEPS, a);
    run[i] = run[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1]);
    b[0] = a[0];
    b[1] = a[1];
  }
  return { pts, run, length: run[n] };
}

/** The curve's u at `d` metres along it. */
function routeU(route: Route, d: number): number {
  const { run } = route;
  const n = run.length - 1;
  if (d <= 0) return 0;
  if (d >= route.length) return n / STEPS;
  let lo = 0;
  let hi = n;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (run[mid] <= d) lo = mid;
    else hi = mid;
  }
  const f = (d - run[lo]) / Math.max(1e-6, run[hi] - run[lo]);
  return (lo + f) / STEPS;
}

/** Distance run `s` seconds after setting off, easing away and to rest. */
function easedRun(length: number, ms: number, s: number): [number, number] {
  const total = (length / ms) * 1.25;
  const u = clamp01(s / total);
  const speed = u <= 0 || u >= 1 ? 0 : (6 * u * (1 - u) * length) / total;
  return [length * u * u * (3 - 2 * u), speed];
}

const routes = new WeakMap<DollarPeoplePlan, { out: Route; watch: Route }>();
const idleRoute = routeOf([...JOYRIDE, [12, -10.5], [8, -10.2]]);

function routesOf(plan: DollarPeoplePlan): { out: Route; watch: Route } {
  let r = routes.get(plan);
  if (!r) {
    const { waits, watches } = plan;
    r = {
      out: routeOf([
        ...JOYRIDE,
        [waits.x + 6, waits.y - 0.6],
        [waits.x, waits.y],
      ]),
      watch: routeOf([
        [waits.x, waits.y],
        [waits.x - 4, waits.y - 1.4],
        [(waits.x + watches.x) / 2 - 2, Math.min(waits.y, watches.y) - 2.4],
        [watches.x + 1.5, watches.y - 1.6],
        [watches.x - 1, watches.y],
      ]),
    };
    routes.set(plan, r);
  }
  return r;
}

const pointA: [number, number] = [0, 0];
const pointB: [number, number] = [0, 0];

/**
 * The motorboat at `t`: a turn round the lake while she settles, then off
 * her starboard bow to pick everyone up, then round to watch the bubbles.
 * A boat nobody needs (no plan) ends its turn off her starboard bow too.
 */
export function motorboatAt(
  plan: DollarPeoplePlan | null,
  t: number,
  out: MotorboatState
): MotorboatState {
  const both = plan ? routesOf(plan) : null;
  const toWatch = plan ? plan.allSafeT + 2 : Infinity;
  const route = both ? (t >= toWatch ? both.watch : both.out) : idleRoute;
  const ms = t >= toWatch ? MOVE_MS : JOYRIDE_MS;
  const from = t >= toWatch ? toWatch : JOYRIDE_FROM_S;
  const [d, speed] = easedRun(route.length, ms, t - from);
  // Its heading: from a little astern to a little ahead along the way.
  const ends = route.length;
  curveAt(route.pts, routeU(route, Math.min(d, ends - 0.6) - 0.3), pointA);
  curveAt(route.pts, routeU(route, Math.max(0.6, d + 0.3)), pointB);
  out.yaw = Math.atan2(pointB[1] - pointA[1], pointB[0] - pointA[0]);
  curveAt(route.pts, routeU(route, d), pointA);
  out.x = pointA[0];
  out.y = pointA[1];
  out.speed = speed;
  return out;
}
