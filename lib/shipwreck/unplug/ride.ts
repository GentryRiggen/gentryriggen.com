import { dice } from "./finds";

/**
 * Ride the drain (1.97): down the plug hole with the ship, round every bend
 * and one whole loop, to the tap at the other end. Pure: a course from a
 * seed, and a run along it by seconds. Lengths are the pipe's own.
 *
 * A place on the pipe's wall is `s` along it and `a` round it: 0 is the
 * bottom, right is positive, and half a turn is the ceiling.
 */
export type V3 = [number, number, number];

export interface Course {
  /** The middle of the pipe every `STEP`, and which way is ahead and up. */
  at: V3[];
  ahead: V3[];
  up: V3[];
  /** How hard it bends to the right there. */
  bend: number[];
  length: number;
  /** Where the loop starts and ends. */
  loop: [number, number];
  things: RideThing[];
}

export type RideThingKind = "duck" | "gold" | "hair" | "soap";
export interface RideThing {
  kind: RideThingKind;
  s: number;
  a: number;
}

export const PIPE_R = 16;
export const STEP = 6;
/** The four stretches: white tiles, the gunky bit, the glass, the chrome. */
export const STRETCHES = [620, 1420, 2420] as const;
export const COURSE_L = 3100;
/** Clear pipe before the first thing and after the last. */
const LEAD_IN = 170;
const LEAD_OUT = 170;
/** How far the way out of the loop is from the way in. */
const SLIDE = 58;
export const GOLD_WORTH = 10;

const TURN = Math.PI * 2;
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (v: V3): V3 => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const along = (a: V3, b: V3, k: number): V3 => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k,
];

/** One try at a pipe: it may run through itself. */
function lay(roll: () => number): Omit<Course, "things" | "length"> {
  const n = Math.ceil((COURSE_L + 240) / STEP);
  const yaw = new Array<number>(n).fill(0);
  const pitch = new Array<number>(n).fill(0);
  const loopFrom = 1660 + Math.floor(roll() * 200);
  const loopL = 450;
  const side = roll() < 0.5 ? -1 : 1;
  const isNearLoop = (s: number) =>
    s > loopFrom - 110 && s < loopFrom + loopL + 110;
  let way = side;
  for (let s = 60; s < COURSE_L - 170;) {
    const long = 130 + 150 * roll();
    way = roll() < 0.75 ? -way : way;
    const y = way * (0.0055 + 0.0055 * roll());
    // Down more than up: it is a drain.
    const p = -0.0035 + 0.0065 * roll() * (roll() < 0.4 ? 1 : -0.6);
    for (let d = 0; d < long; d += STEP) {
      const i = Math.floor((s + d) / STEP);
      if (i >= n || isNearLoop(i * STEP)) continue;
      const hump = Math.sin((Math.PI * d) / long);
      yaw[i] = y * hump;
      pitch[i] = p * hump;
    }
    s += long;
  }
  for (let d = 0; d < loopL; d += STEP) {
    const i = Math.floor((loopFrom + d) / STEP);
    const hump = Math.sin((Math.PI * d) / loopL);
    pitch[i] = ((TURN * Math.PI) / 2 / loopL) * hump;
  }
  const at: V3[] = [];
  const ahead: V3[] = [];
  const up: V3[] = [];
  let p: V3 = [0, 0, 0];
  let f: V3 = unit([1, -0.35, 0]);
  let u: V3 = unit(cross(cross(f, [0, 1, 0]), f));
  let across: V3 = [0, 0, 0];
  for (let i = 0; i < n; i += 1) {
    at.push(p);
    ahead.push(f);
    up.push(u);
    const r = cross(f, u);
    const f1 = along(along(f, r, yaw[i] * STEP), u, pitch[i] * STEP);
    const u1 = along(u, f, -pitch[i] * STEP);
    f = unit(f1);
    u = unit(along(u1, f, -(u1[0] * f[0] + u1[1] * f[1] + u1[2] * f[2])));
    p = along(p, f, STEP);
    // The loop slides sideways, so the way out misses the way in.
    const d = i * STEP - loopFrom;
    if (d < 0) across = r;
    else if (d < loopL)
      p = along(
        p,
        across,
        ((side * SLIDE * STEP) / loopL) * (1 - Math.cos((TURN * d) / loopL))
      );
  }
  return { at, ahead, up, bend: yaw, loop: [loopFrom, loopFrom + loopL] };
}

/** How near the pipe comes to another stretch of itself. */
export function clearanceOf(at: readonly V3[]): number {
  let least = Infinity;
  const apart = Math.ceil((PIPE_R * 5) / STEP);
  for (let i = 0; i < at.length; i += 2)
    for (let j = i + apart; j < at.length; j += 2)
      least = Math.min(
        least,
        Math.hypot(
          at[i][0] - at[j][0],
          at[i][1] - at[j][1],
          at[i][2] - at[j][2]
        )
      );
  return least;
}

function fillPipe(roll: () => number, loop: Course["loop"]): RideThing[] {
  const things: RideThing[] = [];
  const put = (kind: RideThingKind, s: number, a: number) =>
    things.push({ kind, s, a });
  let s = LEAD_IN;
  let last = -1;
  let golds = 0;
  while (s < COURSE_L - LEAD_OUT - 130) {
    const inLoop = s > loop[0] - 60 && s < loop[1];
    let kind = Math.floor(roll() * 5);
    if (kind === last) kind = (kind + 1) % 5;
    // The first are only ducks, and so is the loop.
    if (s < 330 || inLoop) kind = s < 330 ? 0 : 1;
    last = kind;
    const a = (roll() - 0.5) * 3.4;
    if (kind === 0) {
      for (let i = 0; i < 5; i += 1) put("duck", s + i * 13, a);
      s += 65;
    } else if (kind === 1) {
      const to = -a * (0.6 + 0.6 * roll());
      for (let i = 0; i < 8; i += 1)
        put("duck", s + i * 13, a + ((to - a) * i) / 7);
      s += 104;
    } else if (kind === 2) {
      // Hair on both sides, and ducks through the gap.
      for (const off of [-1.15, 1.15]) put("hair", s + 26, a * 0.7 + off);
      for (let i = 0; i < 4; i += 1) put("duck", s + 8 + i * 13, a * 0.7);
      s += 70;
    } else if (kind === 3) {
      put("soap", s, a);
      for (let i = 0; i < 6; i += 1) put("duck", s + 40 + i * 17, a);
      s += 150;
    } else {
      // Up the wall and on to the ceiling, for the golden one.
      const way = roll() < 0.5 ? -1 : 1;
      for (let i = 0; i < 9; i += 1)
        put("duck", s + i * 13, way * (0.4 + (2.4 * i) / 8));
      put("gold", s + 130, way * Math.PI);
      golds += 1;
      s += 150;
    }
    s += 45 + 25 * roll();
  }
  if (golds === 0) put("gold", COURSE_L - LEAD_OUT - 20, Math.PI);
  return things.sort((p, q) => p.s - q.s);
}

export function newCourse(seed: number): Course {
  const roll = dice(seed);
  let pipe = lay(roll);
  let room = clearanceOf(pipe.at);
  for (let i = 0; i < 40 && room < PIPE_R * 2.4; i += 1) {
    const next = lay(roll);
    const more = clearanceOf(next.at);
    if (more > room) {
      pipe = next;
      room = more;
    }
  }
  return { ...pipe, length: COURSE_L, things: fillPipe(roll, pipe.loop) };
}

export type RideEvent =
  | "duck"
  | "gold"
  | "splat"
  | "soap"
  | "spin"
  | "gunk"
  | "glass"
  | "loop"
  | "tap"
  | "bonk";

export interface Ride {
  course: Course;
  s: number;
  /** How fast she goes along, and round. */
  v: number;
  a: number;
  w: number;
  ducks: number;
  splats: number;
  /** Times all the way round. */
  spins: number;
  /** Ducks in a row with no splat: the squeaks go up. */
  row: number;
  /** Seconds of soap left, and since the last splat. */
  zoom: number;
  sinceSplat: number;
  /** Things gone by index: when (`t`) they were had. */
  had: Map<number, number>;
  /** The next thing to look at. */
  next: number;
  t: number;
  isDone: boolean;
}

export const CRUISE = 96;
const ZOOM = 165;
const HIT_S: Readonly<Record<RideThingKind, number>> = {
  duck: 5,
  gold: 6,
  hair: 4,
  soap: 6,
};
/** How near round the wall counts: kind to small hands. */
const HIT_A: Readonly<Record<RideThingKind, number>> = {
  duck: 0.52,
  gold: 0.75,
  hair: 0.34,
  soap: 0.6,
};

export const newRide = (seed: number): Ride => ({
  course: newCourse(seed),
  s: 24,
  v: 50,
  a: 0,
  w: 0,
  ducks: 0,
  splats: 0,
  spins: 0,
  row: 0,
  zoom: 0,
  sinceSplat: 99,
  had: new Map(),
  next: 0,
  t: 0,
  isDone: false,
});

/** The short way round. */
export const near = (a: number): number => {
  const d = ((a % TURN) + TURN) % TURN;
  return d > Math.PI ? d - TURN : d;
};

/** `steer`: -1 left, 1 right. */
export function stepRide(ride: Ride, dt: number, steer: number): RideEvent[] {
  if (ride.isDone) return [];
  const { course } = ride;
  const events: RideEvent[] = [];
  ride.t += dt;
  ride.zoom = Math.max(0, ride.zoom - dt);
  ride.sinceSplat += dt;
  const isEnding = ride.s > course.length - 110;
  const want = ride.zoom > 0 ? ZOOM : CRUISE;
  ride.v += (want - ride.v) * (1 - Math.exp(-dt * 1.7));
  const s0 = ride.s;
  ride.s += ride.v * dt;

  const push = isEnding ? 0 : Math.max(-1, Math.min(1, steer));
  const bend =
    course.bend[
      Math.min(course.bend.length - 1, Math.max(0, Math.floor(ride.s / STEP)))
    ];
  // Water runs to the bottom, bends throw her out, and she can go all round.
  const down = (isEnding ? 14 : 5.2) * Math.sin(ride.a);
  const out = 0.022 * ride.v * ride.v * bend * Math.cos(ride.a);
  ride.w += (push * 13.5 - down - out - ride.w * 2.9) * dt;
  const a0 = ride.a;
  ride.a += ride.w * dt;
  const over = (a: number) => Math.floor((a + Math.PI) / TURN);
  if (over(a0) !== over(ride.a)) {
    ride.spins += 1;
    events.push("spin");
  }

  const passes = (at: number) => s0 < at && ride.s >= at;
  if (passes(STRETCHES[0])) events.push("gunk");
  if (passes(STRETCHES[1])) events.push("glass");
  if (passes(STRETCHES[2])) events.push("tap");
  if (passes(course.loop[0] - 90)) events.push("loop");

  while (
    ride.next < course.things.length &&
    course.things[ride.next].s < ride.s - 12
  )
    ride.next += 1;
  for (let i = ride.next; i < course.things.length; i += 1) {
    const it = course.things[i];
    if (it.s > ride.s + 12) break;
    if (ride.had.has(i)) continue;
    const isBy = it.s >= s0 - HIT_S[it.kind] && it.s <= ride.s + HIT_S[it.kind];
    if (!isBy || Math.abs(near(it.a - ride.a)) > HIT_A[it.kind]) continue;
    ride.had.set(i, ride.t);
    if (it.kind === "duck") {
      ride.ducks += 1;
      ride.row += 1;
      events.push("duck");
    } else if (it.kind === "gold") {
      ride.ducks += GOLD_WORTH;
      events.push("gold");
    } else if (it.kind === "soap") {
      ride.zoom = 1.5;
      events.push("soap");
    } else {
      // Never the end of the ride: only yuck.
      ride.splats += 1;
      ride.row = 0;
      ride.v *= 0.42;
      ride.zoom = 0;
      ride.sinceSplat = 0;
      events.push("splat");
    }
  }
  if (ride.s >= course.length) {
    ride.s = course.length;
    ride.v = 0;
    ride.w = 0;
    ride.isDone = true;
    events.push("bonk");
  }
  return events;
}
