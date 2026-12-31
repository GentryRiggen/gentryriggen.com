import { STEP } from "./drive";
import type { ToyId } from "./cars";
import { clamp } from "./math";
import { TOYS } from "./toys";

/**
 * Things to knock over. Each is a box that flies, bounces, tumbles and comes
 * to rest on a side; asleep until something hits it, so a sea bed full of
 * them costs nothing. Dominoes fall by the clock, one into the next.
 */
export type SetKind =
  | "pile"
  | "lanes"
  | "dominoes"
  | "goal"
  | "scatter"
  | "rain"
  /** Whatever a wonky car threw away: left where it falls. */
  | "flung";

export interface ToyPut {
  toy: ToyId;
  x: number;
  /** Of its foot, over the ground. */
  up: number;
  z: number;
  yaw: number;
}
export interface ToySet {
  kind: SetKind;
  x: number;
  z: number;
  /** Everything in it stands within this. */
  r: number;
  yaw: number;
  toys: readonly ToyPut[];
}

export interface Toy {
  id: ToyId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** How it is turned, and how fast it is turning. */
  q: [number, number, number, number];
  wx: number;
  wy: number;
  wz: number;
  isAwake: boolean;
  /** Touched since it was put there. */
  isMoved: boolean;
  still: number;
  /** A domino: how far over it is (radians), or -1 while it stands. */
  fall: number;
  /** Drawn this many times its size: smaller while it is stuck to a car. */
  size?: number;
  home: { x: number; y: number; z: number; yaw: number };
}
export interface LiveSet {
  plan: ToySet;
  toys: Toy[];
  /** Seconds since it was first hit, or -1. */
  t: number;
  isTold: boolean;
  /** How many dominoes have gone. */
  down: number;
  /** All of them, while a magnet has some. */
  all?: readonly Toy[];
}

export type ToyEvent =
  | { kind: "knock"; toy: ToyId; hard: number; x: number; y: number; z: number }
  | { kind: "topple"; n: number; x: number; z: number }
  | {
      kind: "score";
      what: "pins" | "goal" | "dominoes" | "pile";
      n: number;
      of: number;
      x: number;
      z: number;
    };

/** Whatever pushes them: the player, and anybody else about. */
export interface Pusher {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** How far round its middle it reaches. */
  r: number;
  /** 1 is the buggy. */
  heavy: number;
}

const G = 52;
const half = (id: ToyId) => {
  const t = TOYS[id];
  return [t.long / 2, t.high / 2, t.wide / 2] as const;
};
/** Round it, near enough. */
export const girth = (id: ToyId) => {
  const [a, b, c] = half(id);
  return (a + b + c) / 3;
};

export function makeSet(
  plan: ToySet,
  ground: (x: number, z: number) => number
): LiveSet {
  return {
    plan,
    t: -1,
    isTold: false,
    down: 0,
    toys: plan.toys.map((p) => {
      const home = {
        x: p.x,
        y: ground(p.x, p.z) + p.up + TOYS[p.toy].high / 2,
        z: p.z,
        yaw: p.yaw,
      };
      return stood(p.toy, home);
    }),
  };
}

export function stood(id: ToyId, home: Toy["home"]): Toy {
  return {
    id,
    x: home.x,
    y: home.y,
    z: home.z,
    vx: 0,
    vy: 0,
    vz: 0,
    q: [0, Math.sin(-home.yaw / 2), 0, Math.cos(-home.yaw / 2)],
    wx: 0,
    wy: 0,
    wz: 0,
    isAwake: false,
    isMoved: false,
    still: 0,
    fall: -1,
    home,
  };
}

/** Everything back where it was. */
export function restore(s: LiveSet): void {
  s.toys = (s.all ?? s.toys).map((t) => stood(t.id, t.home));
  s.all = undefined;
  s.t = -1;
  s.isTold = false;
  s.down = 0;
}

/** The world's up, as the toy sees it. */
function upIn(q: Toy["q"]): [number, number, number] {
  const [x, y, z, w] = q;
  return [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)];
}

function spin(t: Toy, dt: number): void {
  const [x, y, z, w] = t.q;
  const a = t.wx * dt * 0.5;
  const b = t.wy * dt * 0.5;
  const c = t.wz * dt * 0.5;
  const q = [
    x + a * w + b * z - c * y,
    y + b * w + c * x - a * z,
    z + c * w + a * y - b * x,
    w - a * x - b * y - c * z,
  ];
  const l = Math.hypot(q[0], q[1], q[2], q[3]);
  t.q = [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}

function wake(t: Toy): void {
  t.isAwake = true;
  t.isMoved = true;
  t.still = 0;
}

/** Whatever stood on it has nothing under it now. */
function wakeAbove(list: readonly Toy[], under: Toy): void {
  const r = girth(under.id);
  for (const t of list) {
    if (t.isAwake || t.isMoved || t.y <= under.home.y + 0.5) continue;
    const far = Math.hypot(t.x - under.home.x, t.z - under.home.z);
    if (far > r + girth(t.id)) continue;
    wake(t);
    wakeAbove(list, t);
  }
}

/** Out of its set and into somebody else's hands, till all is stood up again:
 *  what stood on it falls, and nobody is counting any more. */
export function take(s: LiveSet, t: Toy): void {
  s.all ??= [...s.toys];
  s.toys = s.toys.filter((o) => o !== t);
  s.isTold = true;
  if (s.t < 0) s.t = 0;
  wakeAbove(s.toys, t);
}

/** Everything within `r` is thrown: `way` says how, or null, not that one. */
export function swat(
  sets: readonly LiveSet[],
  x: number,
  y: number,
  z: number,
  r: number,
  way: (t: Toy, far: number) => readonly [number, number, number] | null
): number {
  let n = 0;
  for (const s of sets) {
    const { plan } = s;
    const isLoose = plan.kind === "rain" || plan.kind === "flung" || s.t >= 0;
    if (!isLoose && Math.hypot(plan.x - x, plan.z - z) > plan.r + r) continue;
    for (const t of s.toys) {
      const dx = t.x - x;
      const dz = t.z - z;
      if (Math.abs(dx) > r || Math.abs(dz) > r) continue;
      if (Math.abs(t.y - y) > r + 4) continue;
      const far = Math.hypot(dx, dz);
      const v = far > r ? null : way(t, far);
      if (!v) continue;
      const wasAsleep = !t.isAwake;
      wake(t);
      if (wasAsleep) wakeAbove(s.toys, t);
      if (s.t < 0) s.t = 0;
      [t.vx, t.vy, t.vz] = v;
      t.wx += v[2] * 0.12;
      t.wz -= v[0] * 0.12;
      n += 1;
    }
  }
  return n;
}

function hit(t: Toy, p: Pusher, nx: number, ny: number, nz: number): number {
  const { heavy, bouncy } = TOYS[t.id];
  const into =
    (p.vx - t.vx) * nx + (p.vy - t.vy) * ny * 0.4 + (p.vz - t.vz) * nz;
  if (into <= 0.5) return 0;
  const k = Math.min(1.5, (1.25 * p.heavy) / Math.sqrt(heavy));
  t.vx += nx * into * k * 0.85 + p.vx * 0.22;
  t.vz += nz * into * k * 0.85 + p.vz * 0.22;
  t.vy += (9 + into * (0.24 + 0.2 * bouncy)) * Math.min(1.3, k);
  // Over the top of itself, away from what hit it.
  const s = Math.min(9, into * 0.16) / Math.max(0.8, girth(t.id) / 3);
  t.wx += nz * s;
  t.wz += -nx * s;
  t.wy += ((t.x * 7.3 + t.z * 3.1) % 2) * 0.8 * s;
  return clamp(into / 70, 0.05, 1);
}

function move(
  t: Toy,
  ground: (x: number, z: number) => number,
  weight: number
): void {
  const dt = STEP;
  const kind = TOYS[t.id];
  t.vy -= G * weight * dt;
  t.x += t.vx * dt;
  t.y += t.vy * dt;
  t.z += t.vz * dt;
  spin(t, dt);
  const [hx, hy, hz] = half(t.id);
  const up = upIn(t.q);
  const foot = kind.isRound
    ? hy
    : Math.abs(up[0]) * hx + Math.abs(up[1]) * hy + Math.abs(up[2]) * hz;
  const floor = ground(t.x, t.z);
  if (t.y - foot > floor) return;
  t.y = floor + foot;
  const fell = -t.vy;
  t.vy = fell > 7 ? fell * kind.bouncy * 0.75 : 0;
  // It drags along the sand, or rolls.
  const drag = Math.exp(-(kind.isRound ? 0.5 : 3.4) * dt);
  t.vx *= drag;
  t.vz *= drag;
  if (kind.isRound) {
    // Downhill it goes by itself.
    const s = 2;
    t.vx -= ((ground(t.x + s, t.z) - floor) / s) * 26 * dt;
    t.vz -= ((ground(t.x, t.z + s) - floor) / s) * 26 * dt;
    t.wx = t.vz / hy;
    t.wz = -t.vx / hy;
    t.wy *= 0.98;
  } else {
    if (fell > 7) {
      t.wx = t.wx * 0.6 + (t.vz / foot) * 0.5;
      t.wz = t.wz * 0.6 - (t.vx / foot) * 0.5;
    }
    // Down onto its nearest side.
    const most = Math.max(...up.map(Math.abs));
    const i = up.findIndex((v) => Math.abs(v) === most);
    const s = Math.sign(up[i]);
    const own: [number, number, number] = [
      i === 0 ? s : 0,
      i === 1 ? s : 0,
      i === 2 ? s : 0,
    ];
    // Where that side's own way points now.
    const [x, y, z, w] = t.q;
    const [a, b, c] = own;
    const wx =
      a * (1 - 2 * (y * y + z * z)) +
      2 * b * (x * y - w * z) +
      2 * c * (x * z + w * y);
    const wz =
      2 * a * (x * z - w * y) +
      2 * b * (y * z + w * x) +
      c * (1 - 2 * (x * x + y * y));
    const pull = 70 * dt;
    // The turn that brings it upright.
    t.wx += -wz * pull;
    t.wz += wx * pull;
    const calm = Math.exp(-6 * dt);
    t.wx *= calm;
    t.wy *= calm;
    t.wz *= calm;
  }
  const pace = Math.hypot(t.vx, t.vz) + Math.abs(t.vy);
  const turning = Math.hypot(t.wx, t.wy, t.wz);
  t.still = pace < 1.2 && turning < 0.5 ? t.still + dt : 0;
  if (t.still > 0.35) {
    t.isAwake = false;
    t.vx = t.vy = t.vz = 0;
    t.wx = t.wy = t.wz = 0;
  }
}

/** Two of them, or one and the next: apart, and off each other. */
function knock(a: Toy, b: Toy): boolean {
  const r = (girth(a.id) + girth(b.id)) * 0.92;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  if (Math.abs(dx) > r || Math.abs(dy) > r || Math.abs(dz) > r) return false;
  const far = Math.max(0.01, Math.hypot(dx, dy, dz));
  if (far > r) return false;
  const nx = dx / far;
  const ny = dy / far;
  const nz = dz / far;
  const into = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny + (a.vz - b.vz) * nz;
  const ma = TOYS[a.id].heavy;
  const mb = TOYS[b.id].heavy;
  const by = (r - far) / 2;
  a.x -= nx * by;
  a.z -= nz * by;
  if (b.isAwake) {
    b.x += nx * by;
    b.z += nz * by;
  }
  if (into < 3) return false;
  const j = (1.5 * into) / (1 / ma + 1 / mb);
  a.vx -= (j / ma) * nx;
  a.vy -= (j / ma) * ny * 0.6;
  a.vz -= (j / ma) * nz;
  b.vx += (j / mb) * nx;
  b.vy += (j / mb) * ny * 0.6 + 3;
  b.vz += (j / mb) * nz;
  b.wx += nz * into * 0.12;
  b.wz -= nx * into * 0.12;
  return true;
}

/** This far over, it has reached the next one. */
const TOUCH = 0.5;
/** How far over a domino leans when the next one stops it, and the last. */
const LEAN = 1.02;

function stepDominoes(s: LiveSet, events: ToyEvent[]): void {
  if (s.t < 0) return;
  for (let i = 0; i < s.toys.length; i += 1) {
    const t = s.toys[i];
    if (t.fall < 0 || t.isAwake) continue;
    const isLast = i === s.toys.length - 1 || s.toys[i + 1].isAwake;
    const most = isLast ? Math.PI / 2 : LEAN;
    if (t.fall < most)
      t.fall = Math.min(most, t.fall + (0.9 + 7 * t.fall) * STEP);
    lean(t);
    const next = s.toys[i + 1];
    if (next && next.fall < 0 && !next.isAwake && t.fall > TOUCH) {
      next.fall = 0.02;
      next.isMoved = true;
      s.down += 1;
      events.push({ kind: "topple", n: s.down, x: next.x, z: next.z });
    }
  }
}
/** Over it goes, about its own foot, the way it faces. */
function lean(t: Toy): void {
  const { home, fall } = t;
  const h = TOYS[t.id].high / 2;
  const c = Math.cos(home.yaw);
  const s = Math.sin(home.yaw);
  t.x = home.x + c * Math.sin(fall) * h;
  t.z = home.z + s * Math.sin(fall) * h;
  t.y = home.y - h + Math.max(0.8, Math.cos(fall) * h + 0.4 * Math.sin(fall));
  // First the way it faces, then over: q = yaw then pitch about its z.
  const a = -home.yaw / 2;
  const b = -fall / 2;
  t.q = [
    Math.sin(a) * Math.sin(b),
    Math.sin(a) * Math.cos(b),
    Math.cos(a) * Math.sin(b),
    Math.cos(a) * Math.cos(b),
  ];
}

export const GOAL = { wide: 24, high: 10 } as const;
/** Down, or knocked right out of its place. */
export const isDown = (t: Toy) =>
  t.fall >= 0 ||
  (t.isMoved &&
    (upIn(t.q)[1] < 0.7 ||
      Math.hypot(t.x - t.home.x, t.z - t.home.z) > girth(t.id)));

/** One step of one set, for whoever is near it. */
export function stepSet(
  s: LiveSet,
  pushers: readonly Pusher[],
  ground: (x: number, z: number) => number,
  events: ToyEvent[],
  /** Times as heavy: less on the Moon. */
  weight = 1
): void {
  const { plan, toys } = s;
  let isBusy = false;
  for (const p of pushers) {
    if (Math.hypot(p.x - plan.x, p.z - plan.z) > plan.r + 90 && s.t < 0)
      continue;
    for (const t of toys) {
      const reach = p.r + girth(t.id);
      const dx = t.x - p.x;
      const dz = t.z - p.z;
      if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue;
      const tall = TOYS[t.id].high / 2;
      const dy = t.y - (p.y + 0.6 * p.r);
      if (Math.abs(dy) > p.r * 0.75 + tall) continue;
      const far = Math.max(0.05, Math.hypot(dx, dz));
      if (far > reach) continue;
      const nx = dx / far;
      const nz = dz / far;
      if (Math.hypot(p.vx, p.vz) < 2 && !t.isAwake) continue;
      if (
        plan.kind === "dominoes" &&
        t.fall < 0 &&
        !t.isAwake &&
        p.vx * Math.cos(t.home.yaw) + p.vz * Math.sin(t.home.yaw) >
          0.35 * Math.hypot(p.vx, p.vz)
      ) {
        // The way they face: that starts them off.
        t.fall = 0.2;
        t.isMoved = true;
        s.down += 1;
        events.push({ kind: "topple", n: s.down, x: t.x, z: t.z });
        if (s.t < 0) s.t = 0;
        continue;
      }
      if (t.fall >= 0 && !t.isAwake) {
        if (t.fall < 0.9) continue;
        t.y += 0.4;
      }
      const hard = hit(t, p, nx, 0.1, nz);
      t.x += nx * (reach - far) * 0.6;
      t.z += nz * (reach - far) * 0.6;
      if (hard === 0) continue;
      const wasAsleep = !t.isAwake;
      if (wasAsleep) {
        wake(t);
        wakeAbove(toys, t);
        if (s.t < 0) s.t = 0;
      }
      if (wasAsleep || hard > 0.4)
        events.push({ kind: "knock", toy: t.id, hard, x: t.x, y: t.y, z: t.z });
    }
  }
  if (s.t < 0) return;
  s.t += STEP;
  for (const t of toys) {
    if (!t.isAwake) continue;
    isBusy = true;
    move(t, ground, weight);
    for (const o of toys) {
      if (o === t || (o.isAwake && o.home.x < t.home.x)) continue;
      const wasAsleep = !o.isAwake;
      if (!knock(t, o)) continue;
      if (!wasAsleep) continue;
      if (plan.kind === "dominoes" && o.fall < 0) {
        o.fall = 0.05;
        o.isMoved = true;
        o.vx = o.vy = o.vz = o.wx = o.wy = o.wz = 0;
        continue;
      }
      wake(o);
      wakeAbove(toys, o);
    }
  }
  if (plan.kind === "dominoes") stepDominoes(s, events);
  tellScore(s, isBusy, events);
}

function tellScore(s: LiveSet, isBusy: boolean, events: ToyEvent[]): void {
  const { plan, toys } = s;
  if (s.isTold) return;
  const say = (
    what: "pins" | "goal" | "dominoes" | "pile",
    n: number,
    of: number
  ) => {
    s.isTold = true;
    s.t = 0.01;
    events.push({ kind: "score", what, n, of, x: plan.x, z: plan.z });
  };
  if (plan.kind === "goal") {
    const ball = toys[0];
    const c = Math.cos(plan.yaw);
    const k = Math.sin(plan.yaw);
    const dx = ball.x - plan.x;
    const dz = ball.z - plan.z;
    const u = dx * c + dz * k;
    const w = -dx * k + dz * c;
    if (u < 0 && u > -14 && Math.abs(w) < GOAL.wide / 2) say("goal", 1, 1);
    return;
  }
  const of = toys.length;
  const n = toys.filter(isDown).length;
  if (plan.kind === "lanes") {
    if (n === of || s.t > 3.2) say("pins", n, of);
  } else if (plan.kind === "dominoes") {
    const isDone =
      n === of && toys.every((t) => t.isAwake || t.fall > LEAN - 0.05);
    if (isDone) say("dominoes", n, of);
    else if (s.t > 9) say("dominoes", n, of);
  } else if (plan.kind === "pile" && of >= 6) {
    if (n >= of * 0.8 && (s.t > 1.2 || !isBusy)) say("pile", n, of);
  }
}

/** Time to stand it all up again: nobody near, and it has been a while. */
export function isTired(s: LiveSet, x: number, z: number): boolean {
  if (s.t < 0 || s.plan.kind === "flung") return false;
  const far = Math.hypot(x - s.plan.x, z - s.plan.z);
  const isGame = s.plan.kind === "lanes" || s.plan.kind === "goal";
  if (isGame) return s.isTold && s.t > 4 && far > 48;
  return s.t > 14 && far > 190 + s.plan.r;
}
